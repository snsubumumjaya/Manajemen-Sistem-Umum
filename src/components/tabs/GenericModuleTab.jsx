import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { MODULES } from '../../constants/modules';
import { formatDateDisplay } from '../../utils/helpers';
import Modal from '../common/Modal';

export default function GenericModuleTab() {
  const {
    activeTab,
    moduleData,
    users,
    currentUser,
    currentUserRole,
    globalQuery,
    canManage,
    setActiveTableCount,
  } = useApp();

  const activeModule = MODULES[activeTab] || null;

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({});
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const moduleRows = useMemo(() => {
    if (!activeModule) return [];
    const src = moduleData[activeModule.key] || {};
    let rows = Object.keys(src).map((id) => ({ firebaseKey: id, ...src[id] }));
    if (globalQuery) {
      rows = rows.filter((r) =>
        activeModule.fields.some((f) =>
          String(r[f.k] === undefined || r[f.k] === null ? '' : r[f.k])
            .toUpperCase()
            .includes(globalQuery)
        )
      );
    }
    rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return rows;
  }, [activeModule, moduleData, globalQuery]);

  useEffect(() => {
    setActiveTableCount(moduleRows.length);
  }, [moduleRows.length, setActiveTableCount]);

  const userKodeOptions = useMemo(() => {
    const out = [];
    const seen = new Set();
    Object.values(users || {}).forEach((u) => {
      const kode = ((u || {}).kode || '').trim().toUpperCase();
      if (!kode || kode === '-' || seen.has(kode)) return;
      seen.add(kode);
      const pengguna = ((u || {}).pengguna || (u || {}).namaUser || '-').toUpperCase();
      out.push({ value: `${kode} | ${pengguna}`, label: `${kode} — ${pengguna}` });
    });
    out.sort((a, b) => a.value.localeCompare(b.value));
    return out;
  }, [users]);

  if (!activeModule) return null;

  const moduleCell = (row, f) => {
    const v = row[f.k];
    if (v === undefined || v === null || v === '') return '-';
    if (f.type === 'date') return formatDateDisplay(v);
    if (f.type === 'number') return Number(v).toLocaleString('id-ID');
    return String(v).toUpperCase();
  };

  const openAdd = () => {
    if (!canManage()) return;
    const initial = {};
    activeModule.fields.forEach((f) => { initial[f.k] = ''; });
    setForm(initial);
    setEditId(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    if (!canManage()) return;
    const initial = {};
    activeModule.fields.forEach((f) => {
      const v = row[f.k];
      initial[f.k] = v === undefined || v === null ? '' : v;
    });
    setForm(initial);
    setEditId(row.firebaseKey);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setForm({});
    setEditId(null);
  };

  const handleSave = async () => {
    if (saving) return;
    const missing = activeModule.fields
      .filter((f) => f.req && String(form[f.k] === undefined || form[f.k] === null ? '' : form[f.k]).trim() === '')
      .map((f) => f.label);
    if (missing.length) {
      alert('WAJIB DIISI: ' + missing.join(', '));
      return;
    }
    setSaving(true);
    try {
      const payload = {};
      activeModule.fields.forEach((f) => {
        let v = form[f.k];
        if (v === undefined || v === null) v = '';
        if (f.type === 'number') payload[f.k] = String(v).trim() === '' ? 0 : Number(v);
        else if (f.type === 'date') payload[f.k] = String(v);
        else payload[f.k] = String(v).toUpperCase();
      });
      payload.updatedAt = Date.now();
      payload.createdBy = currentUser || 'ADMIN';
      const dbRef = db.ref(activeModule.collection);
      if (editId) {
        await dbRef.child(editId).update(payload);
      } else {
        payload.createdAt = Date.now();
        await dbRef.push(payload);
      }
      closeModal();
    } catch (e) {
      alert('ERROR: ' + e.message);
    }
    setSaving(false);
  };

  const handleDelete = (row) => {
    if (!canManage()) return;
    const nama = (row && (row.nama || row.namaBarang || row.nik || row.nomor || row.kode)) || 'DATA INI';
    if (!window.confirm(`HAPUS "${String(nama).toUpperCase()}" DARI ${activeModule.title}?`)) return;
    db.ref(`${activeModule.collection}/${row.firebaseKey}`)
      .remove()
      .catch((err) => alert('ERROR: ' + err.message));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {(activeModule.badge || []).map((b) => (
              <span
                key={b}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                {b}
              </span>
            ))}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200 font-mono">
              KOLEKSI: {activeModule.collection}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{activeModule.title}</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{activeModule.desc}</p>
        </div>
        <div className="flex items-center gap-3">
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH DATA
            </button>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL {activeModule.title}</h3>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {moduleRows.length.toLocaleString('id-ID')} DATA
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[12px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200 whitespace-nowrap">NO</th>
                {activeModule.fields.map((f) => (
                  <th key={f.k} className="py-3 px-3 border-r border-zinc-200 whitespace-nowrap">
                    {f.label}
                  </th>
                ))}
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-center whitespace-nowrap">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {moduleRows.map((row, idx) => (
                <tr key={row.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
                  {activeModule.fields.map((f) => (
                    <td key={f.k} className="py-3 px-3 border-r border-zinc-200 font-medium">
                      {moduleCell(row, f)}
                    </td>
                  ))}
                  {currentUserRole !== 'MANAJEMEN' && (
                    <td className="py-3 px-3 text-center whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => openEdit(row)}
                        className="text-zinc-400 hover:text-amber-600 transition cursor-pointer"
                        title="EDIT"
                      >
                        <Pencil className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => handleDelete(row)}
                        className="text-zinc-400 hover:text-rose-600 transition cursor-pointer"
                        title="HAPUS"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {moduleRows.length === 0 && (
                <tr>
                  <td colSpan={activeModule.fields.length + 2} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA PADA {activeModule.title}. KLIK &quot;TAMBAH DATA&quot; DI ATAS.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[11px] text-zinc-400 leading-relaxed">
          DATA TERSIMPAN OTOMATIS DI CLOUD FIRESTORE DAN IKUT TERBAWA SAAT BACKUP/RESTORE DI MENU DATABASE.
        </p>
      </div>

      <Modal open={modalOpen} onClose={closeModal} maxWidth="max-w-lg">
        <div className="flex flex-col max-h-[90vh]">
          <div className="px-6 pt-6 pb-3 border-b border-zinc-100 shrink-0 flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-zinc-900">
              {(editId ? 'EDIT ' : 'TAMBAH ') + activeModule.title}
            </h3>
            <button
              onClick={closeModal}
              className="w-9 h-9 grid place-items-center rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition cursor-pointer"
              title="TUTUP"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="px-6 py-5 space-y-4 text-xs overflow-y-auto flex-1">
            {activeModule.fields.map((f) => (
              <div key={f.k}>
                <label className="block font-semibold text-zinc-600 mb-1">
                  <span>{f.label}</span>
                  {f.req && <span className="text-rose-500 font-bold"> *</span>}
                </label>
                {f.type === 'select' ? (
                  <select
                    value={form[f.k] || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.k]: e.target.value }))}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-semibold"
                  >
                    <option value="">-- PILIH --</option>
                    {(f.options || []).map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                ) : f.type === 'userkode' ? (
                  <>
                    <select
                      value={form[f.k] || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.k]: e.target.value }))}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-semibold"
                    >
                      <option value="">-- PILIH DARI DATA USER --</option>
                      {userKodeOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                    {userKodeOptions.length === 0 && (
                      <p className="text-[11px] text-amber-600 font-semibold mt-1">
                        BELUM ADA DATA USER. ISI DULU MELALUI MENU DATA → USER.
                      </p>
                    )}
                  </>
                ) : f.type === 'textarea' ? (
                  <textarea
                    rows={2}
                    value={form[f.k] || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.k]: e.target.value }))}
                    placeholder="KETERANGAN..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none"
                  />
                ) : (
                  <input
                    type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                    value={form[f.k] || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.k]: e.target.value }))}
                    placeholder={`ISI ${f.label}`}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none"
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-zinc-100 bg-zinc-50/60 shrink-0 text-xs">
            <button
              onClick={closeModal}
              className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-xl font-medium transition cursor-pointer"
            >
              BATAL
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-zinc-900 hover:bg-black disabled:opacity-50 text-white rounded-xl font-bold transition cursor-pointer"
            >
              {saving ? 'MENYIMPAN...' : editId ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
