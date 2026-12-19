import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, Plus, Pencil, Trash2, KeyRound } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { ACCESS_GROUPS, ALL_ACCESS_KEYS, LAPORAN_MENU_KEYS } from '../../constants/modules';
import { sha256Hex } from '../../utils/helpers';
import Modal from '../common/Modal';

const LAPORAN_ACCESS_CHECKBOXES = [
  { val: 'penanganan', label: 'PENANGANAN' },
  { val: 'penangananLuar', label: 'PENANGANAN DILUAR JAM KERJA' },
  { val: 'pembelian', label: 'PEMBELIAN INVENTARIS' },
  { val: 'backup', label: 'BACKUP DATA' },
  { val: 'maintance', label: 'MAINTANCE KOMPUTER' },
  { val: 'air', label: 'AIR' },
  { val: 'gps', label: 'GPS' },
  { val: 'orbit', label: 'KUOTA MODEM' },
  { val: 'ups', label: 'UPS' },
  { val: 'sparepart', label: 'SPAREPART KOMPUTER' },
  { val: 'cctv', label: 'HISTORY CCTV' },
  { val: 'inv_history', label: 'HISTORY INVENTARIS' },
];

export default function ManageUsersTab() {
  const {
    systemUsers,
    setSystemUsers,
    roleAccess,
    setRoleAccess,
    accessList,
    matchGlobal,
    globalQuery,
    ensureActiveSession,
    setActiveTableCount,
    laporanPenanganans,
    laporanPenangananLuar,
    pembelianData,
    maintanceData,
    airData,
    gpsData,
    orbitData,
    upsData,
    sparepartData,
    aparData,
  } = useApp();

  const [accessRoleTab, setAccessRoleTab] = useState('HRD');
  const accessRoles = ['IT', 'HRD', 'OPS', 'KADIV'];

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [sysUsername, setSysUsername] = useState('');
  const [sysPassword, setSysPassword] = useState('');
  const [sysRole, setSysRole] = useState('IT');
  const [sysStatus, setSysStatus] = useState('AKTIF');
  const [sysLaporanAccess, setSysLaporanAccess] = useState([...LAPORAN_MENU_KEYS]);

  const filteredSystemUsers = useMemo(() => {
    const list = [];
    for (const key of Object.keys(systemUsers || {})) {
      const u = systemUsers[key] || {};
      if (!matchGlobal(u, ['username', 'role', 'status'])) continue;
      list.push({ firebaseKey: key, ...u });
    }
    list.sort((a, b) => (a.username || '').localeCompare(b.username || ''));
    return list;
  }, [systemUsers, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(filteredSystemUsers.length);
  }, [filteredSystemUsers.length, setActiveTableCount]);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setSysUsername('');
    setSysPassword('');
    setSysRole('IT');
    setSysStatus('AKTIF');
    setSysLaporanAccess([...LAPORAN_MENU_KEYS]);
    setModalOpen(true);
  };

  const openEdit = (key, usr) => {
    setIsEditMode(true);
    setEditKey(key);
    setSysUsername(usr.username || '');
    setSysPassword('');
    setSysRole(usr.role || 'IT');
    setSysStatus((usr.status || 'AKTIF').toUpperCase());
    setSysLaporanAccess(usr.laporanAccess || [...LAPORAN_MENU_KEYS]);
    setModalOpen(true);
  };

  const saveSystemUser = async () => {
    if (!sysUsername) {
      alert('USERNAME WAJIB DIISI!');
      return;
    }
    if (!isEditMode && !sysPassword) {
      alert('PASSWORD WAJIB DIISI!');
      return;
    }
    const payload = {
      username: (sysUsername || '').trim().toUpperCase(),
      role: (sysRole || 'IT').toUpperCase(),
      status: (sysStatus || 'AKTIF').toUpperCase(),
      laporanAccess: sysLaporanAccess || [],
      updatedAt: Date.now(),
    };
    if (sysPassword) {
      const salt = [...crypto.getRandomValues(new Uint8Array(16))]
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      payload.password = await sha256Hex(salt + '|' + (sysPassword || '').trim().toUpperCase());
      payload.pwdSalt = salt;
    }
    const dbRef = db.ref('systemUsers');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });

    promise
      .then(() => {
        setModalOpen(false);
        setTimeout(() => ensureActiveSession(), 300);
      })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const toggleStatus = (key, usr) => {
    const current = (usr.status || 'AKTIF').toUpperCase();
    const next = current === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
    const nama = (usr.username || '').toUpperCase();
    const pesan =
      next === 'AKTIF'
        ? `AKTIFKAN KEMBALI AKUN "${nama}"?\n\nAKUN DAPAT LOGIN KEMBALI DAN SELURUH DATA LAPORANNYA AKAN DITAMPILKAN LAGI.`
        : `NON-AKTIFKAN AKUN "${nama}"?\n\nAKUN TIDAK DAPAT LOGIN, TIDAK DAPAT MENGELOLA DATA, DAN SELURUH DATA LAPORAN YANG PERNAH DIINPUT AKUN INI AKAN DISEMBUNYIKAN.`;
    if (!window.confirm(pesan)) return;
    db.ref('systemUsers/' + key)
      .update({ status: next, updatedAt: Date.now() })
      .then(() => setTimeout(() => ensureActiveSession(), 300))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteSystemUser = (key) => {
    const usr = systemUsers[key] || {};
    const nama = (usr.username || '').trim().toUpperCase();
    if (
      !window.confirm(
        `HAPUS AKUN "${nama}"?\n\nPERINGATAN: SELURUH DATA LAPORAN YANG PERNAH DIINPUT OLEH AKUN INI AKAN IKUT TERHAPUS PERMANEN DARI SEMUA MENU LAPORAN!`
      )
    ) {
      return;
    }
    const localMap = {
      laporanPenanganans,
      laporanPenangananLuar,
      pembelianData,
      maintanceData,
      airData,
      gpsData,
      orbitData,
      upsData,
      sparepartData,
      aparData,
    };
    const updates = {};
    let totalHapus = 0;
    Object.keys(localMap).forEach((node) => {
      const src = localMap[node] || {};
      Object.keys(src).forEach((k) => {
        const cb = (src[k].createdBy || '').trim().toUpperCase();
        if (nama && cb === nama) {
          updates[`${node}/${k}`] = null;
          totalHapus++;
        }
      });
    });
    const purge = Object.keys(updates).length > 0 ? db.ref().update(updates) : Promise.resolve();
    purge
      .then(() => db.ref('systemUsers/' + key).remove())
      .then(() => {
        setSystemUsers((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        alert(`AKUN "${nama}" BERHASIL DIHAPUS.\n${totalHapus} DATA LAPORAN TERKAIT IKUT DIHAPUS.`);
        setTimeout(() => ensureActiveSession(), 300);
      })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const accessChecked = (key) => accessList(accessRoleTab).includes(key);

  const toggleAccess = (key) => {
    if (key === 'dashboard') return;
    const role = accessRoleTab;
    const cur = accessList(role);
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
    setRoleAccess((prev) => ({ ...prev, [role]: { menus: next, updatedAt: Date.now() } }));
    db.ref('roleAccess/' + role)
      .set({ menus: next, updatedAt: Date.now() })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const setAllAccess = (val) => {
    const role = accessRoleTab;
    const next = val ? ALL_ACCESS_KEYS.slice() : [];
    setRoleAccess((prev) => ({ ...prev, [role]: { menus: next, updatedAt: Date.now() } }));
    db.ref('roleAccess/' + role)
      .set({ menus: next, updatedAt: Date.now() })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const resetAccess = () => {
    if (!window.confirm(`KEMBALIKAN HAK AKSES ROLE ${accessRoleTab} KE DEFAULT (SEMUA MENU AKTIF)?`)) return;
    setAllAccess(true);
  };

  return (
    <div className="space-y-6">
      {/* Table System Users */}
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-1">
              <ShieldAlert className="w-3 h-3 mr-1.5 text-amber-600" />
              ADMIN ACCESS ONLY
            </span>
            <h3 className="text-base font-bold text-zinc-900">MANAJEMEN AKUN PENGGUNA SISTEM</h3>
          </div>
          <button
            onClick={openAdd}
            className="inline-flex items-center justify-center px-3.5 py-2 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            TAMBAH AKUN
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed">
            <colgroup>
              <col className="w-[26%]" />
              <col className="w-[24%]" />
              <col className="w-[26%]" />
              <col className="w-[24%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                <th className="py-3 px-3 truncate">USERNAME</th>
                <th className="py-3 px-3 truncate">ROLE / HAK AKSES</th>
                <th className="py-3 px-3 truncate">STATUS AKUN</th>
                <th className="py-3 px-3 text-right truncate">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filteredSystemUsers.map((usr) => {
                const isAktif = (usr.status || 'AKTIF').toUpperCase() === 'AKTIF';
                return (
                  <tr key={usr.firebaseKey} className={`hover:bg-zinc-50/60 transition ${!isAktif ? 'opacity-60 bg-rose-50/40' : ''}`}>
                    <td className="py-3.5 px-3 font-semibold text-zinc-900 text-xs truncate">
                      {(usr.username || '-').toUpperCase()}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-zinc-600 truncate">
                      {(usr.role || 'IT').toUpperCase()}
                    </td>
                    <td className="py-3.5 px-3 text-xs truncate">
                      <button
                        onClick={() => toggleStatus(usr.firebaseKey, usr)}
                        title={isAktif ? 'KLIK UNTUK NON-AKTIFKAN' : 'KLIK UNTUK AKTIFKAN'}
                        className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full border font-bold cursor-pointer transition hover:shadow-xs ${
                          isAktif ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${isAktif ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                        <span>{isAktif ? 'AKTIF' : 'NON-AKTIF'}</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-3 text-right space-x-2 truncate">
                      <button
                        onClick={() => openEdit(usr.firebaseKey, usr)}
                        className="text-zinc-400 hover:text-amber-600 transition cursor-pointer"
                        title="EDIT"
                      >
                        <Pencil className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => deleteSystemUser(usr.firebaseKey)}
                        className="text-zinc-400 hover:text-rose-600 transition cursor-pointer"
                        title="HAPUS"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredSystemUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-xs text-zinc-400">
                    {globalQuery
                      ? `TIDAK ADA AKUN YANG COCOK DENGAN '${globalQuery}'.`
                      : 'BELUM ADA AKUN PENGGUNA SISTEM.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Access Panel */}
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-1">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 mb-1">
              <KeyRound className="w-3 h-3 mr-1.5 text-emerald-600" />
              HAK AKSES MENU
            </span>
            <h3 className="text-base font-bold text-zinc-900">KELOLA HAK AKSES MENU PER ROLE</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              ATUR MENU &amp; SUBMENU YANG BISA DIAKSES SETIAP ROLE. ADMIN SELALU AKSES PENUH, DASHBOARD SELALU AKTIF. PERUBAHAN TERSIMPAN OTOMATIS &amp; BERLAKU SAAT ITU JUGA.
            </p>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap">
            {accessList(accessRoleTab).length}/{ALL_ACCESS_KEYS.length} MENU
          </span>
        </div>

        <div className="flex flex-wrap gap-2 my-4">
          {accessRoles.map((r) => (
            <button
              key={r}
              onClick={() => setAccessRoleTab(r)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                accessRoleTab === r
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {ACCESS_GROUPS.map((g) => {
            const count = g.items.filter((it) => accessChecked(it.key)).length;
            return (
              <div key={g.group} className="rounded-2xl border border-zinc-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold tracking-wider text-zinc-700">{g.group}</span>
                  <span className="text-[10px] font-bold text-zinc-400">
                    {count}/{g.items.length}
                  </span>
                </div>
                <div className="p-2 space-y-0.5 max-h-56 overflow-y-auto">
                  {g.items.map((it) => {
                    const checked = accessChecked(it.key);
                    return (
                      <label
                        key={it.key}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer transition ${
                          checked ? 'bg-emerald-50/70' : 'hover:bg-zinc-50 opacity-70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAccess(it.key)}
                          disabled={it.key === 'dashboard'}
                          className="w-4 h-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 disabled:opacity-50 shrink-0"
                        />
                        <span className={`text-xs font-bold ${checked ? 'text-emerald-900' : 'text-zinc-500'}`}>
                          {it.label}
                        </span>
                        {it.key === 'dashboard' && (
                          <span className="ml-auto text-[9px] font-extrabold text-zinc-400">WAJIB</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            onClick={() => setAllAccess(true)}
            className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            PILIH SEMUA
          </button>
          <button
            onClick={() => setAllAccess(false)}
            className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            KOSONGKAN
          </button>
          <button
            onClick={resetAccess}
            className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            RESET DEFAULT
          </button>
          <span className="text-[11px] text-zinc-400 font-medium ml-auto">
            CENTANG = BOLEH DIAKSES • ROLE IT/HRD/OPS HANYA MELIHAT DATA MILIK SENDIRI.
          </span>
        </div>
      </div>

      {/* System User Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="flex flex-col max-h-[90vh]">
          <div className="px-6 pt-6 pb-3 border-b border-zinc-100 shrink-0">
            <h3 className="text-lg font-bold text-zinc-900">
              {isEditMode ? 'EDIT AKUN PENGGUNA' : 'TAMBAH AKUN PENGGUNA'}
            </h3>
          </div>
          <div className="space-y-4 text-xs overflow-y-auto px-6 py-5 flex-1">
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">USERNAME</label>
              <input
                type="text"
                value={sysUsername}
                onChange={(e) => setSysUsername(e.target.value.toUpperCase())}
                placeholder="Cth. IT1"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">PASSWORD</label>
              <input
                type="text"
                value={sysPassword}
                onChange={(e) => setSysPassword(e.target.value.toUpperCase())}
                placeholder="Cth. PASS123"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase"
                required={!isEditMode}
              />
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">ROLE</label>
              <select
                value={sysRole}
                onChange={(e) => setSysRole(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-bold"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="IT">IT</option>
                <option value="HRD">HRD</option>
                <option value="OPS">OPS</option>
                <option value="KADIV">KADIV</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">STATUS AKUN</label>
              <select
                value={sysStatus}
                onChange={(e) => setSysStatus(e.target.value)}
                className={`w-full border rounded-xl px-4 py-2.5 text-sm outline-none font-bold ${
                  sysStatus === 'AKTIF' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                <option value="AKTIF">AKTIF</option>
                <option value="NONAKTIF">NON-AKTIF</option>
              </select>
              <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
                *AKUN NON-AKTIF TIDAK DAPAT LOGIN, TIDAK DAPAT MENGELOLA DATA, DAN SELURUH DATA LAPORAN YANG PERNAH DIINPUT TIDAK AKAN DITAMPILKAN.
              </p>
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">HAK AKSES MENU LAPORAN</label>
              <div className="space-y-2 bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                {LAPORAN_ACCESS_CHECKBOXES.map((cb) => (
                  <label key={cb.val} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sysLaporanAccess.includes(cb.val)}
                      onChange={(e) => {
                        if (e.target.checked) setSysLaporanAccess((prev) => [...new Set([...prev, cb.val])]);
                        else setSysLaporanAccess((prev) => prev.filter((x) => x !== cb.val));
                      }}
                      className="rounded border-zinc-300 text-zinc-900 focus:ring-0"
                    />
                    <span className="font-medium text-zinc-700">{cb.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end space-x-3 px-6 py-4 border-t border-zinc-100 bg-zinc-50/60 shrink-0 text-xs">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-xl font-medium transition cursor-pointer"
            >
              BATAL
            </button>
            <button
              onClick={saveSystemUser}
              className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer"
            >
              {isEditMode ? 'PERBARUI AKUN' : 'SIMPAN AKUN'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
