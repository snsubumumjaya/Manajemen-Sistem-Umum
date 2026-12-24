// @ts-nocheck
/* eslint-disable */
// ============================================================
// SUPPORT UMUM - APP LOGIC (Alpine.js Component)
// Dipindahkan dari index.html asli (js/app.js) ke modul Next.js.
// Dependensi global lama (firebase, lucide, Chart, Papa) kini diimpor.
// ============================================================
import firebase from "@/lib/firebase";
import Papa from "papaparse";
import { Chart } from "./chart";
import lucide from "./lucide";

// ===== PENGUAT KEAMANAN (anti clickjacking, anti tab-nabbing, hash password) =====
try { if (window.top !== window.self) window.top.location = window.self.location; } catch (e) {}
(function () {
  try {
    const _open = window.open;
    window.open = function (url, target, features) {
      try {
        const isExt = typeof url === 'string' && url.trim() !== '' && url.trim().toLowerCase() !== 'about:blank';
        const f = isExt ? ((features ? features + ',' : '') + 'noopener,noreferrer') : features;
        const w = _open.call(window, url, target, f);
        if (isExt && w) { try { w.opener = null; } catch (e) {} }
        return w;
      } catch (e) { return _open.call(window, url, target, features); }
    };
  } catch (e) {}
})();
async function sha256Hex(str) {
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function dashApp() {
return {
sidebarOpen: true,
mobileMenu: false,
isLoggedIn: localStorage.getItem('monodash_logged') === 'true',
currentUser: localStorage.getItem('monodash_user') || 'ADMIN',
currentUserRole: localStorage.getItem('monodash_role') || 'ADMIN',
currentUserRoleLabel: localStorage.getItem('monodash_role_label') || localStorage.getItem('monodash_role') || 'ADMIN',
loginUsername: '',
loginPassword: '',
loginError: '',

activeTab: 'dashboard',
dataSubTab: 'user',
dataMenuOpen: false,
laporanMenuOpen: false,
maintanceMenuOpen: false,
laporanSubTab: 'penanganan',

newUserModal: false,
viewUserModal: false,
newInventoryModal: false,
newPenangananModal: false,
viewPenangananModal: false,
newLaporanPenangananModal: false,
newLaporanPenangananLuarModal: false,
newPembelianModal: false,
importModal: false,
importSparepartModal: false,
newBackupUserModal: false,
newBackupDetailModal: false,
systemUserModal: false,
newArmadaModal: false,
newAparModal: false,

users: {},
inventaris: {},
penanganans: {},
laporanPenanganans: {},
laporanPenangananLuar: {},
pembelianData: {},
backupUsers: {},
backupDetail: {},
airData: {},
armadaData: {},
gpsData: {},
aparData: {},
orbitData: {},
upsData: {},
maintanceData: {},
sparepartData: {},
systemUsers: {
'admin_default': { username: 'ADMIN', password: 'ADMIN123', role: 'ADMIN', status: 'AKTIF' }
},
loading: true,
errorMsg: '',

// Pagination & Search for User Table
userRowsPerPage: 5,
userCurrentPage: 1,
userSearchQuery: '',

// Pagination & Search for Penanganan Table
penangananRowsPerPage: 5,
penangananCurrentPage: 1,
penangananSearchQuery: '',

// Pagination & Search for Inventaris Table
inventarisRowsPerPage: 5,
inventarisCurrentPage: 1,
inventarisSearchQuery: '',

// Pagination & Search for Armada Table
armadaRowsPerPage: 5,
armadaCurrentPage: 1,
armadaSearchQuery: '',

// Pagination & Search for Apar Table
aparRowsPerPage: 5,
aparCurrentPage: 1,
aparSearchQuery: '',

// Date Range Filter for Laporan Penanganan (Default: Bulan ini dari tgl 1 s/d akhir bulan)
filterDateStart: (() => {
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');
return `${year}-${month}-01`;
})(),
filterDateEnd: (() => {
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const lastDay = new Date(year, month, 0).getDate();
const monthStr = String(month).padStart(2, '0');
return `${year}-${monthStr}-${lastDay}`;
})(),
filterOperator: 'ALL',
filterOrbitBulan: (() => {
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');
return `${year}-${month}`;
})(),
filterMaintanceTahun: new Date().getFullYear().toString(),
filterMaintanceLokasi: 'MEIKO',

// Form bindings for User
isEditMode: false,
editUserKey: null,
newUserDivisi: '',
newUserKode: '',
newUserPengguna: '',
newUserNama: '',
selectedUser: {},

// Form bindings for Inventaris
isInvEditMode: false,
editInvKey: null,
newInvKode: '',
newInvName: '',
newInvNoDymo: '',
newInvLokasi: '',
newInvUser: '',

// Form bindings for Armada
isArmadaEditMode: false,
editArmadaKey: null,
armadaDivisi: '',
armadaNopol: '',

// Form bindings for Penanganan
isPenangananEditMode: false,
editPenangananKey: null,
penangananKode: '',
penangananKeterangan: '',
selectedPenanganan: {},

// Form bindings for APAR
isAparEditMode: false,
editAparKey: null,
aparNoSeri: '',
aparNoDymo: '',
aparTipe: '',
aparBerat: '',
aparPosisi: '',
aparLokasi: '',
aparExpired: '',
aparStatus: 'AKTIF',

// Form bindings for Laporan Penanganan (Masalah & Solusi)
isLaporanPenangananEditMode: false,
editLaporanPenangananKey: null,
lapTglMasalah: '',
lapDivisi: '',
lapKode: '',
lapJenis: '',
lapKetMasalah: '',
lapTglSolusi: '',
lapKetSolusi: '',
lapStatus: 'PENDING',

// Form bindings for Laporan Penanganan Diluar Jam Kerja
isLaporanPenangananLuarEditMode: false,
editLaporanPenangananLuarKey: null,
luarTglMasalah: '',
luarJam: '',
luarDivisi: '',
luarKode: '',
luarJenis: '',
luarKetMasalah: '',
luarTglSolusi: '',
luarKetSolusi: '',
luarStatus: 'PENDING',

// Opsi Divisi Statis untuk Pembelian Inventaris
divisiOptions: ['DOMESTIK', 'INTERNASIONAL', 'DARAT', 'UMUM', 'ADMIN', 'OG'],

// Form bindings for Pembelian Inventaris
isPembelianEditMode: false,
editPembelianKey: null,
pembelianTanggal: new Date().toISOString().split('T')[0],
pembelianNamaInventaris: '',
pembelianNamaBarang: '',
pembelianMerk: '',
pembelianSpek: '',
pembelianDivisi: '',
pembelianPengguna: '',
pembelianKeterangan: '',
pembelianNoDymo: '',
filterPembelianDivisi: 'ALL',
pembelianSearchQuery: '',

// ===== BACKUP DATA =====
backupView: 'list',
backupLokasi: 'JUANDA',
backupSearchQuery: '',
selectedBackupUser: {},
selectedBackupUserKey: null,
isBackupUserEditMode: false,
editBackupUserKey: null,
backupUserLokasi: 'JUANDA',
backupUserKode: '',
backupUserDivisi: '',
backupUserNama: '',
isBackupDetailEditMode: false,
editBackupDetailKey: null,
backupDetailTanggal: new Date().toISOString().split('T')[0],
backupDetailKapasitas: '',

// Date Range Filter for Laporan Diluar Jam Kerja (Default: Bulan ini)
filterLuarDateStart: (() => {
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');
return `${year}-${month}-01`;
})(),
filterLuarDateEnd: (() => {
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const lastDay = new Date(year, month, 0).getDate();
const monthStr = String(month).padStart(2, '0');
return `${year}-${monthStr}-${lastDay}`;
})(),

// Date Range Filter for Laporan GPS (Default: Bulan ini dari tgl 1 s/d akhir bulan)
filterGpsDateStart: (() => {
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');
return `${year}-${month}-01`;
})(),
filterGpsDateEnd: (() => {
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const lastDay = new Date(year, month, 0).getDate();
const monthStr = String(month).padStart(2, '0');
return `${year}-${monthStr}-${lastDay}`;
})(),

// Form bindings for Air Data
newAirModal: false,
isAirEditMode: false,
editAirKey: null,
airBulan: '',
airLokasi: '',
airMeterAwal: 0,
airMeterAkhir: 0,
airKeterangan: '',
airBatasAman: 50,
airBatasAwas: 150,

// Form bindings for Maintance Komputer
newMaintanceModal: false,
isMaintanceEditMode: false,
editMaintanceKey: null,
maintanceKode: '',
maintanceJenis: 'KOMPUTER',
maintanceKeterangan: '',
maintanceLokasi: 'MEIKO',
maintanceDivisi: '',
maintancePengguna: '',

// Form bindings for GPS Data
newGpsModal: false,
isGpsEditMode: false,
editGpsKey: null,
gpsTanggal: new Date().toISOString().split('T')[0],
gpsNopol: '',
gpsDivisi: '',
gpsKeterangan: '',
gpsWaktu: '',
gpsTindakan: '',

// Form bindings for Orbit Data
newOrbitModal: false,
isOrbitEditMode: false,
editOrbitKey: null,
orbitType: 'ORBIT DOMESTIK',
orbitBulan: '',
orbitTanggal: new Date().toISOString().split('T')[0],
orbitBeliGb: 0,
orbitSisaGb: 0,
orbitHarga: 0,

// Form bindings for UPS Data
newUpsModal: false,
isUpsEditMode: false,
editUpsKey: null,
upsKodeInventaris: '',
upsTahun: new Date().getFullYear().toString(),
upsLokasi: '',
upsPengguna: '',
upsDivisi: '',
upsLokasiTerakhir: '',
upsPergantianBaterai: new Date().toISOString().split('T')[0],
filterUpsTahun: new Date().getFullYear().toString(),

// ===== KELOLA RIWAYAT PERGANTIAN BATERAI UPS =====
bateraiModal: false,
selectedBateraiItem: {},
selectedBateraiKey: null,
bateraiList: [],
bateraiEditIndex: null,
bateraiEditValue: '',
bateraiNewValue: new Date().toISOString().split('T')[0],

// Form bindings for Sparepart Data
newSparepartModal: false,
isSparepartEditMode: false,
editSparepartKey: null,
sparepartInventaris: '',
sparepartKode: '',
sparepartJenis: 'KOMPUTER',
sparepartLokasi: '',
sparepartPengguna: '',
sparepartDivisi: '',
sparepartLokasiTerakhir: '',
sparepartWarna: '',
sparepartWarnaKet: '',

// ===== KELOLA RIWAYAT SPAREPART =====
sparepartHistoryModal: false,
selectedSparepartItem: {},
selectedSparepartKey: null,
sparepartHistoryList: [],
sparepartHistoryEditIndex: null,
sparepartHistoryDateValue: '',
sparepartHistoryKetValue: '',
sparepartHistoryNewDate: new Date().toISOString().split('T')[0],
sparepartHistoryNewKet: '',

// Preset warna penanda (bisa dipilih cepat) + warna bebas via color picker
warnaPresets: [
{ hex: '', nama: 'TANPA WARNA' },
{ hex: '#FEF08A', nama: 'KUNING' },
{ hex: '#FECACA', nama: 'MERAH' },
{ hex: '#BBF7D0', nama: 'HIJAU' },
{ hex: '#BFDBFE', nama: 'BIRU' },
{ hex: '#FED7AA', nama: 'ORANYE' },
{ hex: '#E9D5FF', nama: 'UNGU' },
{ hex: '#E5E7EB', nama: 'ABU-ABU' }
],

// Form bindings for System Users
isSystemUserEditMode: false,
editSystemUserKey: null,
sysUserUsername: '',
sysUserPassword: '',
sysUserRole: 'IT',
sysUserStatus: 'AKTIF',
sysUserLaporanAccess: ['penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance', 'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history'],

// ===== PENCARIAN GLOBAL (navbar) =====
globalSearch: '',

// ===== DATABASE MANAGER (BACKUP & RESTORE) =====
dbCollections: [
{ node: 'users', label: 'DATA USER' },
{ node: 'inventaris', label: 'INVENTARIS' },
{ node: 'armadaData', label: 'ARMADA' },
{ node: 'aparData', label: 'APAR' },
{ node: 'laporanPenanganans', label: 'PENANGANAN' },
{ node: 'laporanPenangananLuar', label: 'PENANGANAN LUAR JAM KERJA' },
{ node: 'pembelianData', label: 'PEMBELIAN INVENTARIS' },
{ node: 'backupUsers', label: 'USER BACKUP' },
{ node: 'backupDetail', label: 'RIWAYAT BACKUP' },
{ node: 'maintanceData', label: 'MAINTANCE KOMPUTER' },
{ node: 'airData', label: 'AIR' },
{ node: 'gpsData', label: 'GPS' },
{ node: 'orbitData', label: 'KUOTA MODEM' },
{ node: 'upsData', label: 'UPS' },
{ node: 'sparepartData', label: 'SPAREPART KOMPUTER' },
{ node: 'penanganans', label: 'MASTER JENIS PENANGANAN' },
{ node: 'systemUsers', label: 'AKUN SISTEM' },
],
dbBackupLoading: false,
dbBackupInfo: '',
dbLastBackup: localStorage.getItem('db_last_backup') || '',
dbImportMode: 'merge',
dbImportConfirm: false,
dbImportLoading: false,
dbImportFileName: '',
dbImportSize: '',
dbImportPreview: '',
dbImportMeta: '',
dbImportData: null,
dbImportResult: '',
dbImportOk: false,

// Daftar resmi seluruh sub-menu laporan (dipakai untuk sinkronisasi hak akses akun lama)
laporanMenuKeys: ['penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance', 'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history'],

// ===== LOGIKA HAPUS SEMUA DATA (ADMIN ONLY) =====
deleteAllData(node, label) {
if (this.currentUserRole !== 'ADMIN') {
alert('HANYA ADMIN YANG DAPAT MENGHAPUS SELURUH DATA!');
return;
}

const confirm1 = confirm(`PERINGATAN: ANDA AKAN MENGHAPUS SELURUH ${label}?\n\nTINDAKAN INI TIDAK DAPAT DIBATALKAN.`);
if (!confirm1) return;

const confirm2 = confirm(`APAKAH ANDA BENAR-BENAR YAKIN?\n\nSEMUA DATA PADA TABEL INI AKAN HILANG PERMANEN.`);
if (!confirm2) return;

const pass = prompt(`UNTUK KONFIRMASI TERAKHIR, KETIK "HAPUS SEMUA" DI BAWAH INI:`);
if (pass !== 'HAPUS SEMUA') {
alert('KONFIRMASI GAGAL. DATA AMAN.');
return;
}

firebase.database().ref(node).remove()
.then(() => alert(`BERHASIL: SELURUH ${label} TELAH DIHAPUS.`))
.catch(err => alert('ERROR: ' + err.message));
},

// ===== DATABASE MANAGER: HITUNG & ESTIMASI =====
get dbCounts() {
const out = {};
const getLen = (v) => v && typeof v === 'object' ? Object.keys(v).length : 0;
(this.dbCollections || []).forEach(c => { out[c.node] = getLen(this[c.node]); });
return out;
},

get dbTotalRecords() {
return Object.values(this.dbCounts).reduce((a, b) => a + (b || 0), 0);
},

get dbEstimatedSize() {
try {
const s = JSON.stringify(this.buildFullBackupObject()).length;
if (s < 1024) return s + ' B';
if (s < 1024 * 1024) return (s / 1024).toFixed(1) + ' KB';
return (s / (1024 * 1024)).toFixed(2) + ' MB';
} catch(e) { return '-'; }
},

// ===== DATABASE MANAGER: BACKUP =====
downloadJsonFile(filename, obj) {
const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url; a.download = filename;
document.body.appendChild(a); a.click(); document.body.removeChild(a);
setTimeout(() => URL.revokeObjectURL(url), 2000);
},

buildFullBackupObject() {
const data = {};
(this.dbCollections || []).forEach(c => { data[c.node] = this[c.node] || {}; });
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
return {
meta: {
app: 'SUPPORT UMUM - DATABASE BACKUP',
version: 1,
exportedAt: now.toISOString(),
exportedAtLocal: `${pad(now.getDate())}-${pad(now.getMonth()+1)}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
exportedBy: this.currentUser || 'ADMIN',
exportedRole: this.currentUserRole || 'ADMIN',
totalRecords: Object.values(data).reduce((a, v) => a + (v ? Object.keys(v).length : 0), 0),
},
data
};
},

backupAllDatabase() {
this.dbBackupLoading = true;
this.dbBackupInfo = '';
setTimeout(() => {
try {
const payload = this.buildFullBackupObject();
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const fname = `BACKUP-SUPPORT-${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;
this.downloadJsonFile(fname, payload);
const label = `${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
this.dbLastBackup = label;
localStorage.setItem('db_last_backup', label);
this.dbBackupInfo = `BERHASIL! ${payload.meta.totalRecords.toLocaleString('id-ID')} RECORD TERSIMPAN KE ${fname}`;
} catch(e) {
this.dbBackupInfo = '';
alert('GAGAL MEMBUAT BACKUP: ' + e.message);
}
this.dbBackupLoading = false;
this.refreshIcons();
}, 400);
},

exportDbNode(node) {
const col = (this.dbCollections || []).find(c => c.node === node);
const label = col ? col.label : node.toUpperCase();
const payload = {
meta: { app: 'SUPPORT UMUM - BACKUP PER TABEL', table: node, label, exportedAt: new Date().toISOString(), exportedBy: this.currentUser || 'ADMIN' },
data: { [node]: this[node] || {} }
};
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
this.downloadJsonFile(`BACKUP-${node.toUpperCase()}-${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}.json`, payload);
},

copyBackupSummary() {
const lines = [`RINGKASAN DATABASE SUPPORT - ${new Date().toLocaleString('id-ID')}`, `OLEH: ${this.currentUser} (${this.currentUserRole})`, `TOTAL: ${this.dbTotalRecords.toLocaleString('id-ID')} RECORD`, '------------------------------'];
(this.dbCollections || []).forEach(c => { lines.push(`${c.label}: ${(this.dbCounts[c.node] || 0).toLocaleString('id-ID')}`); });
const txt = lines.join('\n');
if (navigator.clipboard) {
navigator.clipboard.writeText(txt).then(() => alert('RINGKASAN BERHASIL DISALIN!')).catch(() => alert(txt));
} else { alert(txt); }
},

// ===== DATABASE MANAGER: RESTORE / IMPOR =====
handleDbFileSelect(event) {
const file = event.target.files && event.target.files[0];
this.dbImportResult = ''; this.dbImportOk = false;
this.dbImportData = null; this.dbImportPreview = ''; this.dbImportMeta = '';
if (!file) { this.dbImportFileName = ''; return; }
this.dbImportFileName = file.name.toUpperCase();
const kb = file.size / 1024;
this.dbImportSize = kb < 1024 ? kb.toFixed(1) + ' KB' : (kb / 1024).toFixed(2) + ' MB';
const reader = new FileReader();
reader.onload = () => {
try {
const parsed = JSON.parse(reader.result);
// Dukung 2 format: {meta, data:{...}} atau langsung {node: {...}}
let dataObj = null, meta = null;
if (parsed && parsed.data && typeof parsed.data === 'object') { dataObj = parsed.data; meta = parsed.meta || null; }
else if (parsed && typeof parsed === 'object') { dataObj = parsed.data ? parsed.data : parsed; }
const known = (this.dbCollections || []).map(c => c.node);
const found = Object.keys(dataObj || {}).filter(k => known.includes(k));
if (found.length === 0) throw new Error('FILE TIDAK MENGANDUNG KOLEKSI YANG DIKENAL.');
let total = 0;
found.forEach(k => { const v = dataObj[k]; if (v && typeof v === 'object') total += Object.keys(v).length; });
this.dbImportData = dataObj;
this.dbImportPreview = `${found.length} KOLEKSI • ${total.toLocaleString('id-ID')} RECORD`;
this.dbImportMeta = (meta && (meta.exportedAtLocal || meta.exportedAt)) ? String(meta.exportedAtLocal || meta.exportedAt).toUpperCase() + (meta.exportedBy ? ' • OLEH ' + String(meta.exportedBy).toUpperCase() : '') : '-';
this.dbImportResult = ''; 
} catch(e) {
this.dbImportData = null;
this.dbImportPreview = '';
this.dbImportOk = false;
this.dbImportResult = 'FILE TIDAK VALID: ' + e.message;
}
this.refreshIcons();
};
reader.readAsText(file);
},

async restoreDatabase() {
if (this.currentUserRole !== 'ADMIN') { alert('HANYA ADMIN YANG DAPAT MELAKUKAN RESTORE!'); return; }
if (!this.dbImportData) { alert('PILIH FILE BACKUP .JSON DULU!'); return; }
if (!this.dbImportConfirm) { alert('CENTANG PERSETUJUAN DULU SEBAGAI TANDA KAMU SUDAH BACKUP TERBARU!'); return; }
const modeTxt = this.dbImportMode === 'replace' ? 'TIMPA SEMUA (DATA LAMA DIHAPUS DULU)' : 'GABUNG (DATA LAMA TETAP ADA)';
if (!confirm(`MULAI RESTORE DENGAN MODE:\n${modeTxt}\n\nLANJUTKAN?`)) return;
if (this.dbImportMode === 'replace') {
const ketik = prompt('MODE TIMPA SANGAT BERISIKO.\nKETIK "RESTORE" UNTUK LANJUT:');
if ((ketik || '') !== 'RESTORE') { alert('RESTORE DIBATALKAN. DATA AMAN.'); return; }
}
this.dbImportLoading = true;
this.dbImportResult = '';
try {
const db = firebase.database();
const known = (this.dbCollections || []).map(c => c.node);
const jobs = [];
for (const node of known) {
if (!(node in this.dbImportData)) continue;
const val = this.dbImportData[node] || {};
if (this.dbImportMode === 'replace') {
jobs.push(db.ref(node).set(val));
} else {
// MERGE: gabung per-key agar data lama tidak hilang
if (val && typeof val === 'object' && Object.keys(val).length > 0) {
jobs.push(db.ref(node).update(val));
}
}
}
await Promise.all(jobs);
this.dbImportOk = true;
this.dbImportResult = `RESTORE SELESAI! ${jobs.length} KOLEKSI BERHASIL DIPULIHKAN (${this.dbImportMode.toUpperCase()}).`;
this.dbImportConfirm = false;
} catch(e) {
this.dbImportOk = false;
this.dbImportResult = 'GAGAL RESTORE: ' + e.message;
}
this.dbImportLoading = false;
this.refreshIcons();
},

// ===== LOGIKA PENCARIAN GLOBAL =====
get globalQuery() {
return (this.globalSearch || '').trim().toUpperCase();
},

// Cocokkan item terhadap kata kunci pencarian global
matchGlobal(item, fields) {
const q = this.globalQuery;
if (!q) return true;
if (!item) return false;
return fields.some(f => {
const v = item[f];
return v !== null && v !== undefined && String(v).toUpperCase().includes(q);
});
},

// Reset seluruh pagination saat kata kunci berubah
onGlobalSearch() {
this.userCurrentPage = 1;
this.penangananCurrentPage = 1;
this.inventarisCurrentPage = 1;
this.armadaCurrentPage = 1;
this.aparCurrentPage = 1;
this.refreshIcons();
},

get globalSearchPlaceholder() {
const t = this.activeTab, s = this.laporanSubTab;
const map = {
dashboard: 'CARI DATA SISTEM...',
manage_users: 'CARI AKUN PENGGUNA...',
user: 'CARI DATA USER...',
inventaris: 'CARI DATA INVENTARIS...',
armada: 'CARI DATA ARMADA...',
apar: 'CARI DATA APAR...',
database: 'CARI KOLEKSI DATABASE...'
};
if (t === 'laporan') {
const lap = {
penanganan: 'CARI LAPORAN PENANGANAN...',
penangananLuar: 'CARI PENANGANAN DILUAR JAM KERJA...',
pembelian: 'CARI PEMBELIAN INVENTARIS...',
backup: 'CARI BACKUP DATA...',
maintance: 'CARI MAINTANCE KOMPUTER...',
air: 'CARI DATA PENGGUNAAN AIR...',
gps: 'CARI LAPORAN GPS...',
orbit: 'CARI KUOTA MODEM...',
ups: 'CARI DATA UPS...',
sparepart: 'CARI SPAREPART KOMPUTER...'
};
return lap[s] || 'CARI DATA LAPORAN...';
}
return map[t] || 'CARI DATA SISTEM...';
},

// Jumlah baris pada tabel yang sedang aktif (untuk indikator hasil)
get activeTableCount() {
const t = this.activeTab, s = this.laporanSubTab;
if (t === 'dashboard') return null;
if (t === 'manage_users') return this.filteredSystemUsersCount;
if (t === 'user') return this.totalUsersCount;
if (t === 'inventaris') return this.totalInventarisCount;
if (t === 'armada') return this.totalArmadaCount;
if (t === 'apar') return this.totalAparCount;
if (t === 'database') return this.dbTotalRecords;
if (t === 'laporan') {
switch (s) {
case 'penanganan': return this.sortedLaporanPenanganans.length;
case 'penangananLuar': return this.sortedLaporanPenangananLuar.length;
case 'pembelian': return this.sortedPembelianData.length;
case 'backup': return this.backupView === 'list' ? this.sortedBackupUsers.length : this.sortedBackupDetail.length;
case 'maintance': return this.sortedMaintanceData.length;
case 'maintanceAC': return this.sortedMaintanceACData.length;
case 'air': return this.sortedAirData.length;
case 'gps': return this.sortedGpsData.length;
case 'orbit': return this.sortedOrbitData.length;
case 'ups': return this.sortedUpsData.length;
case 'sparepart': return this.sortedSparepartData.length;
default: return null;
}
}
return null;
},

get filteredSystemUsers() {
const list = [];
for (let key in this.systemUsers) {
const u = this.systemUsers[key] || {};
if (!this.matchGlobal(u, ['username', 'role', 'status'])) continue;
list.push({ firebaseKey: key, ...u });
}
list.sort((a, b) => (a.username || '').localeCompare(b.username || ''));
return list;
},

get filteredSystemUsersCount() {
return this.filteredSystemUsers.length;
},

// Debounce lucide.createIcons agar tidak dipanggil berulang-ulang
_iconTimer: null,
refreshIcons() {
if (this._iconTimer) clearTimeout(this._iconTimer);
this._iconTimer = setTimeout(() => lucide.createIcons(), 150);
},

// Tanggal hari ini (format Indonesia)
get todayId() {
const now = new Date();
const hari = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'][now.getDay()];
const bulan = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'][now.getMonth()];
return `${hari}, ${now.getDate()} ${bulan} ${now.getFullYear()}`;
},

init() {
// Ditunda sampai Alpine selesai menginisialisasi DOM, agar binding :class pada ikon <i data-lucide> tidak kehilangan scope
this.$nextTick(() => lucide.createIcons());
this.initFirebaseData();
// Pantau perubahan status akun: jika dinonaktifkan/dihapus -> paksa logout
this.$watch('systemUsers', () => setTimeout(() => this.ensureActiveSession(), 150));
this.$watch('filterDateStart', () => this.refreshIcons());
this.$watch('filterDateEnd', () => this.refreshIcons());
this.$watch('activeTab', (val) => {
this.refreshIcons();
if(val === 'dashboard') {
setTimeout(() => this.renderDashboardChart(), 100);
}
// Saat masuk halaman DATA/LAPORAN, pastikan grup MAINTANCE terbuka
// beserta sub menunya agar halaman aktif selalu terlihat di sidebar.
if (['user', 'inventaris', 'armada', 'apar'].includes(val)) {
this.maintanceMenuOpen = true;
this.dataMenuOpen = true;
this.laporanMenuOpen = false;
} else if (val === 'laporan') {
this.maintanceMenuOpen = true;
this.laporanMenuOpen = true;
this.dataMenuOpen = false;
}
});
},

async handleLogin() {
const u = (this.loginUsername || '').trim().toUpperCase();
const p = (this.loginPassword || '').trim().toUpperCase();
if (!u || !p) {
this.loginError = 'USERNAME DAN PASSWORD WAJIB DIISI!';
return;
}
// Kunci sementara anti brute-force (percobaan dibatasi + jeda bertingkat)
if (this.isLoginLocked(u)) {
this.loginError = 'AKUN TERKUNCI SEMENTARA KARENA TERLALU BANYAK PERCOBAAN GAGAL. COBA LAGI DALAM ' + this.lockRemaining(u) + '.';
this.loginPassword = '';
return;
}
// Verifikasi matematika setelah 3x gagal
if (this.loginCaptchaRequired(u)) {
if (String(this.captchaInput || '').trim() !== String(this.captchaA + this.captchaB)) {
this.loginError = 'JAWABAN VERIFIKASI KEAMANAN SALAH! SILAKAN COBA LAGI.';
this.newCaptcha();
return;
}
}
let matchedAccount = null;
let matchedKey = null;
for (const [k, usr] of Object.entries(this.systemUsers || {})) {
if (!usr || (usr.username || '').toUpperCase() !== u) continue;
if (await this.verifyPassword(p, usr)) { matchedAccount = usr; matchedKey = k; break; }
}
// BLOKIR LOGIN JIKA AKUN NON-AKTIF
if (matchedAccount && (matchedAccount.status || 'AKTIF').toUpperCase() !== 'AKTIF') {
this.loginError = 'AKUN ANDA NON-AKTIF! SILAKAN HUBUNGI ADMINISTRATOR.';
this.loginPassword = '';
this.recordLoginFail(u);
return;
}
// Tentukan role aktual (hanya ADMIN, IT, HRD, OPS, KADIV),
// lalu petakan ke kunci izin: ADMIN->ADMIN, KADIV->MANAJEMEN (lihat saja), IT/HRD/OPS->OPERATOR
let actualRole = null;
if (matchedAccount) actualRole = (matchedAccount.role || 'IT').toUpperCase();
else if (u === 'ADMIN' && p === 'ADMIN123') actualRole = 'ADMIN';

if (actualRole) {
// Upgrade otomatis password plaintext lama → hash bergaram
if (matchedAccount && matchedKey && !matchedAccount.pwdSalt) this.upgradePassword(matchedKey, p);
const key = this.mapRoleKey(actualRole);
this.isLoggedIn = true;
this.currentUser = u;
this.currentUserRole = key;
this.currentUserRoleLabel = actualRole;
localStorage.setItem('monodash_logged', 'true');
localStorage.setItem('monodash_user', u);
localStorage.setItem('monodash_role', key);
localStorage.setItem('monodash_role_label', actualRole);
try {
localStorage.setItem('monodash_login_at', String(Date.now()));
localStorage.setItem('monodash_last_active', String(Date.now()));
} catch (e) {}
this.clearLoginFail(u);
this.captchaInput = '';
this.newCaptcha();
this.loginError = '';
this.refreshIcons();
} else {
this.recordLoginFail(u);
if (this.isLoginLocked(u)) {
this.loginError = 'TERLALU BANYAK PERCOBAAN GAGAL. AKUN TERKUNCI SELAMA ' + this.lockRemaining(u) + '.';
} else {
const sisa = Math.max(0, 5 - this.failCount(u));
this.loginError = 'USERNAME ATAU PASSWORD SALAH!' + (sisa <= 2 ? ' (KESEMPATAN TERSISA: ' + sisa + 'X)' : '');
}
this.loginPassword = '';
}
},

// Petakan role aktual (ADMIN/IT/HRD/OPS/KADIV) ke kunci izin lama:
// ADMIN->ADMIN (akses penuh), KADIV->MANAJEMEN (hanya lihat),
// IT/HRD/OPS->OPERATOR (kelola data milik sendiri)
mapRoleKey(role) {
const r = (role || '').toUpperCase();
if (r === 'ADMIN') return 'ADMIN';
if (r === 'KADIV' || r === 'MANAJEMEN') return 'MANAJEMEN';
return 'OPERATOR';
},

// Cek apakah role aktual termasuk pengelola data (IT/HRD/OPS)
isEntryRole(role) {
return ['IT', 'HRD', 'OPS', 'OPERATOR'].includes((role || '').toUpperCase());
},

handleLogout() {
this.isLoggedIn = false;
localStorage.removeItem('monodash_logged');
localStorage.removeItem('monodash_user');
localStorage.removeItem('monodash_role');
localStorage.removeItem('monodash_role_label');
localStorage.removeItem('monodash_login_at');
localStorage.removeItem('monodash_last_active');
this.currentUser = 'ADMIN';
this.currentUserRole = 'ADMIN';
this.currentUserRoleLabel = 'ADMIN';
this.loginUsername = '';
this.loginPassword = '';
},

formatDateDisplay(dateStr) {
if (!dateStr) return '-';
const parts = dateStr.split('-');
if (parts.length === 3) {
const year = parts[0];
const monthNames = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGT", "SEP", "OKT", "NOV", "DES"];
const month = monthNames[parseInt(parts[1], 10) - 1] || parts[1];
const day = parseInt(parts[2], 10);
return `${day} ${month} ${year}`;
}
return dateStr.toUpperCase();
},

formatDivisiDisplay(div) {
if (!div) return '-';
const d = div.trim().toUpperCase();
if (d === 'INTERNASIONAL') return 'INTER';
if (d === 'DOMESTIK') return 'DOM';
return d;
},

formatBulanDisplay(bulanStr) {
if (!bulanStr) return '-';
const parts = bulanStr.split('-');
if (parts.length === 2) {
const year = parts[0];
const monthNames = ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI", "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];
const month = monthNames[parseInt(parts[1], 10) - 1] || parts[1];
return `${month} ${year}`;
}
return bulanStr.toUpperCase();
},

formatRupiah(val) {
if (val === '' || val === null || val === undefined || isNaN(val) || Number(val) === 0) return '-';
return 'Rp ' + Number(val).toLocaleString('id-ID');
},

exportTable(type) {
const data = this.sortedLaporanPenanganans;
if (data.length === 0) {
alert('TIDAK ADA DATA UNTUK DIEXPORT!');
return;
}

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table { border-collapse: collapse; font-family: sans-serif; font-size: 11px; } th, td { border: 1px solid #000000; padding: 6px; text-align: center; vertical-align: middle; } th { background-color: #f0f0f0; font-weight: bold; font-size: 13px; }</style></head><body>';
html += '<table border="1">';
html += '<thead>';
html += '<tr>';
html += '<th colspan="6" style="font-weight:bold; font-size:13px;">MASALAH</th>';
html += '<th colspan="2" style="font-weight:bold; font-size:13px;">SOLUSI</th>';
html += '<th rowspan="2" style="font-weight:bold; font-size:13px;">STATUS</th>';
html += '</tr>';
html += '<tr>';
html += '<th style="font-weight:bold; font-size:12px;">NO</th>';
html += '<th style="font-weight:bold; font-size:12px;">TGL</th>';
html += '<th style="font-weight:bold; font-size:12px;">DIVISI</th>';
html += '<th style="font-weight:bold; font-size:12px;">KODE USER</th>';
html += '<th style="font-weight:bold; font-size:12px;">JENIS</th>';
html += '<th style="font-weight:bold; font-size:12px;">KETERANGAN</th>';
html += '<th style="font-weight:bold; font-size:12px;">TGL</th>';
html += '<th style="font-weight:bold; font-size:12px;">KETERANGAN</th>';
html += '</tr>';
html += '</thead>';
html += '<tbody>';

data.forEach((item, idx) => {
html += '<tr>';
html += `<td style="font-size:11px;">${idx + 1}</td>`;
html += `<td style="font-size:11px;">${this.formatDateDisplay(item.tglMasalah)}</td>`;
html += `<td style="font-size:11px;">${this.formatDivisiDisplay(item.divisi)}</td>`;
html += `<td style="font-size:11px;">${(item.kode || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${(item.jenis || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${(item.keteranganMasalah || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${this.formatDateDisplay(item.tglSolusi)}</td>`;
html += `<td style="font-size:11px;">${(item.keteranganSolusi || '-').toUpperCase()}</td>`;
html += `<td style="text-align:center; font-weight:bold; font-size:11px;">${(item.status || 'PENDING').toUpperCase()}</td>`;
html += '</tr>';
});

html += '</tbody></table></body></html>';

const uri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
const downloadLink = document.createElement("a");
downloadLink.href = uri;
downloadLink.download = `laporan_penanganan_${Date.now()}.xls`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);
} else if (type === 'csv') {
let csv = [];
csv.push('"MASALAH","","","","","","SOLUSI","","STATUS"');
csv.push('"NO","TGL","DIVISI","KODE USER","JENIS","KETERANGAN","TGL","KETERANGAN",""');
data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + this.formatDateDisplay(item.tglMasalah) + '"',
'"' + this.formatDivisiDisplay(item.divisi) + '"',
'"' + (item.kode || '-').toUpperCase() + '"',
'"' + (item.jenis || '-').toUpperCase() + '"',
'"' + (item.keteranganMasalah || '-').toUpperCase() + '"',
'"' + this.formatDateDisplay(item.tglSolusi) + '"',
'"' + (item.keteranganSolusi || '-').toUpperCase() + '"',
'"' + (item.status || 'PENDING').toUpperCase() + '"'
];
csv.push(row.join(','));
});
const csvString = csv.join('\n');
const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const downloadLink = document.createElement("a");
downloadLink.href = url;
downloadLink.download = `laporan_penanganan_${Date.now()}.csv`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);
} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=900');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN DATA PENANGANAN</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:11px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:6px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:13px;} td{font-size:11px;}</style>');
win.document.write('</head><body>');
win.document.write('<h2>LAPORAN DATA PENANGANAN (MASALAH & SOLUSI)</h2>');

let html = '<table border="1"><thead>';
html += '<tr><th colspan="6" style="font-weight:bold; font-size:13px;">MASALAH</th><th colspan="2" style="font-weight:bold; font-size:13px;">SOLUSI</th><th rowspan="2" style="font-weight:bold; font-size:13px;">STATUS</th></tr>';
html += '<tr><th style="font-weight:bold; font-size:12px;">NO</th><th style="font-weight:bold; font-size:12px;">TGL</th><th style="font-weight:bold; font-size:12px;">DIVISI</th><th style="font-weight:bold; font-size:12px;">KODE USER</th><th style="font-weight:bold; font-size:12px;">JENIS</th><th style="font-weight:bold; font-size:12px;">KETERANGAN</th><th style="font-weight:bold; font-size:12px;">TGL</th><th style="font-weight:bold; font-size:12px;">KETERANGAN</th></tr>';
html += '</thead><tbody>';
data.forEach((item, idx) => {
html += '<tr>';
html += `<td>${idx + 1}</td>`;
html += `<td>${this.formatDateDisplay(item.tglMasalah)}</td>`;
html += `<td>${this.formatDivisiDisplay(item.divisi)}</td>`;
html += `<td>${(item.kode || '-').toUpperCase()}</td>`;
html += `<td>${(item.jenis || '-').toUpperCase()}</td>`;
html += `<td>${(item.keteranganMasalah || '-').toUpperCase()}</td>`;
html += `<td>${this.formatDateDisplay(item.tglSolusi)}</td>`;
html += `<td>${(item.keteranganSolusi || '-').toUpperCase()}</td>`;
html += `<td style="text-align:center; font-weight:bold;">${(item.status || 'PENDING').toUpperCase()}</td>`;
html += '</tr>';
});
html += '</tbody></table>';

win.document.write(html);
win.document.write('</body></html>');
win.document.close();
win.focus();
setTimeout(() => {
win.print();
win.close();
}, 500);
}
},

exportMaintanceTable(type) {
const dataKom = this.sortedMaintanceKomputer;
const dataPrn = this.sortedMaintancePrinter;
if (dataKom.length === 0 && dataPrn.length === 0) {
alert('TIDAK ADA DATA MAINTANCE UNTUK DIEXPORT!');
return;
}

const tahun = this.filterMaintanceTahun || new Date().getFullYear();
const lokasi = this.filterMaintanceLokasi || 'MEIKO';
const title = 'LAPORAN MAINTANCE ' + lokasi + ' TAHUN ' + tahun;
const showAkun = false; // DATA BERSAMA: kolom akun tidak ditampilkan di export
const months = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agt', 'sep', 'okt', 'nov', 'des'];
const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];

const head = () => {
let h = '<tr><th>NO</th><th>KODE</th><th>JENIS</th><th>KETERANGAN</th><th>DIVISI</th><th>PENGGUNA</th>';
monthNames.forEach(m => { h += `<th>${m}</th>`; });
if (showAkun) h += '<th>AKUN</th>';
return h + '</tr>';
};

const rows = (data) => {
if (data.length === 0) {
const span = 18 + (showAkun ? 1 : 0);
return `<tr><td colspan="${span}">TIDAK ADA DATA</td></tr>`;
}
let s = '';
data.forEach((item, idx) => {
s += '<tr>';
s += `<td>${idx + 1}</td>`;
s += `<td>${(item.kode || '-').toUpperCase()}</td>`;
s += `<td>${(item.jenis || '-').toUpperCase()}</td>`;
s += `<td>${(item.keterangan || '-').toUpperCase()}</td>`;
s += `<td>${(item.divisi || '-').toUpperCase()}</td>`;
s += `<td>${(item.pengguna || '-').toUpperCase()}</td>`;
months.forEach(m => {
const val = (item.months && item.months[m]) ? String(item.months[m]).trim() : '';
s += `<td>${val ? val.toUpperCase() : '-'}</td>`;
});
if (showAkun) s += `<td>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

const style = `
body{font-family:sans-serif;font-size:10px;text-transform:uppercase;color:#18181b;}
h2{margin:0 0 4px 0;} h3{margin:14px 0 6px 0;font-size:12px;}
table{width:100%;border-collapse:collapse;margin-bottom:18px;}
th,td{border:1px solid #999;padding:4px;text-align:center;vertical-align:middle;font-size:10px;}
th{background:#eee;font-weight:bold;font-size:11px;}
table.prn th{background:#e0e7ff;}
`;

const body = `
<h3>A. TABEL MAINTANCE KOMPUTER / LAPTOP</h3>
<table border="1"><thead>${head()}</thead><tbody>${rows(dataKom)}</tbody></table>
<h3>B. TABEL MAINTANCE PRINTER</h3>
<table border="1" class="prn"><thead>${head()}</thead><tbody>${rows(dataPrn)}</tbody></table>
`;

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/>';
html += `<style>${style}</style></head><body><h2>${title}</h2>${body}</body></html>`;
const a = document.createElement("a");
a.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
a.download = `laporan_maintance_${tahun}_${Date.now()}.xls`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'KODE', 'JENIS', 'KETERANGAN', 'DIVISI', 'PENGGUNA', ...monthNames];
if (showAkun) header.push('AKUN');

const pushSection = (judul, data) => {
csv.push(`"${judul}"`);
csv.push(header.map(h => `"${h}"`).join(','));
if (data.length === 0) {
csv.push('"TIDAK ADA DATA"');
} else {
data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + (item.kode || '-').toUpperCase() + '"',
'"' + (item.jenis || '-').toUpperCase() + '"',
'"' + (item.keterangan || '-').toUpperCase() + '"',
'"' + (item.divisi || '-').toUpperCase() + '"',
'"' + (item.pengguna || '-').toUpperCase() + '"'
];
months.forEach(m => {
const val = (item.months && item.months[m]) ? String(item.months[m]).trim() : '';
row.push('"' + (val ? val.toUpperCase() : '-') + '"');
});
if (showAkun) row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
csv.push(row.join(','));
});
}
csv.push('');
};

csv.push(`"${title}"`);
csv.push('');
pushSection('A. TABEL MAINTANCE KOMPUTER / LAPTOP', dataKom);
pushSection('B. TABEL MAINTANCE PRINTER', dataPrn);

const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
const a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = `laporan_maintance_${tahun}_${Date.now()}.csv`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=1100');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN MAINTANCE</title>');
win.document.write(`<style>${style}</style></head><body>`);
win.document.write(`<h2>${title}</h2>${body}`);
win.document.write('</body></html>');
win.document.close(); win.focus();
setTimeout(() => { win.print(); win.close(); }, 500);
}
},

exportOrbitTable(type) {
const data = this.sortedOrbitData;
if (data.length === 0) {
alert('TIDAK ADA DATA ORBIT UNTUK DIEXPORT!');
return;
}

// Kolom AKUN sengaja tidak dimasukkan ke export
const showAkun = false;
const title = 'PEMAKAIAN KUOTA - ' + (this.orbitType || 'ORBIT DOMESTIK') + (this.filterOrbitBulan ? ' (' + this.filterOrbitBulan + ')' : '');

// Header tabel (sama dengan tampilan di layar)
const head = '<tr>'
+ '<th>NO</th>'
+ '<th>TANGGAL, BULAN &amp; TAHUN</th>'
+ '<th>PEMBELIAN KUOTA (GB)</th>'
+ '<th>SISA KUOTA (GB)</th>'
+ '<th>KUOTA TERPAKAI (GB)</th>'
+ '<th>HARGA (RP)</th>'
+ (showAkun ? '<th>AKUN</th>' : '')
+ '</tr>';

// Legenda penanda pembelian (sama seperti di layar)
const legend = '<p class="legend"><span class="sw"></span> ADA PEMBELIAN KUOTA</p>';

// Baris tabel: baris pembelian diberi blok kuning + badge BELI
const buildRows = () => {
let s = '';
data.forEach((item, idx) => {
const isBeli = this.isOrbitPurchaseRow(item);
const terpakai = this.formatTerpakai(idx, data);
const beli = (item.beliGb !== '' && item.beliGb !== null && !isNaN(item.beliGb) && Number(item.beliGb) > 0) ? item.beliGb : '-';
const sisa = (item.sisaGb !== '' && item.sisaGb !== null && !isNaN(item.sisaGb)) ? item.sisaGb : '-';
const harga = (item.harga !== '' && item.harga !== null && !isNaN(item.harga) && Number(item.harga) > 0) ? this.formatRupiah(item.harga) : '-';
const terpakaiVal = this.calculateTerpakai(idx, data);
const lintasBulan = (!isBeli && this.isPrevBulanBeda(idx, data)) ? ' &#10548;' : '';

// Warna sel mengikuti tampilan layar
const bg = isBeli ? ' bgcolor="#FEF3C7"' : '';
const rowCls = isBeli ? ' class="beli"' : '';
const tdBeli = isBeli ? ' class="cBeli"' : '';
const tdTerpakai = terpakaiVal === null ? ' class="cMuted"' : (terpakaiVal < 0 ? ' class="cPlus"' : ' class="cPakai"');

s += `<tr${rowCls}${bg}>`;
s += `<td${bg} class="cNo">${idx + 1}</td>`;
s += `<td${bg} class="cTgl">${this.formatDateDisplay(item.tanggal)}${isBeli ? ' <span class="badge">BELI</span>' : ''}</td>`;
s += `<td${bg}${tdBeli}>${beli}</td>`;
s += `<td${bg} class="cSisa">${sisa}</td>`;
s += `<td${bg}${tdTerpakai}>${terpakai}${lintasBulan}</td>`;
s += `<td${bg}>${harga}</td>`;
if (showAkun) s += `<td${bg}>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

// Gaya tampilan menyerupai tabel di layar
const style = `
body { font-family: sans-serif; text-transform: uppercase; color:#18181b; }
h2, h3 { margin:0 0 6px 0; }
table { width:100%; border-collapse: collapse; font-size: 11px; }
th, td { border: 1px solid #d4d4d8; padding: 6px; text-align: center; vertical-align: middle; }
th { background-color: #f4f4f5; font-weight: bold; font-size: 12px; color:#27272a; }
tr.beli td { background-color: #FEF3C7; }
.cNo { font-weight: bold; }
.cTgl { font-family: monospace; font-weight: bold; }
.cBeli { font-family: monospace; font-weight: bold; color: #059669; }
.cSisa { font-family: monospace; font-weight: bold; }
.cPakai { font-family: monospace; font-weight: bold; color: #2563eb; }
.cPlus { font-family: monospace; font-weight: bold; color: #059669; }
.cMuted { font-family: monospace; color: #a1a1aa; }
.badge { background:#FDE68A; border:1px solid #F59E0B; color:#78350F; font-size:9px; font-weight:bold; padding:1px 4px; border-radius:3px; }
.legend { font-size:10px; font-weight:bold; color:#92400E; margin:0 0 8px 0; }
.legend .sw { display:inline-block; width:10px; height:10px; background:#FDE68A; border:1px solid #F59E0B; vertical-align:middle; margin-right:4px; }
`;

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/>';
html += `<style>${style}</style></head><body>`;
html += `<h3>${title}</h3>${legend}`;
html += `<table border="1"><thead>${head}</thead><tbody>${buildRows()}</tbody></table>`;
html += '</body></html>';

const uri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
const downloadLink = document.createElement("a");
downloadLink.href = uri;
downloadLink.download = `laporan_orbit_${(this.orbitType || 'DOMESTIK').toLowerCase()}_${Date.now()}.xls`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'TANGGAL, BULAN & TAHUN', 'PEMBELIAN KUOTA (GB)', 'SISA KUOTA (GB)', 'KUOTA TERPAKAI (GB)', 'HARGA (RP)', 'KETERANGAN'];
csv.push(header.map(h => `"${h}"`).join(','));

data.forEach((item, idx) => {
const isBeli = this.isOrbitPurchaseRow(item);
const terpakai = this.formatTerpakai(idx, data);
const beli = (item.beliGb !== '' && item.beliGb !== null && !isNaN(item.beliGb) && Number(item.beliGb) > 0) ? item.beliGb : '-';
const sisa = (item.sisaGb !== '' && item.sisaGb !== null && !isNaN(item.sisaGb)) ? item.sisaGb : '-';
const harga = (item.harga !== '' && item.harga !== null && !isNaN(item.harga) && Number(item.harga) > 0) ? this.formatRupiah(item.harga) : '-';

const row = [
'"' + (idx + 1) + '"',
'"' + this.formatDateDisplay(item.tanggal) + '"',
'"' + beli + '"',
'"' + sisa + '"',
'"' + terpakai + '"',
'"' + harga + '"',
'"' + (isBeli ? 'ADA PEMBELIAN KUOTA' : '-') + '"'
];
csv.push(row.join(','));
});

const csvString = csv.join('\n');
const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const downloadLink = document.createElement("a");
downloadLink.href = url;
downloadLink.download = `laporan_orbit_${(this.orbitType || 'DOMESTIK').toLowerCase()}_${Date.now()}.csv`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=950');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN PEMAKAIAN KUOTA MODEM</title>');
win.document.write(`<style>${style} @media print { tr.beli td { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }</style>`);
win.document.write('</head><body>');
win.document.write(`<h2>${title}</h2>${legend}`);
win.document.write(`<table border="1"><thead>${head}</thead><tbody>${buildRows()}</tbody></table>`);
win.document.write('</body></html>');
win.document.close();
win.focus();
setTimeout(() => {
win.print();
win.close();
}, 500);
}
},

get roleFilteredEntries() {
const entries = Object.entries(this.laporanPenanganans);
const role = (this.currentUserRole || '').toUpperCase();
const user = (this.currentUser || '').toUpperCase();

return entries.filter(([key, item]) => {
if (!this.isCreatorActive(item.createdBy)) return false;
if (!this.matchGlobal(item, ['tglMasalah', 'divisi', 'kode', 'jenis', 'keteranganMasalah', 'tglSolusi', 'keteranganSolusi', 'status', 'createdBy'])) return false;
if (role === 'OPERATOR') {
if (item.createdBy && item.createdBy.toUpperCase() !== user) {
return false;
}
} else if (role === 'MANAJEMEN' || role === 'ADMIN') {
if (this.filterOperator && this.filterOperator !== 'ALL') {
if (!item.createdBy || item.createdBy.toUpperCase() !== this.filterOperator.toUpperCase()) {
return false;
}
}
}
return true;
});
},

get roleFilteredTotalCount() {
return this.roleFilteredEntries.length;
},

// Cek apakah pemilik data (createdBy) masih terdaftar & berstatus AKTIF
isCreatorActive(createdBy) {
const cb = (createdBy || '').trim().toUpperCase();
if (!cb || cb === '-') return true;
let found = null;
for (let k in this.systemUsers) {
const su = this.systemUsers[k];
if ((su.username || '').trim().toUpperCase() === cb) { found = su; break; }
}
if (!found) return false; // AKUN SUDAH DIHAPUS -> DATA TIDAK DITAMPILKAN
return (found.status || 'AKTIF').toUpperCase() === 'AKTIF';
},

// Status akun yang sedang login
get isCurrentUserActive() {
return this.isCreatorActive(this.currentUser);
},

// Boleh mengelola data (tambah/edit/hapus)?
canManage() {
if (!this.isCurrentUserActive) {
alert('AKUN ANDA NON-AKTIF ATAU SUDAH DIHAPUS! ANDA TIDAK DAPAT MENGELOLA DATA.');
this.handleLogout();
return false;
}
if ((this.currentUserRole || '').toUpperCase() === 'MANAJEMEN') {
alert('ROLE MANAJEMEN HANYA DAPAT MELIHAT DATA.');
return false;
}
return true;
},

// Paksa keluar jika akun dinonaktifkan / dihapus saat sesi berjalan
ensureActiveSession() {
if (!this.isLoggedIn) return;
if (!this.isCreatorActive(this.currentUser)) {
alert('AKUN ANDA TELAH DINONAKTIFKAN ATAU DIHAPUS OLEH ADMINISTRATOR. SESI ANDA DIAKHIRI.');
this.handleLogout();
}
},

hasLaporanAccess(subName) {
const user = (this.currentUser || '').toUpperCase();
const role = (this.currentUserRole || '').toUpperCase();
if(role === 'ADMIN') return true;
for(let k in this.systemUsers) {
const su = this.systemUsers[k];
if((su.username || '').toUpperCase() === user) {
if(su.laporanAccess && Array.isArray(su.laporanAccess)) {
return su.laporanAccess.includes(subName);
}
}
}
return true; // default access if not specified
},

resetDateFilter() {
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const monthStr = String(month).padStart(2, '0');
const lastDay = new Date(year, month, 0).getDate();
this.filterDateStart = `${year}-${monthStr}-01`;
this.filterDateEnd = `${year}-${monthStr}-${lastDay}`;
},

resetGpsDateFilter() {
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const monthStr = String(month).padStart(2, '0');
const lastDay = new Date(year, month, 0).getDate();
this.filterGpsDateStart = `${year}-${monthStr}-01`;
this.filterGpsDateEnd = `${year}-${monthStr}-${lastDay}`;
},

get sortedLaporanPenanganans() {
const entries = this.roleFilteredEntries;
const start = this.filterDateStart ? this.filterDateStart : null;
const end = this.filterDateEnd ? this.filterDateEnd : null;

return entries.filter(([key, item]) => {
if (!item.tglMasalah) return true;
const itemDate = item.tglMasalah;
if (start && itemDate < start) return false;
if (end && itemDate > end) return false;
return true;
}).sort((a, b) => {
const dateA = a[1].tglMasalah || '';
const dateB = b[1].tglMasalah || '';
return dateA.localeCompare(dateB);
}).map(([firebaseKey, val]) => {
return { firebaseKey, ...val };
});
},

getReportDivisions() {
const divs = new Set();
Object.values(this.users).forEach(u => {
if (u.divisi && u.divisi !== '-') divs.add(u.divisi.toUpperCase());
});
const q = (this.lapDivisi || '').toUpperCase();
return Array.from(divs).filter(d => d.includes(q));
},

getRegisteredOperators() {
const ops = new Set();
Object.values(this.systemUsers).forEach(u => {
if (u.username && this.isEntryRole(u.role) && (u.status || 'AKTIF').toUpperCase() === 'AKTIF') {
ops.add(u.username.toUpperCase());
}
});
Object.values(this.laporanPenanganans).forEach(l => {
if (l.createdBy && this.isCreatorActive(l.createdBy)) {
let foundAsOp = false;
for(let k in this.systemUsers) {
const su = this.systemUsers[k];
if((su.username || '').toUpperCase() === (l.createdBy || '').toUpperCase() && this.isEntryRole(su.role)) {
foundAsOp = true;
break;
}
}
if(foundAsOp || !Object.values(this.systemUsers).some(su => (su.username || '').toUpperCase() === (l.createdBy || '').toUpperCase())) {
ops.add(l.createdBy.toUpperCase());
}
}
});
return Array.from(ops);
},

getReportCodesWithUser() {
const results = [];
const selectedDivisi = (this.lapDivisi || '').trim().toUpperCase();
const q = (this.lapKode || '').trim().toUpperCase();

Object.values(this.users).forEach(u => {
if (u.kode && u.kode !== '-') {
const uDiv = (u.divisi || '').trim().toUpperCase();
const uKode = u.kode.toUpperCase();
const uensk = (u.namaUser || '-').toUpperCase();

if (!selectedDivisi || uDiv === selectedDivisi) {
if (!q || uKode.includes(q)) {
results.push({
kode: uKode,
divisi: uDiv,
namaUser: uensk
});
}
}
}
});
const unique = [];
const seen = new Set();
results.forEach(item => {
if (!seen.has(item.kode)) {
seen.add(item.kode);
unique.push(item);
}
});
return unique;
},

// Ambil NAMA USER berdasarkan KODE dari database Data User
getNamaUserByKode(kode) {
const k = (kode || '').trim().toUpperCase();
if (!k) return '';
let nama = '';
Object.values(this.users).forEach(u => {
if ((u.kode || '').trim().toUpperCase() === k) {
nama = (u.namaUser || '').toUpperCase();
}
});
return nama && nama !== '-' ? nama : '';
},

getUniqueUserCodes() {
let list = [];
Object.values(this.users).forEach(u => {
if (u.kode && u.kode !== '-') {
list.push({
kode: (u.kode || '').toUpperCase(),
divisi: (u.divisi || '-').toUpperCase(),
namaUser: (u.namaUser || '-').toUpperCase()
});
}
});
const q = (this.maintanceKode || '').trim().toUpperCase();
if (q) {
list = list.filter(i => i.kode.includes(q));
}
return list;
},

// Urutkan KODE secara alami: M-1, M-2, ... M-10, M-11 (bukan M-1, M-10, M-11, M-2)
// Mengambil angka terakhir dari kode sebagai acuan urutan, contoh: M-1 -> 1, PC/012 -> 12
maintanceKodeKey(kode) {
const k = (kode || '').toString().trim();
if (!k || k === '-') return null;
const m = k.match(/(\d+)(?!.*\d)/); // angka terakhir dalam kode
if (!m) return null;
return { prefix: k.substring(0, m.index).toUpperCase(), num: parseInt(m[1], 10) };
},

compareMaintanceKode(a, b) {
const ka = this.maintanceKodeKey(a.kode);
const kb = this.maintanceKodeKey(b.kode);
// Tanpa kode -> ke paling bawah
if (!ka && !kb) return 0;
if (!ka) return 1;
if (!kb) return -1;
// Beda prefix -> urut abjad prefix
if (ka.prefix !== kb.prefix) return ka.prefix.localeCompare(kb.prefix);
// Prefix sama -> urut angka menaik
if (ka.num !== kb.num) return ka.num - kb.num;
// Angka sama -> fallback ke teks kode
return (a.kode || '').localeCompare(b.kode || '');
},

get sortedMaintanceData() {
// DATA BERSAMA: tidak difilter per akun
let list = [];
for(let key in this.maintanceData) {
const item = this.maintanceData[key];
if (!this.matchGlobal(item, ['kode', 'jenis', 'keterangan', 'divisi', 'pengguna', 'createdBy'])) continue;
if (this.filterMaintanceTahun) {
const itemYear = item.createdAt ? new Date(item.createdAt).getFullYear().toString() : new Date().getFullYear().toString();
if (itemYear !== this.filterMaintanceTahun.toString()) {
continue;
}
}
if (this.filterMaintanceLokasi) {
const itemLoc = (item.lokasiMaintance || item.lokasi || item.divisi || 'MEIKO').toUpperCase();
if (itemLoc !== this.filterMaintanceLokasi.toUpperCase()) {
continue;
}
}
list.push({ firebaseKey: key, ...item });
}
// Urutkan berdasarkan KODE sesuai nomor data (M-1 -> nomor 1, dst.)
list.sort((a, b) => {
const byKode = this.compareMaintanceKode(a, b);
if (byKode !== 0) return byKode;
// Fallback bila kode sama / tidak berkode: urut waktu dibuat
return (a.createdAt || 0) - (b.createdAt || 0);
});
return list;
},

// TABEL 1: MAINTANCE KOMPUTER -> jenis KOMPUTER & LAPTOP
get sortedMaintanceKomputer() {
return this.sortedMaintanceData.filter(it => {
const j = (it.jenis || 'KOMPUTER').toUpperCase();
return j !== 'PRINTER';
});
},

// TABEL 2: MAINTANCE PRINTER -> jenis PRINTER
get sortedMaintancePrinter() {
return this.sortedMaintanceData.filter(it => (it.jenis || '').toUpperCase() === 'PRINTER');
},

getReportJenisList() {
const jenis = new Set();
Object.values(this.inventaris).forEach(inv => {
if (inv.kode && inv.kode !== '-') {
jenis.add(inv.kode.toUpperCase());
}
});
Object.values(this.penanganans).forEach(p => {
if (p.kodeJenis) jenis.add(p.kodeJenis.toUpperCase());
});
const q = (this.lapJenis || '').toUpperCase();
return Array.from(jenis).filter(j => j.includes(q));
},

getPendingLaporanList() {
let list = [];
const role = (this.currentUserRole || '').toUpperCase();
const user = (this.currentUser || '').toUpperCase();

// Kumpulkan keterangan masalah yang sudah berstatus OK (sudah pernah ditangani)
const resolvedKeterangan = new Set();
Object.values(this.laporanPenanganans).forEach(item => {
if((item.status || '').toUpperCase() === 'OK' && item.keteranganMasalah) {
resolvedKeterangan.add(item.keteranganMasalah.trim().toUpperCase());
}
});

for(let key in this.laporanPenanganans) {
const item = this.laporanPenanganans[key];
const status = (item.status || '').toUpperCase();
const ketMasalah = (item.keteranganMasalah || '').trim().toUpperCase();

// Data dari akun yang sudah dihapus / non-aktif tidak ditampilkan
if (!this.isCreatorActive(item.createdBy)) continue;

// FILTER AKUN: hanya tampil sesuai akun yang menginput laporan pending
if (role === 'OPERATOR') {
if ((item.createdBy || '').trim().toUpperCase() !== user) continue;
} else if (role === 'MANAJEMEN' || role === 'ADMIN') {
if (this.filterOperator && this.filterOperator !== 'ALL') {
if ((item.createdBy || '').trim().toUpperCase() !== this.filterOperator.toUpperCase()) continue;
}
}

if(status === 'PENDING' && !resolvedKeterangan.has(ketMasalah)) {
list.push({ firebaseKey: key, ...item });
}
}
return list;
},
applyPendingLaporan(key) {
if(!key) return;
const item = this.laporanPenanganans[key];
if(!item) return;

this.lapTglMasalah = item.tglMasalah || new Date().toISOString().split('T')[0];
this.lapDivisi = item.divisi || '';
this.lapKode = item.kode || '';
this.lapJenis = item.jenis || '';
this.lapKetMasalah = item.keteranganMasalah || '';
this.lapTglSolusi = new Date().toISOString().split('T')[0];
this.lapKetSolusi = '';
this.lapStatus = 'OK';
this.editLaporanPenangananKey = null;
this.isLaporanPenangananEditMode = false;
},

get sortedAirData() {
let list = [];
const role = (this.currentUserRole || '').toUpperCase();
const user = (this.currentUser || '').toUpperCase();

for(let key in this.airData) {
const item = this.airData[key];
if (!this.matchGlobal(item, ['bulan', 'lokasi', 'meterAwal', 'meterAkhir', 'keterangan', 'createdBy'])) continue;
if (!this.isCreatorActive(item.createdBy)) continue;
if (role === 'OPERATOR') {
if (item.createdBy && item.createdBy.toUpperCase() !== user) {
continue;
}
} else if (role === 'MANAJEMEN' || role === 'ADMIN') {
if (this.filterOperator && this.filterOperator !== 'ALL') {
if (!item.createdBy || item.createdBy.toUpperCase() !== this.filterOperator.toUpperCase()) {
continue;
}
}
}
list.push({ firebaseKey: key, ...item });
}
list.sort((a, b) => (a.bulan || '').localeCompare(b.bulan || ''));
return list;
},

getUniqueAirLokasi() {
const locs = new Set();
Object.values(this.airData).forEach(item => {
if(item.lokasi) locs.add(item.lokasi.toUpperCase());
});
const q = (this.airLokasi || '').toUpperCase();
return Array.from(locs).filter(l => l.includes(q));
},

// DATA KUOTA MODEM BERSIFAT BERSAMA (SHARED) UNTUK SEMUA AKUN
// Tidak difilter per akun/operator, sehingga data yang diinput user mana pun
// tampil di semua akun. Hanya difilter jenis provider + urut tanggal menaik.
get orbitReferenceList() {
const list = [];

for(let key in this.orbitData) {
const item = this.orbitData[key];
const itemType = (item.type || 'ORBIT DOMESTIK').toUpperCase();
if (itemType !== (this.orbitType || 'ORBIT DOMESTIK').toUpperCase()) {
continue;
}
list.push({ firebaseKey: key, tanggal: (item.tanggal || '').trim(), sisaGb: item.sisaGb });
}
list.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || ''));
return list;
},

// Peta acuan: firebaseKey -> data terakhir SEBELUM tanggal baris tsb (dari seluruh data, LINTAS BULAN)
// Sehingga bila beda bulan, acuan otomatis = DATA TERAKHIR BULAN SEBELUMNYA
get orbitPrevSisaMap() {
const ref = this.orbitReferenceList;
const map = {};
ref.forEach((row, i) => { map[row.firebaseKey] = i > 0 ? ref[i - 1] : null; });
return map;
},

get sortedOrbitData() {
return this.orbitReferenceList.filter(item => {
if (!this.matchGlobal(this.orbitData[item.firebaseKey] || item, ['tanggal', 'beliGb', 'sisaGb', 'harga', 'createdBy'])) return false;
if (!this.filterOrbitBulan) return true;
const itemBulan = (item.bulan || '').trim();
const itemTanggal = (item.tanggal || '').trim();
const derivedBulan = itemTanggal ? itemTanggal.substring(0, 7) : itemBulan;
return derivedBulan === this.filterOrbitBulan;
}).map(item => {
const full = this.orbitData[item.firebaseKey] || {};
return { firebaseKey: item.firebaseKey, ...full };
});
},

get sortedUpsData() {
// DATA BERSAMA: tidak difilter per akun
let list = [];
for(let key in this.upsData) {
const item = this.upsData[key];
if (!this.matchGlobal(item, ['kodeInventaris', 'tahun', 'lokasi', 'pengguna', 'divisi', 'lokasiTerakhir', 'createdBy'])) continue;
list.push({ firebaseKey: key, ...item });
}
// Urutkan sesuai urutan input: data LAMA di atas, data BARU masuk ke nomor berikutnya
list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
return list;
},

// Pembulatan maksimal 2 angka setelah koma (tanpa nol berlebih di belakang)
roundTerpakai(val) {
if (val === null || val === undefined || isNaN(val)) return null;
return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
},

// Apakah baris ini adalah PEMBELIAN (top-up) kuota?
// Yaitu ketika field PEMBELIAN KUOTA dan HARGA keduanya terisi.
isOrbitPurchaseRow(item) {
if (!item) return false;
const beli = item.beliGb;
const harga = item.harga;
const beliOk = (beli !== '' && beli !== null && beli !== undefined && !isNaN(beli) && Number(beli) > 0);
const hargaOk = (harga !== '' && harga !== null && harga !== undefined && !isNaN(harga) && Number(harga) > 0);
return beliOk && hargaOk;
},

// KUOTA TERPAKAI = SISA KUOTA dari data terakhir SEBELUM tanggal baris tsb - SISA KUOTA yang diinput
// Acuan diambil dari seluruh data (bukan hanya yang tampil), jadi kalau BEDA BULAN
// maka otomatis memakai DATA TERAKHIR BULAN SEBELUMNYA.
calculateTerpakai(index, list) {
if (!Array.isArray(list) || index < 0) return null;

const curItem = list[index] || {};
if (!curItem.firebaseKey) return null;

// Baris PEMBELIAN kuota -> KUOTA TERPAKAI dikosongkan (bukan pemakaian)
if (this.isOrbitPurchaseRow(curItem)) return null;

const prev = this.orbitPrevSisaMap[curItem.firebaseKey] || null;
if (!prev) return null;

const prevRaw = prev.sisaGb;
const curRaw = curItem.sisaGb;

const prevValid = (prevRaw !== '' && prevRaw !== null && prevRaw !== undefined && !isNaN(prevRaw));
const curValid = (curRaw !== '' && curRaw !== null && curRaw !== undefined && !isNaN(curRaw));
if (!prevValid || !curValid) return null;

return this.roundTerpakai(Number(prevRaw) - Number(curRaw));
},

// Apakah acuan kuota terpakai berasal dari bulan yang berbeda?
isPrevBulanBeda(index, list) {
const cur = (list || [])[index];
if (!cur || !cur.tanggal) return false;
const prev = this.orbitPrevSisaMap[cur.firebaseKey];
if (!prev || !prev.tanggal) return false;
return prev.tanggal.substring(0, 7) !== cur.tanggal.substring(0, 7);
},

// Keterangan acuan untuk tooltip kolom KUOTA TERPAKAI
terpakaiRefInfo(index, list) {
const cur = (list || [])[index];
if (!cur) return '';
const prev = this.orbitPrevSisaMap[cur.firebaseKey];
if (!prev) return 'BELUM ADA DATA SEBELUMNYA PADA JENIS INI';
return 'ACUAN: ' + this.formatDateDisplay(prev.tanggal) + ' (' + prev.sisaGb + ' GB)'
+ (this.isPrevBulanBeda(index, list) ? ' — DATA TERAKHIR BULAN SEBELUMNYA' : '');
},

// Format tampilan kuota terpakai
formatTerpakai(index, list) {
const val = this.calculateTerpakai(index, list);
if (val === null) return '-';
return String(val);
},

// Pratinjau perhitungan di form input (mengacu data sebelum tanggal yang dipilih)
get orbitPrevSisa() {
const tgl = this.orbitTanggal || '';
if (!tgl) return null;
const ref = this.orbitReferenceList.filter(r => !(this.isOrbitEditMode && r.firebaseKey === this.editOrbitKey));
let prev = null;
ref.forEach(r => { if (r.tanggal && r.tanggal < tgl) prev = r; });
if (!prev) return null;
const raw = prev.sisaGb;
if (raw === '' || raw === null || raw === undefined || isNaN(raw)) return null;
return Number(raw);
},

get orbitPrevTanggal() {
const tgl = this.orbitTanggal || '';
if (!tgl) return '';
const ref = this.orbitReferenceList.filter(r => !(this.isOrbitEditMode && r.firebaseKey === this.editOrbitKey));
let prev = null;
ref.forEach(r => { if (r.tanggal && r.tanggal < tgl) prev = r; });
return prev ? prev.tanggal : '';
},

// Pratinjau: apakah acuan berasal dari bulan sebelumnya?
get orbitPrevBulanBeda() {
const p = this.orbitPrevTanggal;
const t = this.orbitTanggal || '';
if (!p || !t) return false;
return p.substring(0, 7) !== t.substring(0, 7);
},

get orbitTerpakaiPreview() {
// Jika PEMBELIAN KUOTA & HARGA diisi -> pratinjau KUOTA TERPAKAI dikosongkan
if (this.isOrbitPurchaseRow({ beliGb: this.orbitBeliGb, harga: this.orbitHarga })) return null;
const prev = this.orbitPrevSisa;
if (prev === null) return null;
const cur = this.orbitSisaGb;
if (cur === '' || cur === null || cur === undefined || isNaN(cur)) return null;
return this.roundTerpakai(prev - Number(cur));
},

// Apakah form saat ini sedang menginput PEMBELIAN kuota?
get isOrbitPurchaseInput() {
return this.isOrbitPurchaseRow({ beliGb: this.orbitBeliGb, harga: this.orbitHarga });
},

getUniqueUsersList() {
const usrs = new Set();
const selectedLokasi = (this.newInvLokasi || '').trim().toUpperCase();

Object.values(this.users).forEach(u => {
const uDivisi = (u.divisi || '').trim().toUpperCase();
if (selectedLokasi && uDivisi !== selectedLokasi) {
return;
}
if (u.namaUser) {
usrs.add(u.namaUser.toUpperCase());
}
});

const q = (this.newInvUser || '').toUpperCase();
return Array.from(usrs).filter(n => n.includes(q));
},

getUniqueArmadaDivisions() {
const divs = new Set();
Object.values(this.armadaData).forEach(item => {
if(item.divisi) divs.add(item.divisi.toUpperCase());
});
const q = (this.gpsDivisi || '').toUpperCase();
return Array.from(divs).filter(d => d.includes(q));
},

getUniqueInventarisDymoList() {
const list = [];
Object.values(this.inventaris).forEach(inv => {
if (inv.noDymo && inv.noDymo !== '-') {
list.push({
noDymo: (inv.noDymo || '').toUpperCase(),
user: (inv.user || '-').toUpperCase(),
divisi: (inv.lokasi || '-').toUpperCase()
});
}
});
const q = (this.upsKodeInventaris || '').trim().toUpperCase();
if (q) {
return list.filter(i => i.noDymo.includes(q));
}
return list;
},

getFilteredArmadaNopol() {
const nopols = new Set();
const selectedDivisi = (this.gpsDivisi || '').trim().toUpperCase();
Object.values(this.armadaData).forEach(item => {
const itemDivisi = (item.divisi || '').trim().toUpperCase();
if (!selectedDivisi || itemDivisi === selectedDivisi) {
if (item.nopol) nopols.add(item.nopol.toUpperCase());
}
});
const q = (this.gpsNopol || '').toUpperCase();
return Array.from(nopols).filter(n => n.includes(q));
},

// Data GPS setelah filter role, status akun & filter operator (sebelum filter tanggal)
get roleFilteredGpsEntries() {
let list = [];
const role = (this.currentUserRole || '').toUpperCase();
const user = (this.currentUser || '').toUpperCase();

for(let key in this.gpsData) {
const item = this.gpsData[key];
if (!this.matchGlobal(item, ['tanggal', 'nopol', 'divisi', 'keterangan', 'waktu', 'tindakan', 'createdBy'])) continue;
if (!this.isCreatorActive(item.createdBy)) continue;
if (role === 'OPERATOR') {
if (item.createdBy && item.createdBy.toUpperCase() !== user) {
continue;
}
} else if (role === 'MANAJEMEN' || role === 'ADMIN') {
if (this.filterOperator && this.filterOperator !== 'ALL') {
if (!item.createdBy || item.createdBy.toUpperCase() !== this.filterOperator.toUpperCase()) {
continue;
}
}
}
list.push({ firebaseKey: key, ...item });
}
return list;
},

get roleFilteredGpsTotalCount() {
return this.roleFilteredGpsEntries.length;
},

get sortedGpsData() {
const start = this.filterGpsDateStart ? this.filterGpsDateStart : null;
const end = this.filterGpsDateEnd ? this.filterGpsDateEnd : null;

// Urutkan TANGGAL PALING AWAL di baris nomor 1 (menaik / terlama di atas)
return this.roleFilteredGpsEntries.filter(item => {
if (!item.tanggal) return true;
const itemDate = item.tanggal;
if (start && itemDate < start) return false;
if (end && itemDate > end) return false;
return true;
}).sort((a, b) => {
// Data tanpa tanggal ditempatkan di paling bawah
if (!a.tanggal && !b.tanggal) return 0;
if (!a.tanggal) return 1;
if (!b.tanggal) return -1;
return a.tanggal.localeCompare(b.tanggal);
});
},

getUniqueInventarisFields(field) {
const vals = new Set();
const selectedKode = (this.newInvKode || '').trim().toUpperCase();

Object.values(this.inventaris).forEach(item => {
if (field === 'name' || field === 'noDymo') {
if (selectedKode && (item.kode || '').trim().toUpperCase() !== selectedKode) {
return;
}
}
if (item[field] && item[field] !== '-') {
vals.add(item[field].toUpperCase());
}
});

const q = (this[field === 'kode' ? 'newInvKode' : (field === 'name' ? 'newInvName' : 'newInvNoDymo')] || '').toUpperCase();
return Array.from(vals).filter(v => v.includes(q));
},

// Computed for Armada Pagination & Search
get filteredArmadaEntries() {
let list = [];
for(let key in this.armadaData) {
const it = this.armadaData[key];
if (!this.matchGlobal(it, ['divisi', 'nopol'])) continue;
list.push({ firebaseKey: key, ...it });
}
const query = (this.armadaSearchQuery || '').trim().toUpperCase();
if (query) {
list = list.filter(item =>
(item.divisi || '').toUpperCase().includes(query) ||
(item.nopol || '').toUpperCase().includes(query)
);
}
list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
return list;
},

get totalArmadaCount() {
return this.filteredArmadaEntries.length;
},

get totalArmadaPages() {
return Math.ceil(this.totalArmadaCount / this.armadaRowsPerPage) || 1;
},

get paginatedArmadaList() {
const start = (this.armadaCurrentPage - 1) * this.armadaRowsPerPage;
const end = start + this.armadaRowsPerPage;
return this.filteredArmadaEntries.slice(start, end);
},

get showingArmadaStart() {
if (this.totalArmadaCount === 0) return 0;
return (this.armadaCurrentPage - 1) * this.armadaRowsPerPage + 1;
},

get showingArmadaEnd() {
const end = this.armadaCurrentPage * this.armadaRowsPerPage;
return end > this.totalArmadaCount ? this.totalArmadaCount : end;
},

// Computed for Apar Pagination & Search
get filteredAparEntries() {
let list = [];
for(let key in this.aparData) {
const it = this.aparData[key];
if (!this.matchGlobal(it, ['noSeri', 'noDymo', 'tipe', 'berat', 'posisi', 'lokasi', 'status'])) continue;
list.push({ firebaseKey: key, ...it });
}
const query = (this.aparSearchQuery || '').trim().toUpperCase();
if (query) {
list = list.filter(item =>
(item.noSeri || '').toUpperCase().includes(query) ||
(item.noDymo || '').toUpperCase().includes(query) ||
(item.tipe || '').toUpperCase().includes(query) ||
(item.berat || '').toUpperCase().includes(query) ||
(item.posisi || '').toUpperCase().includes(query) ||
(item.lokasi || '').toUpperCase().includes(query) ||
(item.status || '').toUpperCase().includes(query)
);
}
list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
return list;
},

get totalAparCount() {
return this.filteredAparEntries.length;
},

get totalAparPages() {
return Math.ceil(this.totalAparCount / this.aparRowsPerPage) || 1;
},

get paginatedAparList() {
const start = (this.aparCurrentPage - 1) * this.aparRowsPerPage;
const end = start + this.aparRowsPerPage;
return this.filteredAparEntries.slice(start, end);
},

get showingAparStart() {
if (this.totalAparCount === 0) return 0;
return (this.aparCurrentPage - 1) * this.aparRowsPerPage + 1;
},

get showingAparEnd() {
const end = this.aparCurrentPage * this.aparRowsPerPage;
return end > this.totalAparCount ? this.totalAparCount : end;
},

// Computed for Inventaris Pagination & Search
get filteredInventarisEntries() {
let list = [];
for(let key in this.inventaris) {
const it = this.inventaris[key];
if (!this.matchGlobal(it, ['kode', 'name', 'noDymo', 'lokasi', 'user'])) continue;
list.push({ firebaseKey: key, ...it });
}
const query = (this.inventarisSearchQuery || '').trim().toUpperCase();
if (query) {
list = list.filter(item =>
(item.kode || '').toUpperCase().includes(query) ||
(item.name || '').toUpperCase().includes(query) ||
(item.noDymo || '').toUpperCase().includes(query) ||
(item.lokasi || '').toUpperCase().includes(query) ||
(item.user || '').toUpperCase().includes(query)
);
}
list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
return list;
},

get totalInventarisCount() {
return this.filteredInventarisEntries.length;
},

get totalInventarisPages() {
return Math.ceil(this.totalInventarisCount / this.inventarisRowsPerPage) || 1;
},

get paginatedInventarisList() {
const start = (this.inventarisCurrentPage - 1) * this.inventarisRowsPerPage;
const end = start + this.inventarisRowsPerPage;
return this.filteredInventarisEntries.slice(start, end);
},

get showingInventarisStart() {
if (this.totalInventarisCount === 0) return 0;
return (this.inventarisCurrentPage - 1) * this.inventarisRowsPerPage + 1;
},

get showingInventarisEnd() {
const end = this.inventarisCurrentPage * this.inventarisRowsPerPage;
return end > this.totalInventarisCount ? this.totalInventarisCount : end;
},

// Computed for Users
get filteredUsersEntries() {
const entries = Object.entries(this.users);
const query = (this.userSearchQuery || '').trim().toUpperCase();

return entries.filter(([key, u]) => {
if (!this.matchGlobal(u, ['divisi', 'kode', 'pengguna', 'namaUser'])) return false;
if (!query) return true;
return (u.divisi || '').toUpperCase().includes(query) ||
(u.kode || '').toUpperCase().includes(query) ||
(u.pengguna || '').toUpperCase().includes(query) ||
(u.namaUser || '').toUpperCase().includes(query);
});
},

get totalUsersCount() {
return this.filteredUsersEntries.length;
},

get totalPages() {
return Math.ceil(this.totalUsersCount / this.userRowsPerPage) || 1;
},

get paginatedUsersList() {
const start = (this.userCurrentPage - 1) * this.userRowsPerPage;
const end = start + this.userRowsPerPage;
return this.filteredUsersEntries.slice(start, end).map(([firebaseKey, val]) => {
return { firebaseKey, ...val };
});
},

get showingRangeStart() {
if (this.totalUsersCount === 0) return 0;
return (this.userCurrentPage - 1) * this.userRowsPerPage + 1;
},

get showingRangeEnd() {
const end = this.userCurrentPage * this.userRowsPerPage;
return end > this.totalUsersCount ? this.totalUsersCount : end;
},

// Computed for Penanganan
get filteredPenangananEntries() {
const entries = Object.entries(this.penanganans);
const query = (this.penangananSearchQuery || '').trim().toUpperCase();
if (!query) return entries;

return entries.filter(([key, p]) => {
return (p.kodeJenis || '').toUpperCase().includes(query) ||
(p.keterangan || '').toUpperCase().includes(query);
});
},

get totalPenangananCount() {
return this.filteredPenangananEntries.length;
},

get totalPenangananPages() {
return Math.ceil(this.totalPenangananCount / this.penangananRowsPerPage) || 1;
},

get paginatedPenangananList() {
const start = (this.penangananCurrentPage - 1) * this.penangananRowsPerPage;
const end = start + this.penangananRowsPerPage;
return this.filteredPenangananEntries.slice(start, end).map(([firebaseKey, val]) => {
return { firebaseKey, ...val };
});
},

get showingPenangananStart() {
if (this.totalPenangananCount === 0) return 0;
return (this.penangananCurrentPage - 1) * this.penangananRowsPerPage + 1;
},

get showingPenangananEnd() {
const end = this.penangananCurrentPage * this.penangananRowsPerPage;
return end > this.totalPenangananCount ? this.totalPenangananCount : end;
},

getUniqueDivisions() {
const divs = new Set();
Object.values(this.users).forEach(u => {
if (u.divisi && u.divisi !== '-') {
divs.add(u.divisi.toUpperCase());
}
});
const query = (this.newUserDivisi || '').toUpperCase();
return Array.from(divs).filter(d => d.includes(query));
},

initFirebaseData() {
const db = firebase.database();

db.ref('users').on('value', (snapshot) => {
this.users = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA USER: " + err.message;
});

db.ref('inventaris').on('value', (snapshot) => {
this.inventaris = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA INVENTARIS: " + err.message;
});

db.ref('penanganans').on('value', (snapshot) => {
this.penanganans = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA PENANGANAN: " + err.message;
});

db.ref('laporanPenanganans').on('value', (snapshot) => {
this.laporanPenanganans = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT LAPORAN PENANGANAN: " + err.message;
});

db.ref('laporanPenangananLuar').on('value', (snapshot) => {
this.laporanPenangananLuar = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT LAPORAN PENANGANAN DILUAR JAM KERJA: " + err.message;
});

db.ref('pembelianData').on('value', (snapshot) => {
this.pembelianData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA PEMBELIAN INVENTARIS: " + err.message;
});

db.ref('backupUsers').on('value', (snapshot) => {
this.backupUsers = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA USER BACKUP: " + err.message;
});

db.ref('backupDetail').on('value', (snapshot) => {
this.backupDetail = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA BACKUP: " + err.message;
});

db.ref('airData').on('value', (snapshot) => {
this.airData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA AIR: " + err.message;
});

db.ref('armadaData').on('value', (snapshot) => {
this.armadaData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA ARMADA: " + err.message;
});

db.ref('aparData').on('value', (snapshot) => {
this.aparData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA APAR: " + err.message;
});

db.ref('orbitData').on('value', (snapshot) => {
this.orbitData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA ORBIT: " + err.message;
});

db.ref('upsData').on('value', (snapshot) => {
this.upsData = snapshot.val() || {};
this.loading = false;
// Sinkronkan modal riwayat baterai bila sedang terbuka
if (this.bateraiModal && this.selectedBateraiKey && this.upsData[this.selectedBateraiKey]) {
this.selectedBateraiItem = { firebaseKey: this.selectedBateraiKey, ...this.upsData[this.selectedBateraiKey] };
}
setTimeout(() => lucide.createIcons(), 50);
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA UPS: " + err.message;
});

db.ref('sparepartData').on('value', (snapshot) => {
this.sparepartData = snapshot.val() || {};
this.loading = false;
if (this.sparepartHistoryModal && this.selectedSparepartKey && this.sparepartData[this.selectedSparepartKey]) {
this.selectedSparepartItem = { firebaseKey: this.selectedSparepartKey, ...this.sparepartData[this.selectedSparepartKey] };
}
setTimeout(() => lucide.createIcons(), 50);
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA SPAREPART: " + err.message;
});

db.ref('maintanceData').on('value', (snapshot) => {
this.maintanceData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA MAINTANCE: " + err.message;
});

db.ref('gpsData').on('value', (snapshot) => {
this.gpsData = snapshot.val() || {};
this.loading = false;
this.refreshIcons();
}, (err) => {
this.errorMsg = "GAGAL MEMUAT DATA GPS: " + err.message;
});

db.ref('systemUsers').once('value', (snapshot) => {
if (!snapshot.val()) {
db.ref('systemUsers').set({
'admin_default': { username: 'ADMIN', password: 'ADMIN123', role: 'ADMIN', status: 'AKTIF' }
});
}
});

db.ref('systemUsers').on('value', (snapshot) => {
const val = snapshot.val();
if (val) {
this.systemUsers = val;

// SINKRONISASI HAK AKSES: akun yang menyimpan daftar laporanAccess lama
// otomatis ditambah menu baru yang belum dikenal (mis. BACKUP DATA)
const fixes = {};
for (let k in val) {
const acc = val[k] || {};
if (Array.isArray(acc.laporanAccess)) {
const missing = this.laporanMenuKeys.filter(m => !acc.laporanAccess.includes(m));
if (missing.length > 0) {
fixes['systemUsers/' + k + '/laporanAccess'] = [...new Set([...acc.laporanAccess, ...missing])];
}
}
}
if (Object.keys(fixes).length > 0) {
firebase.database().ref().update(fixes).catch(() => {});
}

// Cek status akun yang sedang login secara realtime
setTimeout(() => this.ensureActiveSession(), 100);
this.refreshIcons();
}
});

this.initCharts();
},

// System Users Actions (Admin Only)
openAddSystemUserModal() {
this.isSystemUserEditMode = false;
this.editSystemUserKey = null;
this.sysUserUsername = '';
this.sysUserPassword = '';
this.sysUserRole = 'IT';
this.sysUserStatus = 'AKTIF';
this.sysUserLaporanAccess = ['penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance', 'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history'];
this.systemUserModal = true;
},

editSystemUser(key, usr) {
this.isSystemUserEditMode = true;
this.editSystemUserKey = key;
this.sysUserUsername = usr.username || '';
this.sysUserPassword = '';
this.sysUserRole = usr.role || 'IT';
this.sysUserStatus = (usr.status || 'AKTIF').toUpperCase();
this.sysUserLaporanAccess = usr.laporanAccess || ['penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance', 'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history'];
this.systemUserModal = true;
},

async saveSystemUser() {
if (!this.sysUserUsername) {
alert('USERNAME WAJIB DIISI!');
return;
}
if (!this.isSystemUserEditMode && !this.sysUserPassword) {
alert('PASSWORD WAJIB DIISI!');
return;
}

const payload = {
username: (this.sysUserUsername || '').trim().toUpperCase(),
role: (this.sysUserRole || 'IT').toUpperCase(),
status: (this.sysUserStatus || 'AKTIF').toUpperCase(),
laporanAccess: this.sysUserLaporanAccess || [],
updatedAt: Date.now()
};
// Password tidak pernah disimpan plaintext: selalu hash SHA-256 + garam acak.
// Saat edit akun dan kolom password dikosongkan, password lama dipertahankan.
if (this.sysUserPassword) {
const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
payload.password = await sha256Hex(salt + '|' + (this.sysUserPassword || '').trim().toUpperCase());
payload.pwdSalt = salt;
}

const dbRef = firebase.database().ref('systemUsers');
let promise;
if (this.isSystemUserEditMode && this.editSystemUserKey) {
promise = dbRef.child(this.editSystemUserKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}

promise.then(() => {
this.sysUserUsername = '';
this.sysUserPassword = '';
this.sysUserRole = 'IT';
this.sysUserStatus = 'AKTIF';
this.isSystemUserEditMode = false;
this.editSystemUserKey = null;
this.systemUserModal = false;
setTimeout(() => this.ensureActiveSession(), 300);
}).catch(err => alert('ERROR: ' + err.message));
},

// Toggle cepat AKTIF <-> NON-AKTIF langsung dari tabel
toggleSystemUserStatus(key, usr) {
const current = (usr.status || 'AKTIF').toUpperCase();
const next = current === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
const nama = (usr.username || '').toUpperCase();
const pesan = next === 'AKTIF'
? `AKTIFKAN KEMBALI AKUN "${nama}"?\n\nAKUN DAPAT LOGIN KEMBALI DAN SELURUH DATA LAPORANNYA AKAN DITAMPILKAN LAGI.`
: `NON-AKTIFKAN AKUN "${nama}"?\n\nAKUN TIDAK DAPAT LOGIN, TIDAK DAPAT MENGELOLA DATA, DAN SELURUH DATA LAPORAN YANG PERNAH DIINPUT AKAN DISEMBUNYIKAN.`;
if (!confirm(pesan)) return;

firebase.database().ref('systemUsers/' + key).update({
status: next,
updatedAt: Date.now()
}).then(() => {
setTimeout(() => this.ensureActiveSession(), 300);
}).catch(err => alert('ERROR: ' + err.message));
},

deleteSystemUser(key) {
const usr = this.systemUsers[key] || {};
const nama = (usr.username || '').trim().toUpperCase();

if (!confirm(`HAPUS AKUN "${nama}"?\n\nPERINGATAN: SELURUH DATA LAPORAN YANG PERNAH DIINPUT OLEH AKUN INI AKAN IKUT TERHAPUS PERMANEN DARI SEMUA MENU LAPORAN!`)) {
return;
}

const db = firebase.database();
const nodes = [
'laporanPenanganans', 'laporanPenangananLuar', 'pembelianData',
'maintanceData', 'airData', 'gpsData', 'orbitData',
'upsData', 'sparepartData', 'aparData'
];
const localMap = {
'laporanPenanganans': this.laporanPenanganans,
'laporanPenangananLuar': this.laporanPenangananLuar,
'pembelianData': this.pembelianData,
'maintanceData': this.maintanceData,
'airData': this.airData,
'gpsData': this.gpsData,
'orbitData': this.orbitData,
'upsData': this.upsData,
'sparepartData': this.sparepartData,
'aparData': this.aparData
};

const updates = {};
let totalHapus = 0;
nodes.forEach(node => {
const src = localMap[node] || {};
for (let k in src) {
const cb = (src[k].createdBy || '').trim().toUpperCase();
if (nama && cb === nama) {
updates[`${node}/${k}`] = null;
totalHapus++;
}
}
});

const purge = Object.keys(updates).length > 0 ? db.ref().update(updates) : Promise.resolve();

purge.then(() => {
return db.ref('systemUsers/' + key).remove();
}).then(() => {
delete this.systemUsers[key];
alert(`AKUN "${nama}" BERHASIL DIHAPUS.\n${totalHapus} DATA LAPORAN TERKAIT IKUT DIHAPUS.`);
setTimeout(() => this.ensureActiveSession(), 300);
}).catch(err => alert('ERROR: ' + err.message));
},

// User Actions
openAddUserModal() {
this.isEditMode = false;
this.editUserKey = null;
this.newUserDivisi = '';
this.newUserKode = '';
this.newUserPengguna = '';
this.newUserNama = '';
this.newUserModal = true;
},

viewUser(user) {
this.selectedUser = user;
this.viewUserModal = true;
},

editUser(key, user) {
this.isEditMode = true;
this.editUserKey = key;
this.newUserDivisi = user.divisi || '';
this.newUserKode = user.kode || '';
this.newUserPengguna = user.pengguna || '';
this.newUserNama = user.namaUser || '';
this.newUserModal = true;
},

saveUser() {
if (!this.newUserNama) {
alert('NAMA USER WAJIB DIISI!');
return;
}

const payload = {
divisi: (this.newUserDivisi || '-').toUpperCase(),
kode: (this.newUserKode || '-').toUpperCase(),
pengguna: (this.newUserPengguna || '-').toUpperCase(),
namaUser: (this.newUserNama || '').toUpperCase(),
updatedAt: Date.now()
};

const dbRef = firebase.database().ref('users');

let promise;
if (this.isEditMode && this.editUserKey) {
promise = dbRef.child(this.editUserKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}

promise.then(() => {
this.newUserDivisi = '';
this.newUserKode = '';
this.newUserPengguna = '';
this.newUserNama = '';
this.isEditMode = false;
this.editUserKey = null;
this.newUserModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteUser(key) {
if (confirm('HAPUS DATA USER INI DARI FIREBASE?')) {
firebase.database().ref('users/' + key).remove();
}
},

// Inventory Actions
saveInventory() {
if (!this.newInvName || !this.newInvKode) {
alert('KODE DAN NAMA BARANG WAJIB DIISI!');
return;
}
const payload = {
kode: (this.newInvKode || '').toUpperCase(),
name: (this.newInvName || '').toUpperCase(),
noDymo: (this.newInvNoDymo || '-').toUpperCase(),
lokasi: (this.newInvLokasi || '-').toUpperCase(),
user: (this.newInvUser || '-').toUpperCase(),
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('inventaris');
let promise;
if (this.isInvEditMode && this.editInvKey) {
promise = dbRef.child(this.editInvKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isInvEditMode = false;
this.editInvKey = null;
this.newInvKode = '';
this.newInvName = '';
this.newInvNoDymo = '';
this.newInvLokasi = '';
this.newInvUser = '';
this.newInventoryModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

editInventory(key, item) {
this.isInvEditMode = true;
this.editInvKey = key;
this.newInvKode = item.kode || '';
this.newInvName = item.name || '';
this.newInvNoDymo = item.noDymo || '';
this.newInvLokasi = item.lokasi || '';
this.newInvUser = item.user || '';
this.newInventoryModal = true;
},

deleteInventory(key) {
if (confirm('HAPUS DATA INVENTARIS INI DARI FIREBASE?')) {
firebase.database().ref('inventaris/' + key).remove();
}
},

// Penanganan Actions
openAddPenangananModal() {
this.isPenangananEditMode = false;
this.editPenangananKey = null;
this.penangananKode = '';
this.penangananKeterangan = '';
this.newPenangananModal = true;
},

viewPenanganan(item) {
this.selectedPenanganan = item;
this.viewPenangananModal = true;
},

editPenanganan(key, item) {
this.isPenangananEditMode = true;
this.editPenangananKey = key;
this.penangananKode = item.kodeJenis || '';
this.penangananKeterangan = item.keterangan || '';
this.newPenangananModal = true;
},

savePenanganan() {
if (!this.penangananKode) {
alert('KODE JENIS PENANGANAN WAJIB DIISI!');
return;
}

const payload = {
kodeJenis: (this.penangananKode || '').toUpperCase(),
keterangan: (this.penangananKeterangan || '').toUpperCase(),
updatedAt: Date.now()
};

const dbRef = firebase.database().ref('penanganans');

let promise;
if (this.isPenangananEditMode && this.editPenangananKey) {
promise = dbRef.child(this.editPenangananKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}

promise.then(() => {
this.penangananKode = '';
this.penangananKeterangan = '';
this.isPenangananEditMode = false;
this.editPenangananKey = null;
this.newPenangananModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deletePenanganan(key) {
if (confirm('HAPUS DATA PENANGANAN INI DARI FIREBASE?')) {
firebase.database().ref('penanganans/' + key).remove();
}
},

// Laporan Penanganan (Masalah & Solusi) Actions
// Kosongkan seluruh isian form Laporan Penanganan
resetLaporanPenangananForm() {
const today = new Date().toISOString().split('T')[0];
this.isLaporanPenangananEditMode = false;
this.editLaporanPenangananKey = null;
this.lapTglMasalah = today;
this.lapDivisi = '';
this.lapKode = '';
this.lapJenis = '';
this.lapKetMasalah = '';
this.lapTglSolusi = today;
this.lapKetSolusi = '';
this.lapStatus = 'OK';
},

closeLaporanPenangananModal() {
this.newLaporanPenangananModal = false;
this.resetLaporanPenangananForm();
},

openAddLaporanPenangananModal() {
if (!this.canManage()) return;
this.resetLaporanPenangananForm();
this.lapStatus = 'OK';
this.newLaporanPenangananModal = true;
this.refreshIcons();
},

editLaporanPenanganan(key, item) {
this.isLaporanPenangananEditMode = true;
this.editLaporanPenangananKey = key;
this.lapTglMasalah = item.tglMasalah || '';
this.lapDivisi = item.divisi || '';
this.lapKode = item.kode || '';
this.lapJenis = item.jenis || '';
this.lapKetMasalah = item.keteranganMasalah || '';
this.lapTglSolusi = item.tglSolusi || '';
this.lapKetSolusi = item.keteranganSolusi || '';
this.lapStatus = item.status || 'PENDING';
this.newLaporanPenangananModal = true;
},

saveLaporanPenanganan() {
const newKetMasalah = (this.lapKetMasalah || '').trim().toUpperCase();
const dbRef = firebase.database().ref('laporanPenanganans');

const payload = {
tglMasalah: this.lapTglMasalah || '',
divisi: (this.lapDivisi || '-').toUpperCase(),
kode: (this.lapKode || '-').toUpperCase(),
jenis: (this.lapJenis || '').toUpperCase(),
keteranganMasalah: newKetMasalah,
tglSolusi: this.lapTglSolusi || '',
keteranganSolusi: (this.lapKetSolusi || '-').toUpperCase(),
status: (this.lapStatus || 'PENDING').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};

let promise;
if (this.isLaporanPenangananEditMode && this.editLaporanPenangananKey) {
promise = dbRef.child(this.editLaporanPenangananKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}

promise.then(() => {
this.newLaporanPenangananModal = false;
this.resetLaporanPenangananForm();
}).catch(err => alert('ERROR: ' + err.message));
},

deleteLaporanPenanganan(key) {
if (confirm('HAPUS LAPORAN PENANGANAN INI DARI FIREBASE?')) {
firebase.database().ref('laporanPenanganans/' + key).remove();
}
},

// Laporan Penanganan Diluar Jam Kerja Actions
get roleFilteredLuarEntries() {
const entries = Object.entries(this.laporanPenangananLuar);
const role = (this.currentUserRole || '').toUpperCase();
const user = (this.currentUser || '').toUpperCase();

return entries.filter(([key, item]) => {
if (!this.isCreatorActive(item.createdBy)) return false;
if (!this.matchGlobal(item, ['tglMasalah', 'jam', 'divisi', 'kode', 'jenis', 'keteranganMasalah', 'tglSolusi', 'keteranganSolusi', 'status', 'createdBy'])) return false;
if (role === 'OPERATOR') {
if (item.createdBy && item.createdBy.toUpperCase() !== user) {
return false;
}
} else if (role === 'MANAJEMEN' || role === 'ADMIN') {
if (this.filterOperator && this.filterOperator !== 'ALL') {
if (!item.createdBy || item.createdBy.toUpperCase() !== this.filterOperator.toUpperCase()) {
return false;
}
}
}
return true;
});
},

get roleFilteredLuarTotalCount() {
return this.roleFilteredLuarEntries.length;
},

resetLuarDateFilter() {
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const monthStr = String(month).padStart(2, '0');
const lastDay = new Date(year, month, 0).getDate();
this.filterLuarDateStart = `${year}-${monthStr}-01`;
this.filterLuarDateEnd = `${year}-${monthStr}-${lastDay}`;
},

get sortedLaporanPenangananLuar() {
const entries = this.roleFilteredLuarEntries;
const start = this.filterLuarDateStart ? this.filterLuarDateStart : null;
const end = this.filterLuarDateEnd ? this.filterLuarDateEnd : null;

return entries.filter(([key, item]) => {
if (!item.tglMasalah) return true;
const itemDate = item.tglMasalah;
if (start && itemDate < start) return false;
if (end && itemDate > end) return false;
return true;
}).sort((a, b) => {
const dateA = a[1].tglMasalah || '';
const dateB = b[1].tglMasalah || '';
return dateA.localeCompare(dateB);
}).map(([firebaseKey, val]) => {
return { firebaseKey, ...val };
});
},

getReportDivisionsLuar() {
const divs = new Set();
Object.values(this.users).forEach(u => {
if (u.divisi && u.divisi !== '-') divs.add(u.divisi.toUpperCase());
});
const q = (this.luarDivisi || '').toUpperCase();
return Array.from(divs).filter(d => d.includes(q));
},

getReportCodesWithUserLuar() {
const results = [];
const selectedDivisi = (this.luarDivisi || '').trim().toUpperCase();
const q = (this.luarKode || '').trim().toUpperCase();

Object.values(this.users).forEach(u => {
if (u.kode && u.kode !== '-') {
const uDiv = (u.divisi || '').trim().toUpperCase();
const uKode = u.kode.toUpperCase();
const uensk = (u.namaUser || '-').toUpperCase();

if (!selectedDivisi || uDiv === selectedDivisi) {
if (!q || uKode.includes(q)) {
results.push({
kode: uKode,
divisi: uDiv,
namaUser: uensk
});
}
}
}
});
const unique = [];
const seen = new Set();
results.forEach(item => {
if (!seen.has(item.kode)) {
seen.add(item.kode);
unique.push(item);
}
});
return unique;
},

getReportJenisListLuar() {
const jenis = new Set();
Object.values(this.inventaris).forEach(inv => {
if (inv.kode && inv.kode !== '-') {
jenis.add(inv.kode.toUpperCase());
}
});
Object.values(this.penanganans).forEach(p => {
if (p.kodeJenis) jenis.add(p.kodeJenis.toUpperCase());
});
const q = (this.luarJenis || '').toUpperCase();
return Array.from(jenis).filter(j => j.includes(q));
},

getPendingLaporanLuarList() {
let list = [];
const role = (this.currentUserRole || '').toUpperCase();
const user = (this.currentUser || '').toUpperCase();

const resolvedKeterangan = new Set();
Object.values(this.laporanPenangananLuar).forEach(item => {
if((item.status || '').toUpperCase() === 'OK' && item.keteranganMasalah) {
resolvedKeterangan.add(item.keteranganMasalah.trim().toUpperCase());
}
});

for(let key in this.laporanPenangananLuar) {
const item = this.laporanPenangananLuar[key];
const status = (item.status || '').toUpperCase();
const ketMasalah = (item.keteranganMasalah || '').trim().toUpperCase();

if (!this.isCreatorActive(item.createdBy)) continue;

// FILTER AKUN: hanya tampil sesuai akun yang menginput laporan pending
if (role === 'OPERATOR') {
if ((item.createdBy || '').trim().toUpperCase() !== user) continue;
} else if (role === 'MANAJEMEN' || role === 'ADMIN') {
if (this.filterOperator && this.filterOperator !== 'ALL') {
if ((item.createdBy || '').trim().toUpperCase() !== this.filterOperator.toUpperCase()) continue;
}
}

if(status === 'PENDING' && !resolvedKeterangan.has(ketMasalah)) {
list.push({ firebaseKey: key, ...item });
}
}
return list;
},

applyPendingLaporanLuar(key) {
if(!key) return;
const item = this.laporanPenangananLuar[key];
if(!item) return;

this.luarTglMasalah = item.tglMasalah || new Date().toISOString().split('T')[0];
this.luarJam = item.jam || '';
this.luarDivisi = item.divisi || '';
this.luarKode = item.kode || '';
this.luarJenis = item.jenis || '';
this.luarKetMasalah = item.keteranganMasalah || '';
this.luarTglSolusi = new Date().toISOString().split('T')[0];
this.luarKetSolusi = '';
this.luarStatus = 'OK';
this.editLaporanPenangananLuarKey = null;
this.isLaporanPenangananLuarEditMode = false;
},

resetLaporanPenangananLuarForm() {
const today = new Date().toISOString().split('T')[0];
this.isLaporanPenangananLuarEditMode = false;
this.editLaporanPenangananLuarKey = null;
this.luarTglMasalah = today;
this.luarJam = '';
this.luarDivisi = '';
this.luarKode = '';
this.luarJenis = '';
this.luarKetMasalah = '';
this.luarTglSolusi = today;
this.luarKetSolusi = '';
this.luarStatus = 'OK';
},

closeLaporanPenangananLuarModal() {
this.newLaporanPenangananLuarModal = false;
this.resetLaporanPenangananLuarForm();
},

openAddLaporanPenangananLuarModal() {
if (!this.canManage()) return;
this.resetLaporanPenangananLuarForm();
this.luarStatus = 'OK';
this.newLaporanPenangananLuarModal = true;
this.refreshIcons();
},

editLaporanPenangananLuar(key, item) {
this.isLaporanPenangananLuarEditMode = true;
this.editLaporanPenangananLuarKey = key;
this.luarTglMasalah = item.tglMasalah || '';
this.luarJam = item.jam || '';
this.luarDivisi = item.divisi || '';
this.luarKode = item.kode || '';
this.luarJenis = item.jenis || '';
this.luarKetMasalah = item.keteranganMasalah || '';
this.luarTglSolusi = item.tglSolusi || '';
this.luarKetSolusi = item.keteranganSolusi || '';
this.luarStatus = item.status || 'PENDING';
this.newLaporanPenangananLuarModal = true;
},

saveLaporanPenangananLuar() {
const newKetMasalah = (this.luarKetMasalah || '').trim().toUpperCase();
const dbRef = firebase.database().ref('laporanPenangananLuar');

const payload = {
tglMasalah: this.luarTglMasalah || '',
jam: (this.luarJam || '').toUpperCase(),
divisi: (this.luarDivisi || '-').toUpperCase(),
kode: (this.luarKode || '-').toUpperCase(),
jenis: (this.luarJenis || '').toUpperCase(),
keteranganMasalah: newKetMasalah,
tglSolusi: this.luarTglSolusi || '',
keteranganSolusi: (this.luarKetSolusi || '-').toUpperCase(),
status: (this.luarStatus || 'PENDING').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};

let promise;
if (this.isLaporanPenangananLuarEditMode && this.editLaporanPenangananLuarKey) {
promise = dbRef.child(this.editLaporanPenangananLuarKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}

promise.then(() => {
this.newLaporanPenangananLuarModal = false;
this.resetLaporanPenangananLuarForm();
}).catch(err => alert('ERROR: ' + err.message));
},

deleteLaporanPenangananLuar(key) {
if (confirm('HAPUS LAPORAN PENANGANAN DILUAR JAM KERJA INI DARI FIREBASE?')) {
firebase.database().ref('laporanPenangananLuar/' + key).remove();
}
},

exportTableLuar(type) {
const data = this.sortedLaporanPenangananLuar;
if (data.length === 0) {
alert('TIDAK ADA DATA UNTUK DIEXPORT!');
return;
}

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table { border-collapse: collapse; font-family: sans-serif; font-size: 11px; } th, td { border: 1px solid #000000; padding: 6px; text-align: center; vertical-align: middle; } th { background-color: #f0f0f0; font-weight: bold; font-size: 13px; }</style></head><body>';
html += '<h3>LAPORAN PENANGANAN DILUAR JAM KERJA</h3>';
html += '<table border="1">';
html += '<thead>';
html += '<tr>';
html += '<th colspan="7" style="font-weight:bold; font-size:13px;">MASALAH</th>';
html += '<th colspan="2" style="font-weight:bold; font-size:13px;">SOLUSI</th>';
html += '<th rowspan="2" style="font-weight:bold; font-size:13px;">STATUS</th>';
html += '</tr>';
html += '<tr>';
html += '<th style="font-weight:bold; font-size:12px;">NO</th>';
html += '<th style="font-weight:bold; font-size:12px;">TGL</th>';
html += '<th style="font-weight:bold; font-size:12px;">JAM</th>';
html += '<th style="font-weight:bold; font-size:12px;">DIVISI</th>';
html += '<th style="font-weight:bold; font-size:12px;">KODE USER</th>';
html += '<th style="font-weight:bold; font-size:12px;">JENIS</th>';
html += '<th style="font-weight:bold; font-size:12px;">KETERANGAN</th>';
html += '<th style="font-weight:bold; font-size:12px;">TGL</th>';
html += '<th style="font-weight:bold; font-size:12px;">KETERANGAN</th>';
html += '</tr>';
html += '</thead>';
html += '<tbody>';

data.forEach((item, idx) => {
html += '<tr>';
html += `<td style="font-size:11px;">${idx + 1}</td>`;
html += `<td style="font-size:11px;">${this.formatDateDisplay(item.tglMasalah)}</td>`;
html += `<td style="font-size:11px;">${(item.jam || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${this.formatDivisiDisplay(item.divisi)}</td>`;
html += `<td style="font-size:11px;">${(item.kode || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${(item.jenis || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${(item.keteranganMasalah || '-').toUpperCase()}</td>`;
html += `<td style="font-size:11px;">${this.formatDateDisplay(item.tglSolusi)}</td>`;
html += `<td style="font-size:11px;">${(item.keteranganSolusi || '-').toUpperCase()}</td>`;
html += `<td style="text-align:center; font-weight:bold; font-size:11px;">${(item.status || 'PENDING').toUpperCase()}</td>`;
html += '</tr>';
});

html += '</tbody></table></body></html>';

const uri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
const downloadLink = document.createElement("a");
downloadLink.href = uri;
downloadLink.download = `laporan_penanganan_luar_jam_kerja_${Date.now()}.xls`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);
} else if (type === 'csv') {
let csv = [];
csv.push('"MASALAH","","","","","","","SOLUSI","","STATUS"');
csv.push('"NO","TGL","JAM","DIVISI","KODE USER","JENIS","KETERANGAN","TGL","KETERANGAN",""');
data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + this.formatDateDisplay(item.tglMasalah) + '"',
'"' + (item.jam || '-').toUpperCase() + '"',
'"' + this.formatDivisiDisplay(item.divisi) + '"',
'"' + (item.kode || '-').toUpperCase() + '"',
'"' + (item.jenis || '-').toUpperCase() + '"',
'"' + (item.keteranganMasalah || '-').toUpperCase() + '"',
'"' + this.formatDateDisplay(item.tglSolusi) + '"',
'"' + (item.keteranganSolusi || '-').toUpperCase() + '"',
'"' + (item.status || 'PENDING').toUpperCase() + '"'
];
csv.push(row.join(','));
});
const csvString = csv.join('\n');
const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const downloadLink = document.createElement("a");
downloadLink.href = url;
downloadLink.download = `laporan_penanganan_luar_jam_kerja_${Date.now()}.csv`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);
} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=900');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN PENANGANAN DILUAR JAM KERJA</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:11px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:6px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:13px;} td{font-size:11px;}</style>');
win.document.write('</head><body>');
win.document.write('<h2>LAPORAN PENANGANAN DILUAR JAM KERJA (MASALAH & SOLUSI)</h2>');

let html = '<table border="1"><thead>';
html += '<tr><th colspan="7" style="font-weight:bold; font-size:13px;">MASALAH</th><th colspan="2" style="font-weight:bold; font-size:13px;">SOLUSI</th><th rowspan="2" style="font-weight:bold; font-size:13px;">STATUS</th></tr>';
html += '<tr><th style="font-weight:bold; font-size:12px;">NO</th><th style="font-weight:bold; font-size:12px;">TGL</th><th style="font-weight:bold; font-size:12px;">JAM</th><th style="font-weight:bold; font-size:12px;">DIVISI</th><th style="font-weight:bold; font-size:12px;">KODE USER</th><th style="font-weight:bold; font-size:12px;">JENIS</th><th style="font-weight:bold; font-size:12px;">KETERANGAN</th><th style="font-weight:bold; font-size:12px;">TGL</th><th style="font-weight:bold; font-size:12px;">KETERANGAN</th></tr>';
html += '</thead><tbody>';
data.forEach((item, idx) => {
html += '<tr>';
html += `<td>${idx + 1}</td>`;
html += `<td>${this.formatDateDisplay(item.tglMasalah)}</td>`;
html += `<td>${(item.jam || '-').toUpperCase()}</td>`;
html += `<td>${this.formatDivisiDisplay(item.divisi)}</td>`;
html += `<td>${(item.kode || '-').toUpperCase()}</td>`;
html += `<td>${(item.jenis || '-').toUpperCase()}</td>`;
html += `<td>${(item.keteranganMasalah || '-').toUpperCase()}</td>`;
html += `<td>${this.formatDateDisplay(item.tglSolusi)}</td>`;
html += `<td>${(item.keteranganSolusi || '-').toUpperCase()}</td>`;
html += `<td style="text-align:center; font-weight:bold;">${(item.status || 'PENDING').toUpperCase()}</td>`;
html += '</tr>';
});
html += '</tbody></table>';

win.document.write(html);
win.document.write('</body></html>');
win.document.close();
win.focus();
setTimeout(() => {
win.print();
win.close();
}, 500);
}
},

// ==================== BACKUP DATA ACTIONS ====================
get sortedBackupUsers() {
let list = [];
const q = (this.backupSearchQuery || '').trim().toUpperCase();
for (let key in this.backupUsers) {
const item = this.backupUsers[key];
if (!this.matchGlobal(item, ['lokasi', 'kode', 'divisi', 'namaUser', 'createdBy'])) continue;
if ((item.lokasi || 'JUANDA').toUpperCase() !== (this.backupLokasi || 'JUANDA').toUpperCase()) continue;
if (q) {
const hay = [item.kode, item.divisi, item.namaUser].map(v => (v || '').toString().toUpperCase()).join(' ');
if (!hay.includes(q)) continue;
}
list.push({ firebaseKey: key, ...item });
}
list.sort((a, b) => (a.kode || '').localeCompare(b.kode || ''));
return list;
},

countBackupDetail(userKey) {
let n = 0;
for (let k in this.backupDetail) {
if (this.backupDetail[k].userKey === userKey) n++;
}
return n;
},

get sortedBackupDetail() {
let list = [];
for (let key in this.backupDetail) {
const item = this.backupDetail[key];
if (item.userKey !== this.selectedBackupUserKey) continue;
if (!this.matchGlobal(item, ['tanggal', 'kode', 'namaUser', 'kapasitas', 'createdBy'])) continue;
list.push({ firebaseKey: key, ...item });
}
list.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));
return list;
},

getBackupKodeList() {
const list = [];
const seen = new Set();
Object.values(this.users).forEach(u => {
if (u.kode && u.kode !== '-') {
const k = u.kode.toUpperCase();
if (!seen.has(k)) {
seen.add(k);
list.push({ kode: k, divisi: (u.divisi || '-').toUpperCase(), namaUser: (u.namaUser || '-').toUpperCase() });
}
}
});
const q = (this.backupUserKode || '').trim().toUpperCase();
return q ? list.filter(i => i.kode.includes(q)) : list;
},

openAddBackupUserModal() {
if (!this.canManage()) return;
this.isBackupUserEditMode = false;
this.editBackupUserKey = null;
this.backupUserLokasi = this.backupLokasi || 'JUANDA';
this.backupUserKode = '';
this.backupUserDivisi = '';
this.backupUserNama = '';
this.newBackupUserModal = true;
},

editBackupUser(key, item) {
if (!this.canManage()) return;
this.isBackupUserEditMode = true;
this.editBackupUserKey = key;
this.backupUserLokasi = item.lokasi || 'JUANDA';
this.backupUserKode = item.kode || '';
this.backupUserDivisi = item.divisi || '';
this.backupUserNama = item.namaUser || '';
this.newBackupUserModal = true;
},

saveBackupUser() {
if (!this.backupUserKode || !this.backupUserNama) {
alert('KODE DAN NAMA USER WAJIB DIISI!');
return;
}
const payload = {
lokasi: (this.backupUserLokasi || 'JUANDA').toUpperCase(),
kode: (this.backupUserKode || '').toUpperCase(),
divisi: (this.backupUserDivisi || '-').toUpperCase(),
namaUser: (this.backupUserNama || '').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('backupUsers');
let promise;
if (this.isBackupUserEditMode && this.editBackupUserKey) {
promise = dbRef.child(this.editBackupUserKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.backupLokasi = payload.lokasi;
this.isBackupUserEditMode = false;
this.editBackupUserKey = null;
this.newBackupUserModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteBackupUser(key) {
if (!this.canManage()) return;
const jml = this.countBackupDetail(key);
if (!confirm(`HAPUS USER BACKUP INI?\n\n${jml} RIWAYAT DATA BACKUP MILIK USER INI AKAN IKUT TERHAPUS.`)) return;

const updates = {};
for (let k in this.backupDetail) {
if (this.backupDetail[k].userKey === key) updates['backupDetail/' + k] = null;
}
updates['backupUsers/' + key] = null;
firebase.database().ref().update(updates).catch(err => alert('ERROR: ' + err.message));
},

openBackupDetail(item) {
this.selectedBackupUser = item;
this.selectedBackupUserKey = item.firebaseKey;
this.backupView = 'detail';
this.refreshIcons();
},

openAddBackupDetailModal() {
if (!this.canManage()) return;
this.isBackupDetailEditMode = false;
this.editBackupDetailKey = null;
this.backupDetailTanggal = new Date().toISOString().split('T')[0];
this.backupDetailKapasitas = '';
this.newBackupDetailModal = true;
},

editBackupDetail(key, item) {
if (!this.canManage()) return;
this.isBackupDetailEditMode = true;
this.editBackupDetailKey = key;
this.backupDetailTanggal = item.tanggal || new Date().toISOString().split('T')[0];
this.backupDetailKapasitas = item.kapasitas || '';
this.newBackupDetailModal = true;
},

saveBackupDetail() {
if (!this.backupDetailTanggal || !this.backupDetailKapasitas) {
alert('TANGGAL DAN KAPASITAS DATA WAJIB DIISI!');
return;
}
const u = this.selectedBackupUser || {};
const payload = {
userKey: this.selectedBackupUserKey,
lokasi: (u.lokasi || this.backupLokasi || 'JUANDA').toUpperCase(),
tanggal: this.backupDetailTanggal || '',
kode: (u.kode || '-').toUpperCase(),
namaUser: (u.namaUser || '-').toUpperCase(),
divisi: (u.divisi || '-').toUpperCase(),
kapasitas: (this.backupDetailKapasitas || '-').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('backupDetail');
let promise;
if (this.isBackupDetailEditMode && this.editBackupDetailKey) {
promise = dbRef.child(this.editBackupDetailKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isBackupDetailEditMode = false;
this.editBackupDetailKey = null;
this.newBackupDetailModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteBackupDetail(key) {
if (!this.canManage()) return;
if (confirm('HAPUS RIWAYAT BACKUP INI?')) {
firebase.database().ref('backupDetail/' + key).remove().catch(err => alert('ERROR: ' + err.message));
}
},

exportBackupTable(type) {
const data = this.sortedBackupDetail;
if (data.length === 0) { alert('TIDAK ADA DATA BACKUP UNTUK DIEXPORT!'); return; }
const u = this.selectedBackupUser || {};
const title = 'LAPORAN BACKUP DATA - ' + (u.namaUser || '-') + ' (' + (u.lokasi || '-') + ')';
const showAkun = false; // DATA BERSAMA: kolom akun tidak ditampilkan di export

const buildRows = (tdOpen) => {
let s = '';
data.forEach((item, idx) => {
s += '<tr>';
s += `<${tdOpen}>${idx + 1}</td>`;
s += `<${tdOpen}>${this.formatDateDisplay(item.tanggal)}</td>`;
s += `<${tdOpen}>${(item.kode || '-').toUpperCase()}</td>`;
s += `<${tdOpen}>${(item.namaUser || '-').toUpperCase()}</td>`;
s += `<${tdOpen}>${(item.kapasitas || '-').toUpperCase()}</td>`;
if (showAkun) s += `<${tdOpen}>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

let head = '<tr><th>NO</th><th>TGL</th><th>KODE</th><th>NAMA USER</th><th>KAPASITAS DATA</th>' + (showAkun ? '<th>AKUN</th>' : '') + '</tr>';

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;} th{background:#f0f0f0;font-weight:bold;}</style></head><body>';
html += `<h3>${title}</h3><table border="1"><thead>${head}</thead><tbody>${buildRows('td')}</tbody></table></body></html>`;
const a = document.createElement('a');
a.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
a.download = `laporan_backup_${Date.now()}.xls`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);
} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'TGL', 'KODE', 'NAMA USER', 'KAPASITAS DATA'];
if (showAkun) header.push('AKUN');
csv.push(header.map(h => `"${h}"`).join(','));
data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + this.formatDateDisplay(item.tanggal) + '"',
'"' + (item.kode || '-').toUpperCase() + '"',
'"' + (item.namaUser || '-').toUpperCase() + '"',
'"' + (item.kapasitas || '-').toUpperCase() + '"'
];
if (showAkun) row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
csv.push(row.join(','));
});
const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = `laporan_backup_${Date.now()}.csv`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);
} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=900');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN BACKUP DATA</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:11px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:6px;text-align:center;} th{background:#eee;font-weight:bold;}</style>');
win.document.write('</head><body>');
win.document.write(`<h2>${title}</h2><table border="1"><thead>${head}</thead><tbody>${buildRows('td')}</tbody></table>`);
win.document.write('</body></html>');
win.document.close(); win.focus();
setTimeout(() => { win.print(); win.close(); }, 500);
}
},

// Pembelian Inventaris Actions
get sortedPembelianData() {
// DATA BERSAMA: tidak difilter per akun
let list = [];
for(let key in this.pembelianData) {
const item = this.pembelianData[key];
if (!this.matchGlobal(item, ['tanggal', 'kode', 'namaBarang', 'merk', 'spekTambahan', 'divisi', 'user', 'keterangan', 'noDymo', 'createdBy', 'namaInventaris', 'pengguna', 'noDymo'])) continue;
if (this.filterPembelianDivisi && this.filterPembelianDivisi !== 'ALL') {
if ((item.divisi || '').toUpperCase() !== this.filterPembelianDivisi.toUpperCase()) {
continue;
}
}
const q = (this.pembelianSearchQuery || '').trim().toUpperCase();
if (q) {
const hay = [
item.kode, item.namaBarang, item.merk, item.spekTambahan,
item.divisi, item.user, item.keterangan, item.noDymo
].map(v => (v || '').toString().toUpperCase()).join(' ');
if (!hay.includes(q)) continue;
}
list.push({ firebaseKey: key, ...item });
}
// Urutkan tanggal terlama di nomor 1 ke terbaru (menaik / ascending)
list.sort((a, b) => {
const tglA = a.tanggal || '';
const tglB = b.tanggal || '';
if (tglA !== tglB) return tglA.localeCompare(tglB);
return (a.createdAt || 0) - (b.createdAt || 0);
});
return list;
},

// Saran NAMA INVENTARIS: mengambil dari data pembelian lama
getPembelianNamaInventarisList() {
const s = new Set();
Object.values(this.pembelianData).forEach(item => {
if (item.namaInventaris && item.namaInventaris !== '-') s.add(item.namaInventaris.toUpperCase());
});
const presets = ['MODEM', 'PRINTER', 'HARDDISK', 'LAIN-LAIN', 'UPS', 'DVR', 'CCTV', 'STAVOLT', 'KOMPUTER', 'ABSENSI'];
presets.forEach(p => s.add(p));
const q = (this.pembelianNamaInventaris || '').trim().toUpperCase();
return Array.from(s).filter(v => v.includes(q)).sort();
},

// Saran DEVISI: mengambil dari data pembelian lama + data user
getPembelianDivisiList() {
const s = new Set();
Object.values(this.pembelianData).forEach(item => {
if (item.divisi && item.divisi !== '-') s.add(item.divisi.toUpperCase());
});
Object.values(this.users).forEach(u => {
if (u.divisi && u.divisi !== '-') s.add(u.divisi.toUpperCase());
});
const presets = ['DOMESTIK', 'INTERNASIONAL', 'DARAT', 'UMUM', 'ADMIN', 'OG', 'BM', 'INTER'];
presets.forEach(p => s.add(p));
const q = (this.pembelianDivisi || '').trim().toUpperCase();
return Array.from(s).filter(v => v.includes(q)).sort();
},

getPembelianUserList() {
const usrs = new Set();
Object.values(this.pembelianData).forEach(item => {
if (item.pengguna && item.pengguna !== '-') usrs.add(item.pengguna.toUpperCase());
});
Object.values(this.users).forEach(u => {
if (u.namaUser && u.namaUser !== '-') usrs.add(u.namaUser.toUpperCase());
});
const q = (this.pembelianPengguna || '').toUpperCase();
return Array.from(usrs).filter(n => n.includes(q)).sort();
},

openAddPembelianModal() {
if (!this.canManage()) return;
this.isPembelianEditMode = false;
this.editPembelianKey = null;
this.pembelianTanggal = new Date().toISOString().split('T')[0];
this.pembelianNamaInventaris = '';
this.pembelianNamaBarang = '';
this.pembelianMerk = '';
this.pembelianSpek = '';
this.pembelianDivisi = '';
this.pembelianPengguna = '';
this.pembelianKeterangan = '';
this.pembelianNoDymo = '';
this.newPembelianModal = true;
},

editPembelian(key, item) {
if (!this.canManage()) return;
this.isPembelianEditMode = true;
this.editPembelianKey = key;
this.pembelianTanggal = item.tanggal || new Date().toISOString().split('T')[0];
this.pembelianNamaInventaris = item.namaInventaris || item.kode || '';
this.pembelianNamaBarang = item.namaBarang || '';
this.pembelianMerk = item.merk || '';
this.pembelianSpek = item.spekTambahan || '';
this.pembelianDivisi = item.divisi || '';
this.pembelianPengguna = item.pengguna || item.user || '';
this.pembelianKeterangan = item.keterangan || '';
this.pembelianNoDymo = item.noDymo || '';
this.newPembelianModal = true;
},

savePembelian() {
if (!this.pembelianNamaInventaris || !this.pembelianNamaBarang || !this.pembelianDivisi) {
alert('NAMA INVENTARIS, NAMA BARANG, DAN DEVISI WAJIB DIISI!');
return;
}
const payload = {
tanggal: this.pembelianTanggal || '',
namaInventaris: (this.pembelianNamaInventaris || '').toUpperCase(),
namaBarang: (this.pembelianNamaBarang || '').toUpperCase(),
merk: (this.pembelianMerk || '-').toUpperCase(),
spekTambahan: (this.pembelianSpek || '-').toUpperCase(),
divisi: (this.pembelianDivisi || '').toUpperCase(),
pengguna: (this.pembelianPengguna || '-').toUpperCase(),
keterangan: (this.pembelianKeterangan || '-').toUpperCase(),
noDymo: (this.pembelianNoDymo || '-').toUpperCase(),
kode: null, // Bersihkan field lama
user: null, // Bersihkan field lama
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('pembelianData');
let promise;
if (this.isPembelianEditMode && this.editPembelianKey) {
promise = dbRef.child(this.editPembelianKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isPembelianEditMode = false;
this.editPembelianKey = null;
this.newPembelianModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deletePembelian(key) {
if (confirm('HAPUS DATA PEMBELIAN INVENTARIS INI?')) {
firebase.database().ref('pembelianData/' + key).remove();
}
},

handleCsvUpload(event) {
const file = event.target.files[0];
if (!file) return;

Papa.parse(file, {
header: false,
skipEmptyLines: 'greedy', // Abaikan baris kosong yang mungkin ditambahkan Excel
complete: (results) => {
const rows = results.data;
// Lewati baris pertama jika itu adalah header teks (misal mengandung kata "TGL")
let dataRows = rows;
if (rows.length > 0 && rows[0].join(' ').toUpperCase().includes('TGL')) {
dataRows = rows.slice(1);
}

const dbRef = firebase.database().ref('pembelianData');
const updates = {};
let count = 0;

dataRows.forEach(row => {
// Cek jika pengguna meng-copy beserta kolom "NO"
// Jika jumlah kolom >= 10 dan kolom pertama adalah angka berurutan (atau bisa di-parse jadi angka), berarti ada kolom NO
let offset = 0;
if (row.length >= 10 && !isNaN(parseInt(row[0]))) {
offset = 1; // Geser indeks ke kanan 1 langkah
}

// Mapping kolom dinamis:
const tglVal = row[0 + offset];
const invVal = row[1 + offset];
const brgVal = row[2 + offset];

// Pastikan baris memiliki data minimal (nama inventaris atau nama barang)
if (invVal || brgVal) {
const newId = dbRef.push().key;
updates[newId] = {
tanggal: this.formatDateForDb(tglVal),
namaInventaris: (invVal || '').trim().toUpperCase(),
namaBarang: (brgVal || '').trim().toUpperCase(),
merk: (row[3 + offset] || '-').trim().toUpperCase(),
spekTambahan: (row[4 + offset] || '-').trim().toUpperCase(),
divisi: (row[5 + offset] || '').trim().toUpperCase(),
pengguna: (row[6 + offset] || '-').trim().toUpperCase(),
keterangan: (row[7 + offset] || '-').trim().toUpperCase(),
noDymo: (row[8 + offset] || '-').trim().toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
createdAt: Date.now() + count, // Tambah count agar urutan insert tetap terjaga
updatedAt: Date.now()
};
count++;
}
});

if (count > 0) {
dbRef.update(updates)
.then(() => {
alert(`BERHASIL MENGIMPORT ${count} DATA PEMBELIAN!`);
this.importModal = false;
event.target.value = ''; // Reset input
})
.catch(err => alert('ERROR IMPORT: ' + err.message));
} else {
alert('TIDAK ADA DATA VALID UNTUK DIIMPORT. PASTIKAN FORMAT SESUAI.');
}
}
});
},

// Helper pintar untuk merapikan tanggal bahasa Indonesia ke YYYY-MM-DD
formatDateForDb(rawDate) {
if (!rawDate) return new Date().toISOString().split('T')[0];
let s = rawDate.toString().trim();
if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

// Peta bulan Indonesia
const indoMonths = {
'JANUARI': '01', 'JAN': '01',
'FEBRUARI': '02', 'FEB': '02',
'MARET': '03', 'MAR': '03',
'APRIL': '04', 'APR': '04',
'MEI': '05',
'JUNI': '06', 'JUN': '06',
'JULI': '07', 'JUL': '07',
'AGUSTUS': '08', 'AGT': '08', 'AUG': '08',
'SEPTEMBER': '09', 'SEP': '09',
'OKTOBER': '10', 'OKT': '10', 'OCT': '10',
'NOVEMBER': '11', 'NOV': '11',
'DESEMBER': '12', 'DES': '12', 'DEC': '12'
};

// Coba pecah format "DD Bulan YYYY" (contoh: 06 Februari 2023)
const parts = s.split(/[\s\-/\\]+/);
if (parts.length >= 3) {
let d = parts[0].padStart(2, '0');
let m = parts[1].toUpperCase();
let y = parts[2];

if (indoMonths[m]) {
m = indoMonths[m];
} else if (!isNaN(m)) {
m = m.padStart(2, '0');
}
if (y.length === 2) y = "20" + y; // Jika tahun disingkat (23 -> 2023)

return `${y}-${m}-${d}`;
}

const dObj = new Date(s);
if (!isNaN(dObj.getTime())) {
return dObj.toISOString().split('T')[0];
}
return s;
},

exportPembelianTable(type) {
const data = this.sortedPembelianData;
if (data.length === 0) {
alert('TIDAK ADA DATA PEMBELIAN UNTUK DIEXPORT!');
return;
}
const title = 'LAPORAN PEMBELIAN INVENTARIS';
const showAkun = false; // DATA BERSAMA: kolom akun tidak ditampilkan di export

// Header & baris — sama persis dengan tabel di layar
const thHead = '<th>NO</th><th>TGL PEMBELIAN</th><th>NAMA INVENTARIS</th><th>NAMA BARANG</th><th>MERK</th><th>SPEK TAMBAHAN</th><th>DEVISI</th><th>PENGGUNA</th><th>KETERANGAN</th><th>DYMO</th>'
+ (showAkun ? '<th>AKUN</th>' : '');

const buildRows = () => {
let s = '';
data.forEach((item, idx) => {
s += '<tr>';
s += `<td>${idx + 1}</td>`;
s += `<td>${this.formatDateDisplay(item.tanggal)}</td>`;
s += `<td>${(item.namaInventaris || item.kode || '-').toUpperCase()}</td>`;
s += `<td>${(item.namaBarang || '-').toUpperCase()}</td>`;
s += `<td>${(item.merk || '-').toUpperCase()}</td>`;
s += `<td>${(item.spekTambahan || '-').toUpperCase()}</td>`;
s += `<td>${(item.divisi || '-').toUpperCase()}</td>`;
s += `<td>${(item.pengguna || item.user || '-').toUpperCase()}</td>`;
s += `<td>${(item.keterangan || '-').toUpperCase()}</td>`;
s += `<td>${(item.noDymo || '-').toUpperCase()}</td>`;
if (showAkun) s += `<td>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;vertical-align:middle;} th{background:#f0f0f0;font-weight:bold;font-size:13px;}</style></head><body>';
html += `<h3>${title}</h3><table border="1"><thead><tr>${thHead}</tr></thead><tbody>${buildRows()}</tbody></table></body></html>`;
const a = document.createElement('a');
a.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
a.download = `laporan_pembelian_inventaris_${Date.now()}.xls`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'TGL PEMBELIAN', 'NAMA INVENTARIS', 'NAMA BARANG', 'MERK', 'SPEK TAMBAHAN', 'DEVISI', 'PENGGUNA', 'KETERANGAN', 'DYMO'];
if (showAkun) header.push('AKUN');
csv.push(header.map(h => `"${h}"`).join(','));

data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + this.formatDateDisplay(item.tanggal) + '"',
'"' + (item.namaInventaris || item.kode || '-').toUpperCase() + '"',
'"' + (item.namaBarang || '-').toUpperCase() + '"',
'"' + (item.merk || '-').toUpperCase() + '"',
'"' + (item.spekTambahan || '-').toUpperCase() + '"',
'"' + (item.divisi || '-').toUpperCase() + '"',
'"' + (item.pengguna || item.user || '-').toUpperCase() + '"',
'"' + (item.keterangan || '-').toUpperCase() + '"',
'"' + (item.noDymo || '-').toUpperCase() + '"'
];
if (showAkun) row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
csv.push(row.join(','));
});
const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = `laporan_pembelian_inventaris_${Date.now()}.csv`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=1200');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN PEMBELIAN INVENTARIS</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:4px;text-align:center;vertical-align:middle;font-size:10px;} th{background:#eee;font-weight:bold;font-size:11px;}</style>');
win.document.write('</head><body>');
win.document.write(`<h2>${title}</h2><table border="1"><thead><tr>${thHead}</tr></thead><tbody>${buildRows()}</tbody></table>`);
win.document.write('</body></html>');
win.document.close(); win.focus();
setTimeout(() => { win.print(); win.close(); }, 500);
}
},

// Armada Actions
openAddArmadaModal() {
this.isArmadaEditMode = false;
this.editArmadaKey = null;
this.armadaDivisi = '';
this.armadaNopol = '';
this.newArmadaModal = true;
},

editArmada(key, item) {
this.isArmadaEditMode = true;
this.editArmadaKey = key;
this.armadaDivisi = item.divisi || '';
this.armadaNopol = item.nopol || '';
this.newArmadaModal = true;
},

saveArmada() {
if (!this.armadaNopol) {
alert('NOMOR POLISI (NOPOL) WAJIB DIISI!');
return;
}
const payload = {
divisi: (this.armadaDivisi || '-').toUpperCase(),
nopol: (this.armadaNopol || '').toUpperCase(),
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('armadaData');
let promise;
if (this.isArmadaEditMode && this.editArmadaKey) {
promise = dbRef.child(this.editArmadaKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isArmadaEditMode = false;
this.editArmadaKey = null;
this.armadaDivisi = '';
this.armadaNopol = '';
this.newArmadaModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteArmada(key) {
if (confirm('HAPUS DATA ARMADA INI DARI FIREBASE?')) {
firebase.database().ref('armadaData/' + key).remove();
}
},

// Apar Actions
openAddAparModal() {
this.isAparEditMode = false;
this.editAparKey = null;
this.aparNoSeri = '';
this.aparNoDymo = '';
this.aparTipe = '';
this.aparBerat = '';
this.aparPosisi = '';
this.aparLokasi = '';
this.aparExpired = new Date().toISOString().split('T')[0];
this.aparStatus = 'AKTIF';
this.newAparModal = true;
},

editApar(key, item) {
this.isAparEditMode = true;
this.editAparKey = key;
this.aparNoSeri = item.noSeri || '';
this.aparNoDymo = item.noDymo || '';
this.aparTipe = item.tipe || '';
this.aparBerat = item.berat || '';
this.aparPosisi = item.posisi || '';
this.aparLokasi = item.lokasi || '';
this.aparExpired = item.expired || new Date().toISOString().split('T')[0];
this.aparStatus = item.status || 'AKTIF';
this.newAparModal = true;
},

saveApar() {
if (!this.aparNoSeri) {
alert('NOMOR SERI APAR WAJIB DIISI!');
return;
}
const payload = {
noSeri: (this.aparNoSeri || '').toUpperCase(),
noDymo: (this.aparNoDymo || '-').toUpperCase(),
tipe: (this.aparTipe || '-').toUpperCase(),
berat: (this.aparBerat || '-').toUpperCase(),
posisi: (this.aparPosisi || '-').toUpperCase(),
lokasi: (this.aparLokasi || '-').toUpperCase(),
expired: this.aparExpired || '',
status: (this.aparStatus || 'AKTIF').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('aparData');
let promise;
if (this.isAparEditMode && this.editAparKey) {
promise = dbRef.child(this.editAparKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isAparEditMode = false;
this.editAparKey = null;
this.newAparModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteApar(key) {
if (confirm('HAPUS DATA APAR INI DARI FIREBASE?')) {
firebase.database().ref('aparData/' + key).remove();
}
},

// GPS Actions
openAddGpsModal() {
this.isGpsEditMode = false;
this.editGpsKey = null;
this.gpsTanggal = new Date().toISOString().split('T')[0];
this.gpsNopol = '';
this.gpsDivisi = '';
this.gpsKeterangan = '';
this.gpsWaktu = '';
this.gpsTindakan = '';
this.newGpsModal = true;
},

editGps(key, item) {
this.isGpsEditMode = true;
this.editGpsKey = key;
this.gpsTanggal = item.tanggal || new Date().toISOString().split('T')[0];
this.gpsNopol = item.nopol || '';
this.gpsDivisi = item.divisi || '';
this.gpsKeterangan = item.keterangan || '';
this.gpsWaktu = item.waktu || '';
this.gpsTindakan = item.tindakan || '';
this.newGpsModal = true;
},

saveGps() {
if (!this.gpsNopol || !this.gpsKeterangan) {
alert('NOPOL DAN KETERANGAN WAJIB DIISI!');
return;
}
const payload = {
tanggal: this.gpsTanggal || '',
nopol: (this.gpsNopol || '').toUpperCase(),
divisi: (this.gpsDivisi || '-').toUpperCase(),
keterangan: (this.gpsKeterangan || '-').toUpperCase(),
waktu: (this.gpsWaktu || '').toUpperCase(),
tindakan: (this.gpsTindakan || '-').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('gpsData');
let promise;
if (this.isGpsEditMode && this.editGpsKey) {
promise = dbRef.child(this.editGpsKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isGpsEditMode = false;
this.editGpsKey = null;
this.newGpsModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteGps(key) {
if (confirm('HAPUS DATA LAPORAN GPS INI?')) {
firebase.database().ref('gpsData/' + key).remove();
}
},

exportGpsTable(type) {
const data = this.sortedGpsData;
if (data.length === 0) { alert('TIDAK ADA DATA GPS UNTUK DIEXPORT!'); return; }
const showAkun = (this.currentUserRole === 'ADMIN' || this.currentUserRole === 'MANAJEMEN');
const periode = (this.filterGpsDateStart || this.filterGpsDateEnd)
? ' (' + this.formatDateDisplay(this.filterGpsDateStart) + ' S/D ' + this.formatDateDisplay(this.filterGpsDateEnd) + ')' : '';
const title = 'LAPORAN GPS' + periode;

const head = '<tr><th>NO</th><th>TANGGAL</th><th>NOPOL</th><th>DIVISI</th><th>KETERANGAN</th><th>WAKTU</th><th>TINDAKAN</th>'
+ (showAkun ? '<th>AKUN</th>' : '') + '</tr>';

const rows = () => {
let s = '';
data.forEach((item, idx) => {
s += '<tr>';
s += `<td>${idx + 1}</td>`;
s += `<td>${this.formatDateDisplay(item.tanggal)}</td>`;
s += `<td>${(item.nopol || '-').toUpperCase()}</td>`;
s += `<td>${(item.divisi || '-').toUpperCase()}</td>`;
s += `<td>${(item.keterangan || '-').toUpperCase()}</td>`;
s += `<td>${(item.waktu || '-').toUpperCase()}</td>`;
s += `<td>${(item.tindakan || '-').toUpperCase()}</td>`;
if (showAkun) s += `<td>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;vertical-align:middle;} th{background:#f0f0f0;font-weight:bold;font-size:13px;}</style></head><body>';
html += `<h3>${title}</h3><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
const a = document.createElement('a');
a.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
a.download = `laporan_gps_${Date.now()}.xls`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'TANGGAL', 'NOPOL', 'DIVISI', 'KETERANGAN', 'WAKTU', 'TINDAKAN'];
if (showAkun) header.push('AKUN');
csv.push(header.map(h => `"${h}"`).join(','));
data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + this.formatDateDisplay(item.tanggal) + '"',
'"' + (item.nopol || '-').toUpperCase() + '"',
'"' + (item.divisi || '-').toUpperCase() + '"',
'"' + (item.keterangan || '-').toUpperCase() + '"',
'"' + (item.waktu || '-').toUpperCase() + '"',
'"' + (item.tindakan || '-').toUpperCase() + '"'
];
if (showAkun) row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
csv.push(row.join(','));
});
const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = `laporan_gps_${Date.now()}.csv`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=1000');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN GPS</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:5px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:11px;} td{font-size:10px;}</style>');
win.document.write('</head><body>');
win.document.write(`<h2>${title}</h2><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table>`);
win.document.write('</body></html>');
win.document.close(); win.focus();
setTimeout(() => { win.print(); win.close(); }, 500);
}
},

// Orbit Actions
openAddOrbitModal() {
this.isOrbitEditMode = false;
this.editOrbitKey = null;
this.orbitTanggal = new Date().toISOString().split('T')[0];
this.orbitBulan = this.orbitTanggal.substring(0, 7);
this.orbitBeliGb = '';
this.orbitSisaGb = 0;
this.orbitHarga = '';
this.newOrbitModal = true;
},

editOrbit(key, item) {
this.isOrbitEditMode = true;
this.editOrbitKey = key;
this.orbitTanggal = item.tanggal || new Date().toISOString().split('T')[0];
this.orbitBulan = item.bulan || this.orbitTanggal.substring(0, 7);
this.orbitBeliGb = Number(item.beliGb) || 0;
this.orbitSisaGb = Number(item.sisaGb) || 0;
this.orbitHarga = Number(item.harga) || 0;
this.newOrbitModal = true;
},

saveOrbit() {
if (!this.orbitTanggal) {
alert('TANGGAL WAJIB DIISI!');
return;
}
const derivedBulan = this.orbitTanggal.substring(0, 7);
const payload = {
type: this.orbitType || 'ORBIT DOMESTIK',
bulan: derivedBulan,
tanggal: this.orbitTanggal || '',
beliGb: (this.orbitBeliGb !== '' && this.orbitBeliGb !== null && !isNaN(this.orbitBeliGb)) ? Number(this.orbitBeliGb) : '',
sisaGb: Number(this.orbitSisaGb) || 0,
harga: (this.orbitHarga !== '' && this.orbitHarga !== null && !isNaN(this.orbitHarga)) ? Number(this.orbitHarga) : '',
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('orbitData');
let promise;
if (this.isOrbitEditMode && this.editOrbitKey) {
promise = dbRef.child(this.editOrbitKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isOrbitEditMode = false;
this.editOrbitKey = null;
this.newOrbitModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteOrbit(key) {
if (confirm('HAPUS DATA PEMAKAIAN ORBIT INI?')) {
firebase.database().ref('orbitData/' + key).remove();
}
},

// Maintance Komputer Actions
openAddMaintanceModal() {
this.isMaintanceEditMode = false;
this.editMaintanceKey = null;
this.maintanceKode = '';
this.maintanceJenis = 'KOMPUTER';
this.maintanceKeterangan = '';
this.maintanceDivisi = '';
this.maintancePengguna = '';
this.newMaintanceModal = true;
},

editMaintance(key, item) {
this.isMaintanceEditMode = true;
this.editMaintanceKey = key;
this.maintanceKode = item.kode || '';
this.maintanceJenis = item.jenis || 'KOMPUTER';
this.maintanceKeterangan = item.keterangan || '';
this.maintanceDivisi = item.divisi || '';
this.maintancePengguna = item.pengguna || '';
this.newMaintanceModal = true;
},

saveMaintance() {
if (!this.maintanceKode) {
alert('KODE WAJIB DIISI!');
return;
}
const payload = {
kode: (this.maintanceKode || '').toUpperCase(),
jenis: (this.maintanceJenis || 'KOMPUTER').toUpperCase(),
keterangan: (this.maintanceKeterangan || '-').toUpperCase(),
divisi: (this.maintanceDivisi || '-').toUpperCase(),
pengguna: (this.maintancePengguna || '-').toUpperCase(),
lokasiMaintance: (this.filterMaintanceLokasi || 'MEIKO').toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('maintanceData');
let promise;
if (this.isMaintanceEditMode && this.editMaintanceKey) {
promise = dbRef.child(this.editMaintanceKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isMaintanceEditMode = false;
this.editMaintanceKey = null;
this.newMaintanceModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteMaintance(key) {
if (confirm('HAPUS DATA MAINTANCE KOMPUTER INI?')) {
firebase.database().ref('maintanceData/' + key).remove();
}
},

updateMaintanceMonthText(key, monthKey, val) {
if (this.currentUserRole === 'MANAJEMEN') return;
const dbRef = firebase.database().ref('maintanceData/' + key + '/months');
dbRef.update({ [monthKey]: (val || '').trim().toUpperCase() }).catch(err => alert('ERROR: ' + err.message));
},

renderDashboardChart() {
const ctx = document.getElementById('dashboardChart');
if(!ctx) return;
if(window.dashboardChartInstance) {
window.dashboardChartInstance.destroy();
}

const uCount = Object.keys(this.users).length;
const iCount = Object.keys(this.inventaris).length;
const pCount = Object.keys(this.laporanPenanganans).length;

window.dashboardChartInstance = new Chart(ctx, {
type: 'doughnut',
data: {
labels: ['USER', 'INVENTARIS', 'LAPORAN PENANGANAN'],
datasets: [{
data: [uCount, iCount, pCount],
backgroundColor: ['#18181b', '#52525b', '#a1a1aa'],
borderWidth: 0
}]
},
options: {
responsive: true,
maintainAspectRatio: false,
plugins: {
legend: {
position: 'bottom',
labels: {
font: { family: 'Inter', size: 11, weight: 'bold' },
boxWidth: 12
}
}
}
}
});
},

initCharts() {
/* Grafik rekapitulasi dihapus bersama sub-menu REKAPITULASI */
},

openAddAirModal() {
this.isAirEditMode = false;
this.editAirKey = null;
this.airBulan = '';
this.airLokasi = '';

// Auto calculate recommended Meter Awal based on previous entries
const entries = Object.values(this.airData);
if(entries.length > 0) {
const sorted = entries.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
this.airMeterAwal = Number(sorted[0].meterAkhir) || 0;
} else {
this.airMeterAwal = 0;
}
this.airMeterAkhir = this.airMeterAwal;
this.airKeterangan = '';
this.newAirModal = true;
},

editAir(key, item) {
this.isAirEditMode = true;
this.editAirKey = key;
this.airBulan = item.bulan || '';
this.airLokasi = item.lokasi || '';
this.airMeterAwal = Number(item.meterAwal) || 0;
this.airMeterAkhir = Number(item.meterAkhir) || 0;
this.airKeterangan = item.keterangan || '';
this.newAirModal = true;
},

saveAir() {
if(!this.airBulan || !this.airLokasi) {
alert('BULAN / TAHUN DAN LOKASI WAJIB DIISI!');
return;
}
const pemakaian = Number(this.airMeterAkhir || 0) - Number(this.airMeterAwal || 0);
const aman = Number(this.airBatasAman || 50);
const awas = Number(this.airBatasAwas || 150);
let autoKet = 'LEBIH';
if (pemakaian < aman) autoKet = 'AMAN';
else if (pemakaian > awas) autoKet = 'AWAS';

const payload = {
bulan: (this.airBulan || '').toUpperCase(),
lokasi: (this.airLokasi || '').toUpperCase(),
meterAwal: Number(this.airMeterAwal) || 0,
meterAkhir: Number(this.airMeterAkhir) || 0,
keterangan: autoKet,
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('airData');
let promise;
if(this.isAirEditMode && this.editAirKey) {
promise = dbRef.child(this.editAirKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.newAirModal = false;
this.isAirEditMode = false;
this.editAirKey = null;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteAir(key) {
if(confirm('HAPUS DATA AIR INI?')) {
firebase.database().ref('airData/' + key).remove();
}
},

exportAirTable(type) {
const data = this.sortedAirData;
if (data.length === 0) { alert('TIDAK ADA DATA AIR UNTUK DIEXPORT!'); return; }
const showAkun = (this.currentUserRole === 'ADMIN' || this.currentUserRole === 'MANAJEMEN');
const title = 'LAPORAN PENGGUNAAN AIR';

const head = '<tr><th>NO</th><th>BULAN / TAHUN</th><th>LOKASI</th><th>METER AWAL (M3)</th><th>METER AKHIR (M3)</th><th>PEMAKAIAN (M3)</th><th>KETERANGAN</th>'
+ (showAkun ? '<th>AKUN</th>' : '') + '</tr>';

const rows = () => {
let s = '';
data.forEach((item, idx) => {
const pakai = Number(item.meterAkhir || 0) - Number(item.meterAwal || 0);
s += '<tr>';
s += `<td>${idx + 1}</td>`;
s += `<td>${this.formatBulanDisplay(item.bulan)}</td>`;
s += `<td>${(item.lokasi || '-').toUpperCase()}</td>`;
s += `<td>${item.meterAwal || 0}</td>`;
s += `<td>${item.meterAkhir || 0}</td>`;
s += `<td>${pakai}</td>`;
s += `<td>${(item.keterangan || '-').toUpperCase()}</td>`;
if (showAkun) s += `<td>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;vertical-align:middle;} th{background:#f0f0f0;font-weight:bold;font-size:13px;}</style></head><body>';
html += `<h3>${title}</h3><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
const a = document.createElement('a');
a.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
a.download = `laporan_air_${Date.now()}.xls`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'BULAN / TAHUN', 'LOKASI', 'METER AWAL (M3)', 'METER AKHIR (M3)', 'PEMAKAIAN (M3)', 'KETERANGAN'];
if (showAkun) header.push('AKUN');
csv.push(header.map(h => `"${h}"`).join(','));
data.forEach((item, idx) => {
const pakai = Number(item.meterAkhir || 0) - Number(item.meterAwal || 0);
const row = [
'"' + (idx + 1) + '"',
'"' + this.formatBulanDisplay(item.bulan) + '"',
'"' + (item.lokasi || '-').toUpperCase() + '"',
'"' + (item.meterAwal || 0) + '"',
'"' + (item.meterAkhir || 0) + '"',
'"' + pakai + '"',
'"' + (item.keterangan || '-').toUpperCase() + '"'
];
if (showAkun) row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
csv.push(row.join(','));
});
const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = `laporan_air_${Date.now()}.csv`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=1000');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN PENGGUNAAN AIR</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:5px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:11px;} td{font-size:10px;}</style>');
win.document.write('</head><body>');
win.document.write(`<h2>${title}</h2><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table>`);
win.document.write('</body></html>');
win.document.close(); win.focus();
setTimeout(() => { win.print(); win.close(); }, 500);
}
},



// UPS Actions
openAddUpsModal() {
this.isUpsEditMode = false;
this.editUpsKey = null;
this.upsKodeInventaris = '';
this.upsTahun = new Date().getFullYear().toString();
this.upsLokasi = '';
this.upsPengguna = '';
this.upsDivisi = '';
this.upsLokasiTerakhir = '';
this.upsPergantianBaterai = new Date().toISOString().split('T')[0];
this.newUpsModal = true;
},

editUps(key, item) {
this.isUpsEditMode = true;
this.editUpsKey = key;
this.upsKodeInventaris = item.kodeInventaris || '';
this.upsTahun = item.tahun || new Date().getFullYear().toString();
this.upsLokasi = item.lokasi || '';
this.upsPengguna = item.pengguna || '';
this.upsDivisi = item.divisi || '';
this.upsLokasiTerakhir = item.lokasiTerakhir || '';
this.upsPergantianBaterai = item.pergantianBaterai || new Date().toISOString().split('T')[0];
this.newUpsModal = true;
},

saveUps() {
if (!this.upsKodeInventaris) {
alert('KODE INVENTARIS WAJIB DIISI!');
return;
}
const dbRef = firebase.database().ref('upsData');
let promise;
if (this.isUpsEditMode && this.editUpsKey) {
const existingItem = this.upsData[this.editUpsKey] || {};
let list = Array.isArray(existingItem.pergantianBateraiList) ? [...existingItem.pergantianBateraiList] : (existingItem.pergantianBaterai ? [existingItem.pergantianBaterai] : []);
if (this.upsPergantianBaterai && !list.includes(this.upsPergantianBaterai)) {
list.push(this.upsPergantianBaterai);
}
const payload = {
kodeInventaris: (this.upsKodeInventaris || '').toUpperCase(),
tahun: (this.upsTahun || '').toUpperCase(),
lokasi: (this.upsLokasi || '-').toUpperCase(),
pengguna: (this.upsPengguna || '-').toUpperCase(),
divisi: (this.upsDivisi || '-').toUpperCase(),
lokasiTerakhir: (this.upsLokasiTerakhir || '-').toUpperCase(),
pergantianBaterai: this.upsPergantianBaterai || '',
pergantianBateraiList: list,
updatedAt: Date.now()
};
promise = dbRef.child(this.editUpsKey).update(payload);
} else {
const list = this.upsPergantianBaterai ? [this.upsPergantianBaterai] : [];
const payload = {
kodeInventaris: (this.upsKodeInventaris || '').toUpperCase(),
tahun: (this.upsTahun || '').toUpperCase(),
lokasi: (this.upsLokasi || '-').toUpperCase(),
pengguna: (this.upsPengguna || '-').toUpperCase(),
divisi: (this.upsDivisi || '-').toUpperCase(),
lokasiTerakhir: (this.upsLokasiTerakhir || '-').toUpperCase(),
pergantianBaterai: this.upsPergantianBaterai || '',
pergantianBateraiList: list,
createdBy: this.currentUser || 'ADMIN',
createdAt: Date.now(),
updatedAt: Date.now()
};
promise = dbRef.push(payload);
}
promise.then(() => {
this.isUpsEditMode = false;
this.editUpsKey = null;
this.newUpsModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteUps(key) {
if (confirm('HAPUS DATA LAPORAN UPS INI?')) {
firebase.database().ref('upsData/' + key).remove();
}
},

getUpsMonthValue(item, m) {
const yr = this.filterUpsTahun.toString();

// Prioritas 1: format baru per-tahun (months_2026, months_2025, dst.)
if (item['months_' + yr]) {
const val = item['months_' + yr][m];
if (val !== undefined && val !== null) return String(val).trim();
}

// Prioritas 2: fallback ke field `months` lama
// Data lama dianggap milik tahun yang tersimpan di field `tahun`, ATAU
// jika tahun tidak ada, dianggap valid untuk semua tahun (backward compat)
if (item.months) {
const val = item.months[m];
if (val !== undefined && val !== null && String(val).trim() !== '') {
// Jika tahun item cocok dengan filter ATAU item tidak punya field tahun
const itemYr = (item.tahun || '').toString();
if (!itemYr || itemYr === yr) {
return String(val).trim();
}
}
}
return '';
},

// Migrasi data bulan lama (months) ke format baru (months_{tahun})
migrasiUpsMonths() {
const yr = this.filterUpsTahun.toString();
const konfirm = confirm(
`MIGRASI DATA BULAN UPS?\n\nData di kolom JAN-DES yang tersimpan di field "months" (format lama) akan dipindahkan ke "months_${yr}".\n\nLakukan sekarang?`
);
if (!konfirm) return;

const db = firebase.database();
const updates = {};
let count = 0;

for (const key in this.upsData) {
const item = this.upsData[key];
// Hanya migrasi jika ada data months lama DAN belum ada months_{tahun}
if (item.months && !item['months_' + yr]) {
const hasData = Object.values(item.months).some(v => v !== undefined && v !== null && String(v).trim() !== '');
if (hasData) {
updates['upsData/' + key + '/months_' + yr] = item.months;
count++;
}
}
}

if (count === 0) {
alert('TIDAK ADA DATA LAMA UNTUK DIMIGRASI,\natau semua data sudah dimigrasi sebelumnya.');
return;
}

db.ref().update(updates)
.then(() => alert(`MIGRASI SELESAI! ${count} DATA BERHASIL DIPINDAHKAN KE TAHUN ${yr}.`))
.catch(err => alert('ERROR MIGRASI: ' + err.message));
},

updateUpsMonthText(key, monthKey, val) {
if (this.currentUserRole === 'MANAJEMEN') return;
const yr = this.filterUpsTahun.toString();
const cleaned = (val || '').trim().toUpperCase();
const dbRef = firebase.database().ref('upsData/' + key);

// Simpan ke months_{tahun} sebagai format baru
dbRef.child('months_' + yr).update({ [monthKey]: cleaned })
.catch(err => alert('ERROR: ' + err.message));
},

// ===== RIWAYAT PERGANTIAN BATERAI =====
// Ambil daftar riwayat (mendukung format lama berupa satu tanggal)
getBateraiList(item) {
if (!item) return [];
if (Array.isArray(item.pergantianBateraiList)) {
return item.pergantianBateraiList.filter(d => d);
}
return item.pergantianBaterai ? [item.pergantianBaterai] : [];
},

openBateraiManager(item) {
if (!this.canManage()) return;
this.selectedBateraiItem = item;
this.selectedBateraiKey = item.firebaseKey;
this.bateraiList = [...this.getBateraiList(item)];
this.bateraiEditIndex = null;
this.bateraiEditValue = '';
this.bateraiNewValue = new Date().toISOString().split('T')[0];
this.bateraiModal = true;
this.refreshIcons();
},

// Simpan perubahan daftar ke Firebase
persistBateraiList() {
if (!this.selectedBateraiKey) return Promise.resolve();
const list = [...this.bateraiList].filter(d => d).sort((a, b) => a.localeCompare(b));
this.bateraiList = list;
return firebase.database().ref('upsData/' + this.selectedBateraiKey).update({
pergantianBateraiList: list,
pergantianBaterai: list.length > 0 ? list[list.length - 1] : '',
updatedAt: Date.now()
}).then(() => {
this.refreshIcons();
}).catch(err => alert('ERROR: ' + err.message));
},

startEditBaterai(i, dt) {
this.bateraiEditIndex = i;
this.bateraiEditValue = dt || '';
},

saveEditBaterai() {
if (!this.bateraiEditValue) { alert('TANGGAL WAJIB DIISI!'); return; }
if (this.bateraiList.some((d, i) => d === this.bateraiEditValue && i !== this.bateraiEditIndex)) {
alert('TANGGAL INI SUDAH ADA DI RIWAYAT!');
return;
}
this.bateraiList[this.bateraiEditIndex] = this.bateraiEditValue;
this.bateraiEditIndex = null;
this.bateraiEditValue = '';
this.persistBateraiList();
},

deleteBaterai(i) {
const tgl = this.formatDateDisplay(this.bateraiList[i]);
if (!confirm(`HAPUS RIWAYAT PERGANTIAN BATERAI TANGGAL ${tgl}?`)) return;
this.bateraiList.splice(i, 1);
this.bateraiEditIndex = null;
this.persistBateraiList();
},

addBaterai() {
if (!this.bateraiNewValue) { alert('TANGGAL WAJIB DIISI!'); return; }
if (this.bateraiList.includes(this.bateraiNewValue)) {
alert('TANGGAL INI SUDAH ADA DI RIWAYAT!');
return;
}
this.bateraiList.push(this.bateraiNewValue);
this.persistBateraiList();
},

// Sparepart Actions
openAddSparepartModal() {
this.isSparepartEditMode = false;
this.editSparepartKey = null;
this.sparepartInventaris = '';
this.sparepartKode = '';
this.sparepartJenis = 'KOMPUTER';
this.sparepartLokasi = '';
this.sparepartPengguna = '';
this.sparepartDivisi = '';
this.sparepartLokasiTerakhir = '';
this.sparepartWarna = '';
this.sparepartWarnaKet = '';
this.newSparepartModal = true;
this.refreshIcons();
},

editSparepart(key, item) {
this.isSparepartEditMode = true;
this.editSparepartKey = key;
this.sparepartInventaris = item.inventaris || '';
this.sparepartKode = item.kode || '';
this.sparepartJenis = item.jenis || 'KOMPUTER';
this.sparepartLokasi = item.lokasi || '';
this.sparepartPengguna = item.pengguna || '';
this.sparepartDivisi = item.divisi || '';
this.sparepartLokasiTerakhir = item.lokasiTerakhir || '';
this.sparepartWarna = item.warna || '';
this.sparepartWarnaKet = item.warnaKet || '';
this.newSparepartModal = true;
this.refreshIcons();
},

saveSparepart() {
if (!this.sparepartInventaris) {
alert('INVENTARIS (NO DYMO) WAJIB DIISI!');
return;
}
const payload = {
inventaris: (this.sparepartInventaris || '').toUpperCase(),
kode: (this.sparepartKode || '').toUpperCase(),
jenis: (this.sparepartJenis || 'KOMPUTER').toUpperCase(),
lokasi: (this.sparepartLokasi || '-').toUpperCase(),
pengguna: (this.sparepartPengguna || '-').toUpperCase(),
divisi: (this.sparepartDivisi || '-').toUpperCase(),
lokasiTerakhir: (this.sparepartLokasiTerakhir || '-').toUpperCase(),
warna: (this.sparepartWarna || '').trim(),
warnaKet: (this.sparepartWarnaKet || '').trim().toUpperCase(),
createdBy: this.currentUser || 'ADMIN',
updatedAt: Date.now()
};
const dbRef = firebase.database().ref('sparepartData');
let promise;
if (this.isSparepartEditMode && this.editSparepartKey) {
promise = dbRef.child(this.editSparepartKey).update(payload);
} else {
payload.createdAt = Date.now();
promise = dbRef.push(payload);
}
promise.then(() => {
this.isSparepartEditMode = false;
this.editSparepartKey = null;
this.newSparepartModal = false;
}).catch(err => alert('ERROR: ' + err.message));
},

deleteSparepart(key) {
if (confirm('HAPUS DATA SPAREPART KOMPUTER INI?')) {
firebase.database().ref('sparepartData/' + key).remove();
}
},

// ===== RIWAYAT PERGANTIAN/PENAMBAHAN SPAREPART =====
getSparepartHistoryList(item) {
if (!item || !Array.isArray(item.historyList)) return [];
return item.historyList.filter(d => d && d.tanggal);
},

openSparepartHistoryManager(item) {
if (!this.canManage()) return;
this.selectedSparepartItem = item;
this.selectedSparepartKey = item.firebaseKey;
this.sparepartHistoryList = [...this.getSparepartHistoryList(item)];
this.sparepartHistoryEditIndex = null;
this.sparepartHistoryDateValue = '';
this.sparepartHistoryKetValue = '';
this.sparepartHistoryNewDate = new Date().toISOString().split('T')[0];
this.sparepartHistoryNewKet = '';
this.sparepartHistoryModal = true;
this.refreshIcons();
},

persistSparepartHistoryList() {
if (!this.selectedSparepartKey) return Promise.resolve();
const list = [...this.sparepartHistoryList].filter(d => d && d.tanggal)
.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
this.sparepartHistoryList = list;
return firebase.database().ref('sparepartData/' + this.selectedSparepartKey).update({
historyList: list,
updatedAt: Date.now()
}).then(() => {
this.refreshIcons();
}).catch(err => alert('ERROR: ' + err.message));
},

startEditSparepartHistory(i, dt) {
this.sparepartHistoryEditIndex = i;
this.sparepartHistoryDateValue = dt.tanggal || '';
this.sparepartHistoryKetValue = dt.keterangan || '';
},

saveEditSparepartHistory() {
if (!this.sparepartHistoryDateValue || !this.sparepartHistoryKetValue) { alert('TANGGAL DAN KETERANGAN WAJIB DIISI!'); return; }
this.sparepartHistoryList[this.sparepartHistoryEditIndex] = {
tanggal: this.sparepartHistoryDateValue,
keterangan: (this.sparepartHistoryKetValue || '-').toUpperCase()
};
this.sparepartHistoryEditIndex = null;
this.sparepartHistoryDateValue = '';
this.sparepartHistoryKetValue = '';
this.persistSparepartHistoryList();
},

deleteSparepartHistory(i) {
const tgl = this.formatDateDisplay(this.sparepartHistoryList[i].tanggal);
if (!confirm(`HAPUS RIWAYAT SPAREPART TANGGAL ${tgl}?`)) return;
this.sparepartHistoryList.splice(i, 1);
this.sparepartHistoryEditIndex = null;
this.persistSparepartHistoryList();
},

addSparepartHistory() {
if (!this.sparepartHistoryNewDate || !this.sparepartHistoryNewKet) { alert('TANGGAL DAN KETERANGAN WAJIB DIISI!'); return; }
this.sparepartHistoryList.push({
tanggal: this.sparepartHistoryNewDate,
keterangan: (this.sparepartHistoryNewKet || '-').toUpperCase()
});
this.sparepartHistoryNewDate = new Date().toISOString().split('T')[0];
this.sparepartHistoryNewKet = '';
this.persistSparepartHistoryList();
},

handleSparepartCsvUpload(event) {
const file = event.target.files[0];
if (!file) return;

// Peta nama warna ke kode hex (untuk mendeteksi kolom warna dari CSV)
const warnaMap = {
'KUNING': '#FEF08A', 'YELLOW': '#FEF08A',
'MERAH': '#FECACA', 'RED': '#FECACA',
'HIJAU': '#BBF7D0', 'GREEN': '#BBF7D0',
'BIRU': '#BFDBFE', 'BLUE': '#BFDBFE',
'ORANYE': '#FED7AA', 'ORANGE': '#FED7AA',
'UNGU': '#E9D5FF', 'PURPLE': '#E9D5FF',
'ABU-ABU': '#E5E7EB', 'ABU': '#E5E7EB', 'GRAY': '#E5E7EB', 'GREY': '#E5E7EB',
'PINK': '#FECDD3', 'PUTIH': '', 'WHITE': '', 'KOSONG': '', '': '', '-': ''
};

// Deteksi apakah sebuah nilai adalah warna (hex #... atau nama warna)
const detectColor = (val) => {
if (!val) return { hex: '', ket: '' };
const v = val.toString().trim().toUpperCase();
// Jika sudah berupa hex
if (/^#[0-9A-F]{3,8}$/i.test(v)) return { hex: v, ket: '' };
// Jika berisi nama warna yang dikenal
for (let name in warnaMap) {
if (v.includes(name) && name !== '' && name !== '-') {
const hex = warnaMap[name];
// Keterangan = teks setelah nama warna, atau teks itu sendiri
const ket = v.replace(name, '').replace(/^[\s\-:=]+/, '').trim();
return { hex, ket: ket || name };
}
}
return null; // Bukan warna
};

Papa.parse(file, {
header: false,
skipEmptyLines: 'greedy',
complete: (results) => {
const rows = results.data;
// Lewati header jika ada
let dataRows = rows;
if (rows.length > 0 && rows[0].join(' ').toUpperCase().match(/INVENTARIS|KODE|JENIS|LOKASI|PENGGUNA|DIVISI/)) {
dataRows = rows.slice(1);
}

const dbRef = firebase.database().ref('sparepartData');
const updates = {};
let count = 0;

dataRows.forEach(row => {
// Deteksi kolom NO
let offset = 0;
if (row.length >= 8 && !isNaN(parseInt(row[0]))) {
offset = 1;
}

// Mapping kolom utama:
// 0+offset: INVENTARIS
// 1+offset: KODE
// 2+offset: JENIS
// 3+offset: LOKASI
// 4+offset: PENGGUNA
// 5+offset: DIVISI
// 6+offset: LOKASI TERAKHIR
// 7+offset (opsional): WARNA / KETERANGAN WARNA
// 8+offset (opsional): KETERANGAN WARNA (jika 7 adalah kode hex)
const invVal = (row[0 + offset] || '').trim();
const kodeVal = (row[1 + offset] || '').trim();

if (invVal || kodeVal) {
// Deteksi warna dari kolom tambahan
let warna = '';
let warnaKet = '';

// Cek kolom 7+offset dan 8+offset
const col7 = (row[7 + offset] || '').trim();
const col8 = (row[8 + offset] || '').trim();

if (col7) {
// Cek apakah col7 adalah hex color
if (/^#[0-9A-F]{3,8}$/i.test(col7)) {
warna = col7.toUpperCase();
warnaKet = col8 ? col8.toUpperCase() : '';
} else {
// Cek apakah col7 adalah nama warna
const detected = detectColor(col7);
if (detected) {
warna = detected.hex;
warnaKet = detected.ket || (col8 ? col8.toUpperCase() : '');
} else {
// Bukan warna, mungkin hanya keterangan
warnaKet = col7.toUpperCase();
}
}
}

const newId = dbRef.push().key;
updates[newId] = {
inventaris: invVal.toUpperCase() || '-',
kode: kodeVal.toUpperCase() || '-',
jenis: (row[2 + offset] || 'KOMPUTER').trim().toUpperCase(),
lokasi: (row[3 + offset] || '-').trim().toUpperCase(),
pengguna: (row[4 + offset] || '-').trim().toUpperCase(),
divisi: (row[5 + offset] || '-').trim().toUpperCase(),
lokasiTerakhir: (row[6 + offset] || '-').trim().toUpperCase(),
warna: warna,
warnaKet: warnaKet,
createdBy: this.currentUser || 'ADMIN',
createdAt: Date.now() + count,
updatedAt: Date.now()
};
count++;
}
});

if (count > 0) {
dbRef.update(updates)
.then(() => {
alert(`BERHASIL MENGIMPORT ${count} DATA SPAREPART!`);
this.importSparepartModal = false;
event.target.value = '';
})
.catch(err => alert('ERROR IMPORT: ' + err.message));
} else {
alert('TIDAK ADA DATA VALID UNTUK DIIMPORT. PASTIKAN FORMAT SESUAI.');
}
}
});
},

get sortedSparepartData() {
// DATA BERSAMA: tidak difilter per akun
let list = [];
for(let key in this.sparepartData) {
const item = this.sparepartData[key];
if (!this.matchGlobal(item, ['inventaris', 'kode', 'jenis', 'lokasi', 'pengguna', 'divisi', 'lokasiTerakhir', 'createdBy'])) continue;
list.push({ firebaseKey: key, ...item });
}
// Urutkan dari data paling lama ke terbaru (nomer 1 CSV = nomer 1 tabel)
list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
return list;
},

// Legenda warna: daftar warna unik yang sedang dipakai
get sparepartLegend() {
const seen = new Set();
const out = [];
this.sortedSparepartData.forEach(it => {
if (!it.warna) return;
const key = it.warna + '|' + (it.warnaKet || '');
if (seen.has(key)) return;
seen.add(key);
out.push({ warna: it.warna, ket: (it.warnaKet || '').toUpperCase() });
});
return out;
},

exportSparepartTable(type) {
const data = this.sortedSparepartData;
if (data.length === 0) {
alert('TIDAK ADA DATA SPAREPART UNTUK DIEXPORT!');
return;
}
const title = 'LAPORAN SPAREPART KOMPUTER';
const showAkun = false; // DATA BERSAMA: kolom akun tidak ditampilkan di export

const head = '<tr><th>NO</th><th>INVENTARIS</th><th>KODE</th><th>JENIS</th><th>LOKASI</th><th>PENGGUNA</th><th>DIVISI</th><th>LOKASI TERAKHIR</th><th>PERGANTIAN/PENAMBAHAN SPAREPART</th>'
+ (showAkun ? '<th>AKUN</th>' : '') + '</tr>';

const getSparepartHistoryHtml = (item) => {
const list = this.getSparepartHistoryList(item);
if (list.length === 0) return '-';
const curYear = new Date().getFullYear().toString();
return list.map(dt => {
const isYearMatch = (dt.tanggal || '').startsWith(curYear);
const style = isYearMatch
? 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#DBEAFE;border:1px solid #93C5FD;color:#1D4ED8;font-weight:700;'
: 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#F4F4F5;border:1px solid #E4E4E7;color:#3F3F46;';
return `<span style="${style}">${this.formatDateDisplay(dt.tanggal)} - ${dt.keterangan || ''}</span>`;
}).join('<br>');
};

const getSparepartHistoryCsv = (item) => {
const list = this.getSparepartHistoryList(item);
if (list.length === 0) return '-';
const curYear = new Date().getFullYear().toString();
return list.map(dt => {
const isYearMatch = (dt.tanggal || '').startsWith(curYear);
return `${this.formatDateDisplay(dt.tanggal)} - ${dt.keterangan || ''}` + (isYearMatch ? ` [TAHUN ${curYear}]` : '');
}).join(' | ');
};

// Legenda warna yang dipakai
const legend = this.sparepartLegend.length === 0 ? '' :
'<p class="lg">' + this.sparepartLegend.map(l =>
`<span class="sw" style="background-color:${l.warna}"></span>${l.ket || 'TANPA KETERANGAN'}`
).join(' &nbsp; ') + '</p>';

const rows = () => {
let s = '';
data.forEach((item, idx) => {
const bg = item.warna ? ` bgcolor="${item.warna}"` : '';
s += `<tr${bg}>`;
s += `<td${bg}>${idx + 1}</td>`;
s += `<td${bg}>${(item.inventaris || '-').toUpperCase()}</td>`;
s += `<td${bg}>${(item.kode || '-').toUpperCase()}</td>`;
s += `<td${bg}>${(item.jenis || '-').toUpperCase()}</td>`;
s += `<td${bg}>${(item.lokasi || '-').toUpperCase()}</td>`;
s += `<td${bg}>${(item.pengguna || '-').toUpperCase()}</td>`;
s += `<td${bg}>${(item.divisi || '-').toUpperCase()}</td>`;
s += `<td${bg}>${(item.lokasiTerakhir || '-').toUpperCase()}</td>`;
s += `<td${bg}>${getSparepartHistoryHtml(item)}</td>`;
if (showAkun) s += `<td${bg}>${(item.createdBy || '-').toUpperCase()}</td>`;
s += '</tr>';
});
return s;
};

const style = `
body{font-family:sans-serif;font-size:10px;text-transform:uppercase;color:#18181b;}
h2,h3{margin:0 0 6px 0;}
table{width:100%;border-collapse:collapse;}
th,td{border:1px solid #999;padding:5px;text-align:center;vertical-align:middle;font-size:10px;}
th{background:#eee;font-weight:bold;font-size:11px;}
.lg{font-size:10px;font-weight:bold;margin:0 0 8px 0;}
.lg .sw{display:inline-block;width:11px;height:11px;border:1px solid #666;vertical-align:middle;margin-right:4px;}
@media print { tr td { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
`;

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/>';
html += `<style>${style}</style></head><body>`;
html += `<h3>${title}</h3>${legend}<table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
const a = document.createElement("a");
a.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
a.download = `laporan_sparepart_${Date.now()}.xls`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'INVENTARIS', 'KODE', 'JENIS', 'LOKASI', 'PENGGUNA', 'DIVISI', 'LOKASI TERAKHIR', 'PERGANTIAN/PENAMBAHAN SPAREPART'];
if (showAkun) header.push('AKUN');
csv.push(header.map(h => `"${h}"`).join(','));

data.forEach((item, idx) => {
const row = [
'"' + (idx + 1) + '"',
'"' + (item.inventaris || '-').toUpperCase() + '"',
'"' + (item.kode || '-').toUpperCase() + '"',
'"' + (item.jenis || '-').toUpperCase() + '"',
'"' + (item.lokasi || '-').toUpperCase() + '"',
'"' + (item.pengguna || '-').toUpperCase() + '"',
'"' + (item.divisi || '-').toUpperCase() + '"',
'"' + (item.lokasiTerakhir || '-').toUpperCase() + '"',
'"' + getSparepartHistoryCsv(item) + '"'
];
if (showAkun) row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
csv.push(row.join(','));
});

const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' });
const a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = `laporan_sparepart_${Date.now()}.csv`;
document.body.appendChild(a); a.click(); document.body.removeChild(a);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=1100');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN SPAREPART KOMPUTER</title>');
win.document.write(`<style>${style}</style></head><body>`);
win.document.write(`<h2>${title}</h2>${legend}<table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table>`);
win.document.write('</body></html>');
win.document.close(); win.focus();
setTimeout(() => { win.print(); win.close(); }, 500);
}
},

exportUpsTable(type) {
const data = this.sortedUpsData;
if (data.length === 0) {
alert('TIDAK ADA DATA UPS UNTUK DIEXPORT!');
return;
}
const selectedYear = (this.filterUpsTahun || new Date().getFullYear()).toString();
const title = 'LAPORAN DATA UPS TAHUN ' + selectedYear;
const showAkun = false; // DATA BERSAMA: kolom akun tidak ditampilkan di export

const months = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agt', 'sep', 'okt', 'nov', 'des'];
const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];

const getBatList = (item) => {
if (Array.isArray(item.pergantianBateraiList)) return item.pergantianBateraiList.filter(Boolean);
return item.pergantianBaterai ? [item.pergantianBaterai] : [];
};

const buildBatHtml = (item) => {
const list = getBatList(item);
if (list.length === 0) return '-';
return list.map(dt => {
const isYearMatch = (dt || '').startsWith(selectedYear);
const style = isYearMatch
? 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#DBEAFE;border:1px solid #93C5FD;color:#1D4ED8;font-weight:700;'
: 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#F4F4F5;border:1px solid #E4E4E7;color:#3F3F46;';
return `<span style="${style}">${this.formatDateDisplay(dt)}</span>`;
}).join(' ');
};

const buildBatCsv = (item) => {
const list = getBatList(item);
if (list.length === 0) return '-';
return list.map(dt => {
const isYearMatch = (dt || '').startsWith(selectedYear);
return this.formatDateDisplay(dt) + (isYearMatch ? ' [TAHUN ' + selectedYear + ']' : '');
}).join(', ');
};

if (type === 'xls') {
let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table { border-collapse: collapse; font-family: sans-serif; font-size: 11px; } th, td { border: 1px solid #000000; padding: 6px; text-align: center; vertical-align: middle; } th { background-color: #f0f0f0; font-weight: bold; font-size: 13px; } .legend{font-size:10px;font-weight:bold;margin:0 0 8px 0;color:#1D4ED8;} .legend .box{display:inline-block;width:11px;height:11px;background:#DBEAFE;border:1px solid #93C5FD;vertical-align:middle;margin-right:4px;} </style></head><body>';
html += `<h3>${title}</h3><p class="legend"><span class="box"></span>TANGGAL PERGANTIAN BATERAI TAHUN ${selectedYear}</p>`;
html += '<table border="1"><thead><tr>';
html += '<th>NO</th><th>KODE INVENTARIS</th><th>TAHUN</th><th>LOKASI</th><th>PENGGUNA</th><th>DIVISI</th><th>LOKASI TERAKHIR</th><th>PERGANTIAN BATERAI</th>';
monthNames.forEach(m => { html += `<th>${m}</th>`; });
if (showAkun) {
html += '<th>AKUN</th>';
}
html += '</tr></thead><tbody>';

data.forEach((item, idx) => {
html += '<tr>';
html += `<td>${idx + 1}</td>`;
html += `<td>${(item.kodeInventaris || '-').toUpperCase()}</td>`;
html += `<td>${(item.tahun || '-').toUpperCase()}</td>`;
html += `<td>${(item.lokasi || '-').toUpperCase()}</td>`;
html += `<td>${(item.pengguna || '-').toUpperCase()}</td>`;
html += `<td>${(item.divisi || '-').toUpperCase()}</td>`;
html += `<td>${(item.lokasiTerakhir || '-').toUpperCase()}</td>`;
html += `<td>${buildBatHtml(item)}</td>`;
months.forEach(m => {
const val = this.getUpsMonthValue(item, m);
html += `<td>${val ? val.toUpperCase() : '-'}</td>`;
});
if (showAkun) {
html += `<td>${(item.createdBy || '-').toUpperCase()}</td>`;
}
html += '</tr>';
});

html += '</tbody></table></body></html>';

const uri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(html);
const downloadLink = document.createElement("a");
downloadLink.href = uri;
downloadLink.download = `laporan_ups_${selectedYear}_${Date.now()}.xls`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);

} else if (type === 'csv') {
let csv = [];
let header = ['NO', 'KODE INVENTARIS', 'TAHUN', 'LOKASI', 'PENGGUNA', 'DIVISI', 'LOKASI TERAKHIR', 'PERGANTIAN BATERAI', ...monthNames];
if (showAkun) header.push('AKUN');
csv.push(header.map(h => `"${h}"`).join(','));

data.forEach((item, idx) => {
const batList = Array.isArray(item.pergantianBateraiList) ? item.pergantianBateraiList.map(d => this.formatDateDisplay(d)).join(', ') : this.formatDateDisplay(item.pergantianBaterai);
const row = [
idx + 1,
'"' + (item.kodeInventaris || '-').toUpperCase() + '"',
'"' + (item.tahun || '-').toUpperCase() + '"',
'"' + (item.lokasi || '-').toUpperCase() + '"',
'"' + (item.pengguna || '-').toUpperCase() + '"',
'"' + (item.divisi || '-').toUpperCase() + '"',
'"' + (item.lokasiTerakhir || '-').toUpperCase() + '"',
'"' + batList + '"'
];
months.forEach(m => {
const val = this.getUpsMonthValue(item, m);
row.push('"' + (val ? val.toUpperCase() : '-') + '"');
});
if (showAkun) {
row.push('"' + (item.createdBy || '-').toUpperCase() + '"');
}
csv.push(row.join(','));
});

const csvString = csv.join('\n');
const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const downloadLink = document.createElement("a");
downloadLink.href = url;
downloadLink.download = `laporan_ups_${selectedYear}_${Date.now()}.csv`;
document.body.appendChild(downloadLink);
downloadLink.click();
document.body.removeChild(downloadLink);

} else if (type === 'pdf') {
const win = window.open('', '', 'height=700,width=1000');
if (!win) { alert('POPUP DIBLOKIR BROWSER. IZINKAN POPUP UNTUK MENCETAK.'); return; }
win.document.write('<html><head><title>LAPORAN DATA UPS</title>');
win.document.write('<style>body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:4px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:11px;} td{font-size:10px;} .legend{font-size:10px;font-weight:bold;margin:0 0 8px 0;color:#1D4ED8;} .legend .box{display:inline-block;width:11px;height:11px;background:#DBEAFE;border:1px solid #93C5FD;vertical-align:middle;margin-right:4px;} @media print { span{ -webkit-print-color-adjust: exact; print-color-adjust: exact; } }</style>');
win.document.write('</head><body>');
win.document.write(`<h2>${title}</h2><p class="legend"><span class="box"></span>TANGGAL PERGANTIAN BATERAI TAHUN ${selectedYear}</p>`);

let html = '<table border="1"><thead><tr>';
html += '<th>NO</th><th>KODE INVENTARIS</th><th>TAHUN</th><th>LOKASI</th><th>PENGGUNA</th><th>DIVISI</th><th>LOKASI TERAKHIR</th><th>PERGANTIAN BATERAI</th>';
monthNames.forEach(m => { html += `<th>${m}</th>`; });
if (showAkun) {
html += '<th>AKUN</th>';
}
html += '</tr></thead><tbody>';

data.forEach((item, idx) => {
const batList = buildBatHtml(item);
html += '<tr>';
html += `<td>${idx + 1}</td>`;
html += `<td>${(item.kodeInventaris || '-').toUpperCase()}</td>`;
html += `<td>${(item.tahun || '-').toUpperCase()}</td>`;
html += `<td>${(item.lokasi || '-').toUpperCase()}</td>`;
html += `<td>${(item.pengguna || '-').toUpperCase()}</td>`;
html += `<td>${(item.divisi || '-').toUpperCase()}</td>`;
html += `<td>${(item.lokasiTerakhir || '-').toUpperCase()}</td>`;
html += `<td>${batList}</td>`;
months.forEach(m => {
const val = this.getUpsMonthValue(item, m);
html += `<td>${val ? val.toUpperCase() : '-'}</td>`;
});
if (showAkun) {
html += `<td>${(item.createdBy || '-').toUpperCase()}</td>`;
}
html += '</tr>';
});

html += '</tbody></table>';
win.document.write(html);
win.document.write('</body></html>');
win.document.close();
win.focus();
setTimeout(() => {
win.print();
win.close();
}, 500);
}
}
}
}

// Daftarkan ke global agar bisa dipanggil lewat x-data="dashApp()" dan dibungkus modul tambahan
window.dashApp = dashApp;
export { dashApp, sha256Hex };
