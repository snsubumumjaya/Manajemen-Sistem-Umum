// @ts-nocheck
/* eslint-disable */
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

// ============================================================
// SHIM: Emulasi API Realtime Database di atas Firestore (dipindahkan apa adanya dari versi HTML)
// Pemetaan: node RTDB -> collection Firestore, node/key -> document, node/key/subfield -> field bersarang
// ============================================================
export function installFirestoreShim() {
if (firebase.__firestoreShimInstalled) return;
const fs = firebase.firestore();
try { fs.settings({ ignoreUndefinedProperties: true, merge: true }); } catch (e) {}

function makeSnapshot(obj) { return { val: () => obj }; }

// Bentuk objek bersarang agar Firestore set(..., { merge: true }) benar-benar membuat map nested
// (bukan field literal berisi karakter titik seperti "months.JAN")
function deepSet(target, pathParts, val) {
  const keys = Array.isArray(pathParts) ? pathParts.filter(Boolean) : String(pathParts).split('.').filter(Boolean);
  let cur = target;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (!cur[k] || typeof cur[k] !== 'object' || Array.isArray(cur[k])) cur[k] = {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = val;
  return target;
}

function collectionToObject(snap) {
const obj = {};
snap.forEach(d => { obj[d.id] = d.data(); });
return obj;
}

// Jalankan batch dengan potongan maks 400 operasi (batas Firestore 500)
async function runBatch(ops) {
for (let i = 0; i < ops.length; i += 400) {
const batch = fs.batch();
ops.slice(i, i + 400).forEach(fn => fn(batch));
await batch.commit();
}
}

class Ref {
constructor(path) {
this.path = (path || '').replace(/^\/+|\/+$/g, '');
this.parts = this.path ? this.path.split('/') : [];
}
get type() {
if (this.parts.length === 0) return 'root';
if (this.parts.length === 1) return 'collection';
if (this.parts.length === 2) return 'doc';
return 'subfield';
}
get collectionName() { return this.parts[0]; }
get docId() { return this.parts[1]; }
get subPath() { return this.parts.slice(2).join('.'); }

child(name) { return new Ref(this.path ? this.path + '/' + name : name); }
_col() { return fs.collection(this.collectionName); }
_doc() { return fs.collection(this.collectionName).doc(this.docId); }

on(event, onSuccess, onError) {
if (event !== 'value') return () => {};
if (this.type === 'collection') {
return this._col().onSnapshot(
snap => onSuccess(makeSnapshot(collectionToObject(snap))),
err => { if (onError) onError(err); }
);
}
if (this.type === 'doc') {
return this._doc().onSnapshot(
snap => onSuccess(makeSnapshot(snap.exists ? { [this.docId]: snap.data() } : null)),
err => { if (onError) onError(err); }
);
}
return () => {};
}

once(event, onSuccess) {
if (event !== 'value') return Promise.resolve();
if (this.type === 'collection') {
return this._col().get().then(snap => {
const obj = collectionToObject(snap);
const val = Object.keys(obj).length ? obj : null;
if (onSuccess) onSuccess(makeSnapshot(val));
return makeSnapshot(val);
});
}
if (this.type === 'doc') {
return this._doc().get().then(snap => {
const val = snap.exists ? { [this.docId]: snap.data() } : null;
if (onSuccess) onSuccess(makeSnapshot(val));
return makeSnapshot(val);
});
}
return Promise.resolve();
}

push(payload) {
if (this.type !== 'collection') throw new Error('push() hanya untuk collection');
const ref = this._col().doc();
if (payload === undefined) return { key: ref.id };
const p = ref.set(payload);
p.key = ref.id;
return p;
}

async update(obj) {
if (this.type === 'root') {
// Multi-path update: { 'node/key': value|null, 'node/key/sub': value }
const ops = [];
Object.keys(obj || {}).forEach(path => {
const r = new Ref(path);
const val = obj[path];
if (r.type === 'doc') {
if (val === null) ops.push(b => b.delete(r._doc()));
else ops.push(b => b.set(r._doc(), val, { merge: true }));
} else if (r.type === 'subfield') {
const fv = val === null ? firebase.firestore.FieldValue.delete() : val;
ops.push(b => b.set(r._doc(), deepSet({}, r.parts.slice(2), fv), { merge: true }));
} else if (r.type === 'collection') {
Object.keys(val || {}).forEach(k => {
ops.push(b => b.set(r._col().doc(k), val[k], { merge: true }));
});
}
});
await runBatch(ops);
return;
}
if (this.type === 'collection') {
// update({ key: record, ... }) -> set tiap dokumen dengan merge
const ops = [];
Object.keys(obj || {}).forEach(k => {
const v = obj[k];
if (v === null) ops.push(b => b.delete(this._col().doc(k)));
else ops.push(b => b.set(this._col().doc(k), v, { merge: true }));
});
await runBatch(ops);
return;
}
if (this.type === 'doc') {
// set dengan merge (membuat dokumen bila belum ada, seperti RTDB update)
await this._doc().set(obj || {}, { merge: true });
return;
}
if (this.type === 'subfield') {
// update({ field: value }) -> dot-notation pada dokumen induk
const nested = {};
Object.keys(obj || {}).forEach(k => {
  const v = obj[k] === null ? firebase.firestore.FieldValue.delete() : obj[k];
  deepSet(nested, [...this.parts.slice(2), k], v);
});
await this._doc().set(nested, { merge: true });
return;
}
}

async set(val) {
if (this.type === 'collection') {
// Ganti seluruh collection: hapus yang lama, lalu tulis yang baru
const snap = await this._col().get();
const ops = [];
snap.forEach(d => ops.push(b => b.delete(d.ref)));
Object.keys(val || {}).forEach(k => {
ops.push(b => b.set(this._col().doc(k), val[k]));
});
await runBatch(ops);
return;
}
if (this.type === 'doc') { await this._doc().set(val); return; }
if (this.type === 'subfield') {
  const fv = val === null ? firebase.firestore.FieldValue.delete() : val;
  await this._doc().set(deepSet({}, this.parts.slice(2), fv), { merge: true });
  return;
}
if (this.type === 'root') {
// set seluruh database: val = { node: { key: record } }
const ops = [];
for (const node of Object.keys(val || {})) {
const r = new Ref(node);
const snap = await r._col().get();
snap.forEach(d => ops.push(b => b.delete(d.ref)));
Object.keys(val[node] || {}).forEach(k => {
ops.push(b => b.set(r._col().doc(k), val[node][k]));
});
}
await runBatch(ops);
return;
}
}

async remove() {
if (this.type === 'doc') { await this._doc().delete(); return; }
if (this.type === 'collection') {
const snap = await this._col().get();
const ops = [];
snap.forEach(d => ops.push(b => b.delete(d.ref)));
await runBatch(ops);
return;
}
if (this.type === 'subfield') {
  await this._doc().set(deepSet({}, this.parts.slice(2), firebase.firestore.FieldValue.delete()), { merge: true });
  return;
}
}
}

const shimDb = { ref: (path) => new Ref(path) };

// Override firebase.database agar kode lama tetap bekerja di atas Firestore
firebase.database = function () { return shimDb; };
firebase.__firestoreShimInstalled = true;
}
