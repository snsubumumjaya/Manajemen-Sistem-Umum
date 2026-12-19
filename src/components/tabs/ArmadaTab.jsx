import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import SearchableDropdown from '../common/SearchableDropdown';
import { RowsPerPageDropdown, PaginationBar } from '../common/Pagination';

export default function ArmadaTab() {
  const {
    armadaData,
    currentUserRole,
    matchGlobal,
    searchTriggerNonce,
    getUniqueArmadaDivisions,
    setActiveTableCount,
  } = useApp();

  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [divisi, setDivisi] = useState('');
  const [nopol, setNopol] = useState('');

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTriggerNonce]);

  const filteredList = useMemo(() => {
    const q = (searchQuery || '').trim().toUpperCase();
    const list = Object.entries(armadaData)
      .filter(([, it]) => {
        if (!matchGlobal(it, ['divisi', 'nopol'])) return false;
        if (!q) return true;
        return (it.divisi || '').toUpperCase().includes(q) || (it.nopol || '').toUpperCase().includes(q);
      })
      .map(([firebaseKey, it]) => ({ firebaseKey, ...it }));
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  }, [armadaData, searchQuery, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(filteredList.length);
  }, [filteredList.length, setActiveTableCount]);

  const totalPages = Math.ceil(filteredList.length / rowsPerPage) || 1;
  const paginatedList = filteredList.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setDivisi('');
    setNopol('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setDivisi(item.divisi || '');
    setNopol(item.nopol || '');
    setModalOpen(true);
  };

  const saveArmada = () => {
    if (!nopol) {
      alert('NOMOR POLISI (NOPOL) WAJIB DIISI!');
      return;
    }
    const payload = {
      divisi: (divisi || '-').toUpperCase(),
      nopol: (nopol || '').toUpperCase(),
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('armadaData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteArmada = (key) => {
    if (window.confirm('HAPUS DATA ARMADA INI DARI FIREBASE?')) {
      db.ref('armadaData/' + key).remove();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-zinc-900">TABEL DATA ARMADA KENDARAAN</h3>
            <p className="text-xs text-zinc-500 mt-0.5">KELOLA DATA DIVISI DAN NOMOR POLISI KENDARAAN.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="CARI ARMADA..."
              className="bg-zinc-100 border-none rounded-xl px-3 py-2 text-xs text-zinc-900 outline-none uppercase"
            />
            <RowsPerPageDropdown
              value={rowsPerPage}
              onChange={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
            />
            {currentUserRole !== 'MANAJEMEN' && (
              <button
                onClick={openAdd}
                className="inline-flex items-center justify-center px-3.5 py-2 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                TAMBAH ARMADA
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                <th className="py-3 px-3">DIVISI</th>
                <th className="py-3 px-3">NOPOL</th>
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {paginatedList.map((item) => (
                <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3.5 px-3 font-medium text-zinc-900 text-xs">{(item.divisi || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 font-mono font-bold text-zinc-900 text-xs">{(item.nopol || '-').toUpperCase()}</td>
                  {currentUserRole !== 'MANAJEMEN' && (
                    <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => openEdit(item.firebaseKey, item)}
                        className="text-zinc-400 hover:text-amber-600 transition cursor-pointer"
                        title="EDIT"
                      >
                        <Pencil className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => deleteArmada(item.firebaseKey)}
                        className="text-zinc-400 hover:text-rose-600 transition cursor-pointer"
                        title="HAPUS"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {filteredList.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 2 : 3} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA ARMADA DI FIREBASE.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={filteredList.length}
          rowsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <h3 className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'EDIT DATA ARMADA' : 'TAMBAH DATA ARMADA'}
          </h3>
          <SearchableDropdown
            label="DIVISI"
            value={divisi}
            onChange={setDivisi}
            options={getUniqueArmadaDivisions(divisi)}
            placeholder="PILIH ATAU KETIK DIVISI"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase"
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">NOPOL (NOMOR POLISI)</label>
            <input
              type="text"
              value={nopol}
              onChange={(e) => setNopol(e.target.value.toUpperCase())}
              placeholder="Cth. B 1234 XYZ"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-mono font-bold"
              required
            />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-sm font-medium transition cursor-pointer"
            >
              BATAL
            </button>
            <button
              onClick={saveArmada}
              className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-sm font-medium transition cursor-pointer"
            >
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
