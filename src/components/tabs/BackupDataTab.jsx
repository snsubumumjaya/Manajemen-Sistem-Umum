import React, { useEffect, useMemo, useState } from 'react';
import { HardDriveDownload, Plus, FolderOpen, Pencil, Trash2, ArrowLeft, DatabaseBackup } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { formatDateDisplay, todayIso, downloadXls, downloadCsv, printHtmlPdf } from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

export default function BackupDataTab() {
  const {
    backupUsers,
    backupDetail,
    users,
    currentUser,
    currentUserRole,
    backupView,
    setBackupView,
    matchGlobal,
    canManage,
    setActiveTableCount,
  } = useApp();

  const [backupLokasi, setBackupLokasi] = useState('JUANDA');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState({});
  const [selectedUserKey, setSelectedUserKey] = useState(null);

  // Modal User Backup
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [isUserEdit, setIsUserEdit] = useState(false);
  const [editUserKey, setEditUserKey] = useState(null);
  const [uLokasi, setULokasi] = useState('JUANDA');
  const [uKode, setUKode] = useState('');
  const [uDivisi, setUDivisi] = useState('');
  const [uNama, setUNama] = useState('');

  // Modal Detail Backup
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [isDetailEdit, setIsDetailEdit] = useState(false);
  const [editDetailKey, setEditDetailKey] = useState(null);
  const [dTanggal, setDTanggal] = useState(() => todayIso());
  const [dKapasitas, setDKapasitas] = useState('');

  const sortedBackupUsers = useMemo(() => {
    const q = (searchQuery || '').trim().toUpperCase();
    const list = [];
    for (const [key, item] of Object.entries(backupUsers)) {
      if (!matchGlobal(item, ['lokasi', 'kode', 'divisi', 'namaUser', 'createdBy'])) continue;
      if ((item.lokasi || 'JUANDA').toUpperCase() !== (backupLokasi || 'JUANDA').toUpperCase()) continue;
      if (q) {
        const hay = [item.kode, item.divisi, item.namaUser].map((v) => (v || '').toString().toUpperCase()).join(' ');
        if (!hay.includes(q)) continue;
      }
      list.push({ firebaseKey: key, ...item });
    }
    list.sort((a, b) => (a.kode || '').localeCompare(b.kode || ''));
    return list;
  }, [backupUsers, backupLokasi, searchQuery, matchGlobal]);

  const sortedBackupDetail = useMemo(() => {
    const list = [];
    for (const [key, item] of Object.entries(backupDetail)) {
      if (item.userKey !== selectedUserKey) continue;
      if (!matchGlobal(item, ['tanggal', 'kode', 'namaUser', 'kapasitas', 'createdBy'])) continue;
      list.push({ firebaseKey: key, ...item });
    }
    list.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));
    return list;
  }, [backupDetail, selectedUserKey, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(backupView === 'list' ? sortedBackupUsers.length : sortedBackupDetail.length);
  }, [backupView, sortedBackupUsers.length, sortedBackupDetail.length, setActiveTableCount]);

  const countBackupDetail = (userKey) => {
    let n = 0;
    Object.values(backupDetail).forEach((d) => {
      if (d.userKey === userKey) n++;
    });
    return n;
  };

  const backupKodeList = useMemo(() => {
    const list = [];
    const seen = new Set();
    Object.values(users).forEach((u) => {
      if (u.kode && u.kode !== '-') {
        const k = u.kode.toUpperCase();
        if (!seen.has(k)) {
          seen.add(k);
          list.push({ kode: k, divisi: (u.divisi || '-').toUpperCase(), namaUser: (u.namaUser || '-').toUpperCase() });
        }
      }
    });
    const q = (uKode || '').trim().toUpperCase();
    return q ? list.filter((i) => i.kode.includes(q)) : list;
  }, [users, uKode]);

  const openAddUser = () => {
    if (!canManage()) return;
    setIsUserEdit(false);
    setEditUserKey(null);
    setULokasi(backupLokasi || 'JUANDA');
    setUKode('');
    setUDivisi('');
    setUNama('');
    setUserModalOpen(true);
  };

  const openEditUser = (key, item) => {
    if (!canManage()) return;
    setIsUserEdit(true);
    setEditUserKey(key);
    setULokasi(item.lokasi || 'JUANDA');
    setUKode(item.kode || '');
    setUDivisi(item.divisi || '');
    setUNama(item.namaUser || '');
    setUserModalOpen(true);
  };

  const saveUser = () => {
    if (!uKode || !uNama) {
      alert('KODE DAN NAMA USER WAJIB DIISI!');
      return;
    }
    const payload = {
      lokasi: (uLokasi || 'JUANDA').toUpperCase(),
      kode: (uKode || '').toUpperCase(),
      divisi: (uDivisi || '-').toUpperCase(),
      namaUser: (uNama || '').toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('backupUsers');
    const promise =
      isUserEdit && editUserKey
        ? dbRef.child(editUserKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => {
        setBackupLokasi(payload.lokasi);
        setUserModalOpen(false);
      })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteUser = (key) => {
    if (!canManage()) return;
    const jml = countBackupDetail(key);
    if (!window.confirm(`HAPUS USER BACKUP INI?\n\n${jml} RIWAYAT DATA BACKUP MILIK USER INI AKAN IKUT TERHAPUS.`)) return;
    const updates = {};
    Object.keys(backupDetail).forEach((k) => {
      if (backupDetail[k].userKey === key) updates['backupDetail/' + k] = null;
    });
    updates['backupUsers/' + key] = null;
    db.ref().update(updates).catch((err) => alert('ERROR: ' + err.message));
  };

  const openDetailView = (item) => {
    setSelectedUser(item);
    setSelectedUserKey(item.firebaseKey);
    setBackupView('detail');
  };

  const openAddDetail = () => {
    if (!canManage()) return;
    setIsDetailEdit(false);
    setEditDetailKey(null);
    setDTanggal(todayIso());
    setDKapasitas('');
    setDetailModalOpen(true);
  };

  const openEditDetail = (key, item) => {
    if (!canManage()) return;
    setIsDetailEdit(true);
    setEditDetailKey(key);
    setDTanggal(item.tanggal || todayIso());
    setDKapasitas(item.kapasitas || '');
    setDetailModalOpen(true);
  };

  const saveDetail = () => {
    if (!dTanggal || !dKapasitas) {
      alert('TANGGAL DAN KAPASITAS DATA WAJIB DIISI!');
      return;
    }
    const u = selectedUser || {};
    const payload = {
      userKey: selectedUserKey,
      lokasi: (u.lokasi || backupLokasi || 'JUANDA').toUpperCase(),
      tanggal: dTanggal || '',
      kode: (u.kode || '-').toUpperCase(),
      namaUser: (u.namaUser || '-').toUpperCase(),
      divisi: (u.divisi || '-').toUpperCase(),
      kapasitas: (dKapasitas || '-').toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('backupDetail');
    const promise =
      isDetailEdit && editDetailKey
        ? dbRef.child(editDetailKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setDetailModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteDetail = (key) => {
    if (!canManage()) return;
    if (window.confirm('HAPUS RIWAYAT BACKUP INI?')) {
      db.ref('backupDetail/' + key).remove().catch((err) => alert('ERROR: ' + err.message));
    }
  };

  const exportBackupTable = (type) => {
    if (sortedBackupDetail.length === 0) {
      alert('TIDAK ADA DATA BACKUP UNTUK DIEXPORT!');
      return;
    }
    const u = selectedUser || {};
    const title = `LAPORAN BACKUP DATA - ${u.namaUser || '-'} (${u.lokasi || '-'})`;
    const head = '<tr><th>NO</th><th>TGL</th><th>KODE</th><th>NAMA USER</th><th>KAPASITAS DATA</th></tr>';
    const buildRows = () =>
      sortedBackupDetail
        .map(
          (item, idx) =>
            `<tr><td>${idx + 1}</td><td>${formatDateDisplay(item.tanggal)}</td><td>${(item.kode || '-').toUpperCase()}</td><td>${(item.namaUser || '-').toUpperCase()}</td><td>${(item.kapasitas || '-').toUpperCase()}</td></tr>`
        )
        .join('');

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;} th{background:#f0f0f0;font-weight:bold;}</style></head><body><h3>${title}</h3><table border="1"><thead>${head}</thead><tbody>${buildRows()}</tbody></table></body></html>`;
      downloadXls(`laporan_backup_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const csv = ['"NO","TGL","KODE","NAMA USER","KAPASITAS DATA"'];
      sortedBackupDetail.forEach((item, idx) => {
        csv.push(
          [
            `"${idx + 1}"`,
            `"${formatDateDisplay(item.tanggal)}"`,
            `"${(item.kode || '-').toUpperCase()}"`,
            `"${(item.namaUser || '-').toUpperCase()}"`,
            `"${(item.kapasitas || '-').toUpperCase()}"`,
          ].join(',')
        );
      });
      downloadCsv(`laporan_backup_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      const style =
        'body{font-family:sans-serif;font-size:11px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:6px;text-align:center;} th{background:#eee;font-weight:bold;}';
      printHtmlPdf(
        'LAPORAN BACKUP DATA',
        style,
        `<h2>${title}</h2><table border="1"><thead>${head}</thead><tbody>${buildRows()}</tbody></table>`,
        900
      );
    }
  };

  return (
    <div className="space-y-6">
      {backupView === 'list' ? (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
                <HardDriveDownload className="w-3 h-3 mr-1.5 text-indigo-600" />
                BACKUP DATA
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN BACKUP DATA</h1>
              <p className="text-sm text-zinc-500 mt-0.5">DAFTAR USER YANG DILAKUKAN BACKUP DATA PER LOKASI.</p>
            </div>
            {currentUserRole !== 'MANAJEMEN' && (
              <button
                onClick={openAddUser}
                className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                TAMBAH USER BACKUP
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
            {['JUANDA', 'MEIKO'].map((loc) => (
              <button
                key={loc}
                onClick={() => setBackupLokasi(loc)}
                className={`px-6 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs ${
                  backupLokasi === loc ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-base font-bold text-zinc-900">TABEL USER BACKUP - {backupLokasi}</h3>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="CARI KODE / USER / DIVISI..."
                  className="bg-zinc-100 border-none rounded-xl px-3 py-2 text-xs text-zinc-900 outline-none uppercase"
                />
                <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
                  MENAMPILKAN {sortedBackupUsers.length} DATA
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
                <thead>
                  <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                    <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                    <th className="py-3 px-3 border-r border-zinc-200">KODE</th>
                    <th className="py-3 px-3 border-r border-zinc-200">DIVISI</th>
                    <th className="py-3 px-3 border-r border-zinc-200">NAMA USER</th>
                    <th className="py-3 px-3 border-r border-zinc-200">TOTAL BACKUP</th>
                    <th className="py-3 px-3 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
                  {sortedBackupUsers.map((item, idx) => (
                    <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                      <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-zinc-900">{(item.kode || '-').toUpperCase()}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-semibold">{(item.divisi || '-').toUpperCase()}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.namaUser || '-').toUpperCase()}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-indigo-600">
                        {countBackupDetail(item.firebaseKey)} DATA
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => openDetailView(item)}
                          className="inline-flex items-center px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                          title="LIHAT & INPUT DATA BACKUP"
                        >
                          <FolderOpen className="w-3.5 h-3.5 mr-1" />
                          DATA BACKUP
                        </button>
                        {currentUserRole !== 'MANAJEMEN' && (
                          <>
                            <button onClick={() => openEditUser(item.firebaseKey, item)} className="text-zinc-400 hover:text-amber-600 transition cursor-pointer align-middle" title="EDIT">
                              <Pencil className="w-4 h-4 inline" />
                            </button>
                            <button onClick={() => deleteUser(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer align-middle" title="HAPUS">
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {sortedBackupUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs text-zinc-400">
                        BELUM ADA USER BACKUP DI LOKASI {backupLokasi}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <button
                onClick={() => setBackupView('list')}
                className="inline-flex items-center text-xs font-bold text-zinc-500 hover:text-zinc-900 mb-2 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                KEMBALI KE DAFTAR USER
              </button>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                DATA BACKUP — {selectedUser.namaUser || '-'}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-zinc-100 text-zinc-700 border border-zinc-200 font-mono">
                  KODE: {selectedUser.kode || '-'}
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-zinc-100 text-zinc-700 border border-zinc-200">
                  DIVISI: {selectedUser.divisi || '-'}
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  LOKASI: {selectedUser.lokasi || backupLokasi}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {currentUserRole !== 'MANAJEMEN' && (
                <button
                  onClick={openAddDetail}
                  className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  INPUT DATA BACKUP
                </button>
              )}
              <ExportDropdown onExport={exportBackupTable} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-zinc-900">RIWAYAT BACKUP DATA</h3>
              <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
                MENAMPILKAN {sortedBackupDetail.length} DATA
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
                <thead>
                  <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                    <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                    <th className="py-3 px-3 border-r border-zinc-200">TGL</th>
                    <th className="py-3 px-3 border-r border-zinc-200">KODE</th>
                    <th className="py-3 px-3 border-r border-zinc-200">NAMA USER</th>
                    <th className="py-3 px-3 border-r border-zinc-200">KAPASITAS DATA</th>
                    {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                      <th className="py-3 px-3 border-r border-zinc-200">AKUN</th>
                    )}
                    {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
                  {sortedBackupDetail.map((item, idx) => (
                    <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                      <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-mono font-medium">{formatDateDisplay(item.tanggal)}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-zinc-900">{(item.kode || '-').toUpperCase()}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.namaUser || '-').toUpperCase()}</td>
                      <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-indigo-600">{(item.kapasitas || '-').toUpperCase()}</td>
                      {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                        <td className="py-3 px-2 border-r border-zinc-200 font-semibold text-zinc-600">
                          {(item.createdBy || '-').toUpperCase()}
                        </td>
                      )}
                      {currentUserRole !== 'MANAJEMEN' && (
                        <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                          <button onClick={() => openEditDetail(item.firebaseKey, item)} className="text-zinc-400 hover:text-amber-600 transition cursor-pointer" title="EDIT">
                            <Pencil className="w-4 h-4 inline" />
                          </button>
                          <button onClick={() => deleteDetail(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {sortedBackupDetail.length === 0 && (
                    <tr>
                      <td colSpan={currentUserRole === 'MANAJEMEN' ? 5 : 6} className="py-12 text-center text-xs text-zinc-400">
                        BELUM ADA RIWAYAT BACKUP UNTUK USER INI. KLIK &quot;INPUT DATA BACKUP&quot;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal User Backup */}
      <Modal open={userModalOpen} onClose={() => setUserModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center space-x-2">
            <HardDriveDownload className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-zinc-900">
              {isUserEdit ? 'EDIT USER BACKUP' : 'TAMBAH USER BACKUP'}
            </h3>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">LOKASI</label>
            <select value={uLokasi} onChange={(e) => setULokasi(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-bold uppercase">
              <option value="JUANDA">JUANDA</option>
              <option value="MEIKO">MEIKO</option>
            </select>
          </div>
          <SearchableDropdown
            label="KODE (DARI DATA USER)"
            value={uKode}
            onChange={setUKode}
            options={backupKodeList}
            onSelectItem={(item) => {
              setUKode(item.kode);
              setUDivisi(item.divisi);
              setUNama(item.namaUser);
            }}
            placeholder="PILIH ATAU KETIK KODE USER"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono font-bold"
            required
            renderOption={(item) => (
              <>
                <span className="font-mono font-bold shrink-0">{item.kode}</span>
                <span className="text-[10px] text-zinc-600 font-semibold text-right truncate">{item.namaUser}</span>
              </>
            )}
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">DIVISI</label>
            <input
              type="text"
              value={uDivisi}
              onChange={(e) => setUDivisi(e.target.value.toUpperCase())}
              placeholder="OTOMATIS DARI KODE"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">NAMA USER</label>
            <input
              type="text"
              value={uNama}
              onChange={(e) => setUNama(e.target.value.toUpperCase())}
              placeholder="OTOMATIS DARI KODE"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium"
              required
            />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setUserModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveUser} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer">
              {isUserEdit ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Detail Backup */}
      <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center space-x-2">
            <DatabaseBackup className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-zinc-900">
              {isDetailEdit ? 'EDIT DATA BACKUP' : 'INPUT DATA BACKUP'}
            </h3>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200 space-y-1">
            <p className="font-bold text-indigo-900 uppercase">{selectedUser.namaUser || '-'}</p>
            <p className="text-[10px] text-indigo-700 font-semibold font-mono">
              KODE: {selectedUser.kode || '-'} | DIVISI: {selectedUser.divisi || '-'} | {selectedUser.lokasi || '-'}
            </p>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TGL</label>
            <input type="date" value={dTanggal} onChange={(e) => setDTanggal(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">KAPASITAS DATA</label>
            <input
              type="text"
              value={dKapasitas}
              onChange={(e) => setDKapasitas(e.target.value.toUpperCase())}
              placeholder="Cth. 250 GB / 1.5 TB / 800 MB"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-mono font-bold"
              required
            />
            <p className="text-[10px] text-zinc-400 mt-1">*TULIS LENGKAP DENGAN SATUAN (MB / GB / TB)</p>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setDetailModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveDetail} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer">
              {isDetailEdit ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
