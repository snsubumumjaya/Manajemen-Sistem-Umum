import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import SearchableDropdown from '../common/SearchableDropdown';
import { RowsPerPageDropdown, PaginationBar } from '../common/Pagination';

export default function DataUserTab() {
  const {
    users,
    currentUserRole,
    matchGlobal,
    globalQuery,
    searchTriggerNonce,
    getUniqueDivisions,
    setActiveTableCount,
  } = useApp();

  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [divisi, setDivisi] = useState('');
  const [kode, setKode] = useState('');
  const [pengguna, setPengguna] = useState('');
  const [namaUser, setNamaUser] = useState('');
  const [selectedUser, setSelectedUser] = useState({});

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTriggerNonce]);

  const filteredUsers = useMemo(() => {
    const q = (searchQuery || '').trim().toUpperCase();
    return Object.entries(users)
      .filter(([, u]) => {
        if (!matchGlobal(u, ['divisi', 'kode', 'pengguna', 'namaUser'])) return false;
        if (!q) return true;
        return (
          (u.divisi || '').toUpperCase().includes(q) ||
          (u.kode || '').toUpperCase().includes(q) ||
          (u.pengguna || '').toUpperCase().includes(q) ||
          (u.namaUser || '').toUpperCase().includes(q)
        );
      })
      .map(([firebaseKey, val]) => ({ firebaseKey, ...val }));
  }, [users, searchQuery, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(filteredUsers.length);
  }, [filteredUsers.length, setActiveTableCount]);

  const totalPages = Math.ceil(filteredUsers.length / rowsPerPage) || 1;
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setDivisi('');
    setKode('');
    setPengguna('');
    setNamaUser('');
    setModalOpen(true);
  };

  const openEdit = (key, user) => {
    setIsEditMode(true);
    setEditKey(key);
    setDivisi(user.divisi || '');
    setKode(user.kode || '');
    setPengguna(user.pengguna || '');
    setNamaUser(user.namaUser || '');
    setModalOpen(true);
  };

  const saveUser = () => {
    if (!namaUser) {
      alert('NAMA USER WAJIB DIISI!');
      return;
    }
    const payload = {
      divisi: (divisi || '-').toUpperCase(),
      kode: (kode || '-').toUpperCase(),
      pengguna: (pengguna || '-').toUpperCase(),
      namaUser: (namaUser || '').toUpperCase(),
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('users');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => {
        setModalOpen(false);
      })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteUser = (key) => {
    if (window.confirm('HAPUS DATA USER INI DARI FIREBASE?')) {
      db.ref('users/' + key).remove();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL DATA USER</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="CARI USER..."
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
                TAMBAH USER
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed">
            <colgroup>
              <col className="w-[24%]" />
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col className="w-[24%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                <th className="py-3 px-3 truncate">DIVISI</th>
                <th className="py-3 px-3 truncate">KODE</th>
                <th className="py-3 px-3 truncate">PENGGUNA</th>
                <th className="py-3 px-3 truncate">NAMA USER</th>
                <th className="py-3 px-3 text-right truncate">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {paginatedUsers.map((user) => (
                <tr key={user.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3.5 px-3 font-medium text-zinc-900 text-xs truncate">
                    {(user.divisi || '-').toUpperCase()}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs text-zinc-600 truncate">
                    {(user.kode || '-').toUpperCase()}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-zinc-800 truncate">
                    {(user.pengguna || '-').toUpperCase()}
                  </td>
                  <td className="py-3.5 px-3 font-medium text-zinc-900 text-sm truncate">
                    {(user.namaUser || '-').toUpperCase()}
                  </td>
                  <td className="py-3.5 px-3 text-right space-x-2 truncate">
                    <button
                      onClick={() => { setSelectedUser(user); setViewModalOpen(true); }}
                      className="text-zinc-400 hover:text-blue-600 transition cursor-pointer"
                      title="LIHAT"
                    >
                      <Eye className="w-4 h-4 inline" />
                    </button>
                    {currentUserRole !== 'MANAJEMEN' && (
                      <>
                        <button
                          onClick={() => openEdit(user.firebaseKey, user)}
                          className="text-zinc-400 hover:text-amber-600 transition cursor-pointer"
                          title="EDIT"
                        >
                          <Pencil className="w-4 h-4 inline" />
                        </button>
                        <button
                          onClick={() => deleteUser(user.firebaseKey)}
                          className="text-zinc-400 hover:text-rose-600 transition cursor-pointer"
                          title="HAPUS"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-zinc-400">
                    {globalQuery
                      ? `TIDAK ADA DATA USER YANG COCOK DENGAN "${globalQuery}".`
                      : 'BELUM ADA DATA USER DI FIREBASE. KLIK "TAMBAH USER" DI ATAS.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={filteredUsers.length}
          rowsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'EDIT DATA USER' : 'TAMBAH DATA USER'}
          </h3>
          <div className="space-y-4">
            <SearchableDropdown
              label="DIVISI"
              value={divisi}
              onChange={setDivisi}
              options={getUniqueDivisions(divisi)}
              placeholder="KETIK ATAU PILIH DIVISI..."
              showCheck={true}
            />
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">KODE</label>
              <input
                type="text"
                value={kode}
                onChange={(e) => setKode(e.target.value.toUpperCase())}
                placeholder="Cth. USR-001"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-zinc-500 text-zinc-900 uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">PENGGUNA</label>
              <input
                type="text"
                value={pengguna}
                onChange={(e) => setPengguna(e.target.value.toUpperCase())}
                placeholder="Cth. INTERNAL / EKSTERNAL"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-zinc-500 text-zinc-900 uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">NAMA USER</label>
              <input
                type="text"
                value={namaUser}
                onChange={(e) => setNamaUser(e.target.value.toUpperCase())}
                placeholder="Cth. BUDI SANTOSO"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-zinc-500 text-zinc-900 uppercase"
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
                onClick={saveUser}
                className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-sm font-medium transition cursor-pointer"
              >
                {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal open={viewModalOpen} onClose={() => setViewModalOpen(false)}>
        <div className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-zinc-900">DETAIL DATA USER</h3>
          <div className="space-y-3 bg-zinc-50 p-4 rounded-xl border border-zinc-200 text-xs">
            <div>
              <span className="text-zinc-400 font-semibold uppercase block">DIVISI</span>
              <span className="text-sm font-bold text-zinc-900">{selectedUser.divisi || '-'}</span>
            </div>
            <div>
              <span className="text-zinc-400 font-semibold uppercase block">KODE</span>
              <span className="text-sm font-bold text-zinc-900 font-mono">{selectedUser.kode || '-'}</span>
            </div>
            <div>
              <span className="text-zinc-400 font-semibold uppercase block">PENGGUNA</span>
              <span className="text-sm font-bold text-zinc-900">{selectedUser.pengguna || '-'}</span>
            </div>
            <div>
              <span className="text-zinc-400 font-semibold uppercase block">NAMA USER</span>
              <span className="text-sm font-bold text-zinc-900">{selectedUser.namaUser || '-'}</span>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={() => setViewModalOpen(false)}
              className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer"
            >
              TUTUP
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
