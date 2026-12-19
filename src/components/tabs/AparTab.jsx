import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { formatDateDisplay, todayIso } from '../../utils/helpers';
import Modal from '../common/Modal';
import SearchableDropdown from '../common/SearchableDropdown';
import { RowsPerPageDropdown, PaginationBar } from '../common/Pagination';

export default function AparTab() {
  const {
    aparData,
    currentUser,
    currentUserRole,
    matchGlobal,
    searchTriggerNonce,
    getUniqueDivisions,
    setActiveTableCount,
  } = useApp();

  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [noSeri, setNoSeri] = useState('');
  const [noDymo, setNoDymo] = useState('');
  const [tipe, setTipe] = useState('');
  const [berat, setBerat] = useState('');
  const [posisi, setPosisi] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [expired, setExpired] = useState(() => todayIso());
  const [status, setStatus] = useState('AKTIF');

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTriggerNonce]);

  const filteredList = useMemo(() => {
    const q = (searchQuery || '').trim().toUpperCase();
    const list = Object.entries(aparData)
      .filter(([, it]) => {
        if (!matchGlobal(it, ['noSeri', 'noDymo', 'tipe', 'berat', 'posisi', 'lokasi', 'status'])) return false;
        if (!q) return true;
        return (
          (it.noSeri || '').toUpperCase().includes(q) ||
          (it.noDymo || '').toUpperCase().includes(q) ||
          (it.tipe || '').toUpperCase().includes(q) ||
          (it.berat || '').toUpperCase().includes(q) ||
          (it.posisi || '').toUpperCase().includes(q) ||
          (it.lokasi || '').toUpperCase().includes(q) ||
          (it.status || '').toUpperCase().includes(q)
        );
      })
      .map(([firebaseKey, it]) => ({ firebaseKey, ...it }));
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  }, [aparData, searchQuery, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(filteredList.length);
  }, [filteredList.length, setActiveTableCount]);

  const totalPages = Math.ceil(filteredList.length / rowsPerPage) || 1;
  const paginatedList = filteredList.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setNoSeri('');
    setNoDymo('');
    setTipe('');
    setBerat('');
    setPosisi('');
    setLokasi('');
    setExpired(todayIso());
    setStatus('AKTIF');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setNoSeri(item.noSeri || '');
    setNoDymo(item.noDymo || '');
    setTipe(item.tipe || '');
    setBerat(item.berat || '');
    setPosisi(item.posisi || '');
    setLokasi(item.lokasi || '');
    setExpired(item.expired || todayIso());
    setStatus(item.status || 'AKTIF');
    setModalOpen(true);
  };

  const saveApar = () => {
    if (!noSeri) {
      alert('NOMOR SERI APAR WAJIB DIISI!');
      return;
    }
    const payload = {
      noSeri: (noSeri || '').toUpperCase(),
      noDymo: (noDymo || '-').toUpperCase(),
      tipe: (tipe || '-').toUpperCase(),
      berat: (berat || '-').toUpperCase(),
      posisi: (posisi || '-').toUpperCase(),
      lokasi: (lokasi || '-').toUpperCase(),
      expired: expired || '',
      status: (status || 'AKTIF').toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('aparData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteApar = (key) => {
    if (window.confirm('HAPUS DATA APAR INI DARI FIREBASE?')) {
      db.ref('aparData/' + key).remove();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-zinc-900">TABEL DATA APAR</h3>
            <p className="text-xs text-zinc-500 mt-0.5">KELOLA DATA DAN PEMERIKSAAN APAR.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="CARI APAR..."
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
                TAMBAH APAR
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                <th className="py-3 px-3">NO SERI</th>
                <th className="py-3 px-3">NO DYMO</th>
                <th className="py-3 px-3">TIPE</th>
                <th className="py-3 px-3">BERAT</th>
                <th className="py-3 px-3">POSISI</th>
                <th className="py-3 px-3">LOKASI</th>
                <th className="py-3 px-3">EXPIRED</th>
                <th className="py-3 px-3">STATUS</th>
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {paginatedList.map((item) => (
                <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3.5 px-3 font-mono font-bold text-zinc-900 text-xs">{(item.noSeri || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 font-mono text-xs text-zinc-600">{(item.noDymo || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800">{(item.tipe || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800">{(item.berat || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800">{(item.posisi || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800 font-semibold">{(item.lokasi || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800 font-mono">{formatDateDisplay(item.expired)}</td>
                  <td
                    className={`py-3.5 px-3 text-xs font-bold ${
                      item.status === 'AKTIF' || item.status === 'OK' ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {(item.status || 'AKTIF').toUpperCase()}
                  </td>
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
                        onClick={() => deleteApar(item.firebaseKey)}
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
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 8 : 9} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA APAR DI FIREBASE.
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
            {isEditMode ? 'EDIT DATA APAR' : 'TAMBAH DATA APAR'}
          </h3>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">NO SERI</label>
            <input
              type="text"
              value={noSeri}
              onChange={(e) => setNoSeri(e.target.value.toUpperCase())}
              placeholder="Cth. APAR-001"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-mono font-bold"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">NO DYMO</label>
            <input
              type="text"
              value={noDymo}
              onChange={(e) => setNoDymo(e.target.value.toUpperCase())}
              placeholder="Cth. DYM-1234"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TIPE</label>
            <input
              type="text"
              value={tipe}
              onChange={(e) => setTipe(e.target.value.toUpperCase())}
              placeholder="Cth. POWDER / FOAM / CO2"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">BERAT</label>
            <input
              type="text"
              value={berat}
              onChange={(e) => setBerat(e.target.value.toUpperCase())}
              placeholder="Cth. 6 KG"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">POSISI</label>
            <input
              type="text"
              value={posisi}
              onChange={(e) => setPosisi(e.target.value.toUpperCase())}
              placeholder="Cth. LANTAI 1 / LOBBY"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase"
            />
          </div>
          <SearchableDropdown
            label="LOKASI (DIVISI)"
            value={lokasi}
            onChange={setLokasi}
            options={getUniqueDivisions(lokasi)}
            placeholder="PILIH ATAU KETIK LOKASI/DIVISI"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase"
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">EXPIRED</label>
            <input
              type="date"
              value={expired}
              onChange={(e) => setExpired(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">STATUS</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-bold uppercase"
            >
              <option value="AKTIF">AKTIF</option>
              <option value="EXPIRED">EXPIRED</option>
              <option value="REFILL">REFILL</option>
            </select>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer"
            >
              BATAL
            </button>
            <button
              onClick={saveApar}
              className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer"
            >
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
