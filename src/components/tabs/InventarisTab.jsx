import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import SearchableDropdown from '../common/SearchableDropdown';
import { RowsPerPageDropdown, PaginationBar } from '../common/Pagination';

export default function InventarisTab() {
  const {
    inventaris,
    users,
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
  const [kode, setKode] = useState('');
  const [name, setName] = useState('');
  const [noDymo, setNoDymo] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [user, setUser] = useState('');

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTriggerNonce]);

  const filteredList = useMemo(() => {
    const q = (searchQuery || '').trim().toUpperCase();
    const list = Object.entries(inventaris)
      .filter(([, it]) => {
        if (!matchGlobal(it, ['kode', 'name', 'noDymo', 'lokasi', 'user'])) return false;
        if (!q) return true;
        return (
          (it.kode || '').toUpperCase().includes(q) ||
          (it.name || '').toUpperCase().includes(q) ||
          (it.noDymo || '').toUpperCase().includes(q) ||
          (it.lokasi || '').toUpperCase().includes(q) ||
          (it.user || '').toUpperCase().includes(q)
        );
      })
      .map(([firebaseKey, it]) => ({ firebaseKey, ...it }));
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  }, [inventaris, searchQuery, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(filteredList.length);
  }, [filteredList.length, setActiveTableCount]);

  const totalPages = Math.ceil(filteredList.length / rowsPerPage) || 1;
  const paginatedList = filteredList.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const getUniqueInventarisFields = (field) => {
    const vals = new Set();
    const selectedKode = (kode || '').trim().toUpperCase();
    Object.values(inventaris).forEach((item) => {
      if ((field === 'name' || field === 'noDymo') && selectedKode && (item.kode || '').trim().toUpperCase() !== selectedKode) {
        return;
      }
      if (item[field] && item[field] !== '-') vals.add(item[field].toUpperCase());
    });
    const q = (field === 'kode' ? kode : field === 'name' ? name : noDymo).toUpperCase();
    return Array.from(vals).filter((v) => v.includes(q));
  };

  const getUniqueUsersList = () => {
    const usrs = new Set();
    const selectedLokasi = (lokasi || '').trim().toUpperCase();
    Object.values(users).forEach((u) => {
      const uDivisi = (u.divisi || '').trim().toUpperCase();
      if (selectedLokasi && uDivisi !== selectedLokasi) return;
      if (u.namaUser) usrs.add(u.namaUser.toUpperCase());
    });
    const q = (user || '').toUpperCase();
    return Array.from(usrs).filter((n) => n.includes(q));
  };

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setKode('');
    setName('');
    setNoDymo('');
    setLokasi('');
    setUser('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setKode(item.kode || '');
    setName(item.name || '');
    setNoDymo(item.noDymo || '');
    setLokasi(item.lokasi || '');
    setUser(item.user || '');
    setModalOpen(true);
  };

  const saveInventory = () => {
    if (!name || !kode) {
      alert('KODE DAN NAMA BARANG WAJIB DIISI!');
      return;
    }
    const payload = {
      kode: (kode || '').toUpperCase(),
      name: (name || '').toUpperCase(),
      noDymo: (noDymo || '-').toUpperCase(),
      lokasi: (lokasi || '-').toUpperCase(),
      user: (user || '-').toUpperCase(),
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('inventaris');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteInventory = (key) => {
    if (window.confirm('HAPUS DATA INVENTARIS INI DARI FIREBASE?')) {
      db.ref('inventaris/' + key).remove();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL DATA INVENTARIS</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="CARI DATA BARANG..."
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
                TAMBAH BARANG
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                <th className="py-3 px-3">KODE</th>
                <th className="py-3 px-3">BARANG (NAMA)</th>
                <th className="py-3 px-3">NO DYMO</th>
                <th className="py-3 px-3">LOKASI</th>
                <th className="py-3 px-3">USER</th>
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {paginatedList.map((item) => (
                <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3.5 px-3 font-mono font-bold text-zinc-900 text-xs">{(item.kode || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 font-medium text-zinc-900 text-xs">{(item.name || '').toUpperCase()}</td>
                  <td className="py-3.5 px-3 font-mono text-xs text-zinc-600">{(item.noDymo || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800 font-semibold">{(item.lokasi || '-').toUpperCase()}</td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800">{(item.user || '-').toUpperCase()}</td>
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
                        onClick={() => deleteInventory(item.firebaseKey)}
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
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 5 : 6} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA INVENTARIS DI FIREBASE. KLIK &quot;TAMBAH BARANG&quot; DI ATAS.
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
            {isEditMode ? 'EDIT DATA INVENTARIS' : 'TAMBAH DATA BARANG INVENTARIS'}
          </h3>
          <SearchableDropdown
            label="KODE"
            value={kode}
            onChange={setKode}
            options={getUniqueInventarisFields('kode')}
            placeholder="PILIH ATAU KETIK KODE"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono"
          />
          <SearchableDropdown
            label="BARANG (NAMA)"
            value={name}
            onChange={setName}
            options={getUniqueInventarisFields('name')}
            placeholder="PILIH ATAU KETIK NAMA BARANG"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase"
          />
          <SearchableDropdown
            label="NO DYMO"
            value={noDymo}
            onChange={setNoDymo}
            options={getUniqueInventarisFields('noDymo')}
            placeholder="PILIH ATAU KETIK NO DYMO"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono"
          />
          <SearchableDropdown
            label="LOKASI (DIVISI)"
            value={lokasi}
            onChange={setLokasi}
            options={getUniqueDivisions(lokasi)}
            placeholder="PILIH ATAU KETIK LOKASI/DIVISI"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase"
          />
          <SearchableDropdown
            label="USER (PEMAKAI)"
            value={user}
            onChange={setUser}
            options={getUniqueUsersList()}
            placeholder="PILIH ATAU KETIK NAMA USER"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase"
          />
          <div className="flex justify-end space-x-3 pt-2">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer"
            >
              BATAL
            </button>
            <button
              onClick={saveInventory}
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
