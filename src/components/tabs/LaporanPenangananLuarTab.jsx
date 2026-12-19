import React, { useEffect, useMemo, useState } from 'react';
import { AlarmClock, Plus, Pencil, Trash2, UserCheck } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import {
  defaultMonthRange,
  formatDateDisplay,
  formatDivisiDisplay,
  todayIso,
  downloadXls,
  downloadCsv,
  printHtmlPdf,
} from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

export default function LaporanPenangananLuarTab() {
  const {
    laporanPenangananLuar,
    users,
    inventaris,
    penanganans,
    currentUser,
    currentUserRole,
    filterOperator,
    setFilterOperator,
    isCreatorActive,
    matchGlobal,
    canManage,
    getRegisteredOperators,
    getNamaUserByKode,
    setActiveTableCount,
  } = useApp();

  const initialRange = useMemo(() => defaultMonthRange(), []);
  const [filterDateStart, setFilterDateStart] = useState(initialRange.start);
  const [filterDateEnd, setFilterDateEnd] = useState(initialRange.end);

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [luarTglMasalah, setLuarTglMasalah] = useState(() => todayIso());
  const [luarJam, setLuarJam] = useState('');
  const [luarDivisi, setLuarDivisi] = useState('');
  const [luarKode, setLuarKode] = useState('');
  const [luarJenis, setLuarJenis] = useState('');
  const [luarKetMasalah, setLuarKetMasalah] = useState('');
  const [luarTglSolusi, setLuarTglSolusi] = useState(() => todayIso());
  const [luarKetSolusi, setLuarKetSolusi] = useState('');
  const [luarStatus, setLuarStatus] = useState('OK');

  const roleFilteredEntries = useMemo(() => {
    const role = (currentUserRole || '').toUpperCase();
    const user = (currentUser || '').toUpperCase();
    return Object.entries(laporanPenangananLuar).filter(([, item]) => {
      if (!isCreatorActive(item.createdBy)) return false;
      if (!matchGlobal(item, ['tglMasalah', 'jam', 'divisi', 'kode', 'jenis', 'keteranganMasalah', 'tglSolusi', 'keteranganSolusi', 'status', 'createdBy'])) return false;
      if (role === 'OPERATOR') {
        if (item.createdBy && item.createdBy.toUpperCase() !== user) return false;
      } else if (role === 'MANAJEMEN' || role === 'ADMIN') {
        if (filterOperator && filterOperator !== 'ALL') {
          if (!item.createdBy || item.createdBy.toUpperCase() !== filterOperator.toUpperCase()) return false;
        }
      }
      return true;
    });
  }, [laporanPenangananLuar, currentUserRole, currentUser, filterOperator, isCreatorActive, matchGlobal]);

  const sortedData = useMemo(() => {
    return roleFilteredEntries
      .filter(([, item]) => {
        if (!item.tglMasalah) return true;
        if (filterDateStart && item.tglMasalah < filterDateStart) return false;
        if (filterDateEnd && item.tglMasalah > filterDateEnd) return false;
        return true;
      })
      .sort((a, b) => (a[1].tglMasalah || '').localeCompare(b[1].tglMasalah || ''))
      .map(([firebaseKey, val]) => ({ firebaseKey, ...val }));
  }, [roleFilteredEntries, filterDateStart, filterDateEnd]);

  useEffect(() => {
    setActiveTableCount(sortedData.length);
  }, [sortedData.length, setActiveTableCount]);

  const resetDateFilter = () => {
    const r = defaultMonthRange();
    setFilterDateStart(r.start);
    setFilterDateEnd(r.end);
  };

  const pendingList = useMemo(() => {
    const role = (currentUserRole || '').toUpperCase();
    const user = (currentUser || '').toUpperCase();
    const resolvedKeterangan = new Set();
    Object.values(laporanPenangananLuar).forEach((item) => {
      if ((item.status || '').toUpperCase() === 'OK' && item.keteranganMasalah) {
        resolvedKeterangan.add(item.keteranganMasalah.trim().toUpperCase());
      }
    });
    const list = [];
    Object.entries(laporanPenangananLuar).forEach(([key, item]) => {
      const status = (item.status || '').toUpperCase();
      const ketMasalah = (item.keteranganMasalah || '').trim().toUpperCase();
      if (!isCreatorActive(item.createdBy)) return;
      if (role === 'OPERATOR') {
        if ((item.createdBy || '').trim().toUpperCase() !== user) return;
      } else if (role === 'MANAJEMEN' || role === 'ADMIN') {
        if (filterOperator && filterOperator !== 'ALL') {
          if ((item.createdBy || '').trim().toUpperCase() !== filterOperator.toUpperCase()) return;
        }
      }
      if (status === 'PENDING' && !resolvedKeterangan.has(ketMasalah)) {
        list.push({ firebaseKey: key, ...item });
      }
    });
    return list;
  }, [laporanPenangananLuar, currentUserRole, currentUser, filterOperator, isCreatorActive]);

  const reportDivisions = useMemo(() => {
    const divs = new Set();
    Object.values(users).forEach((u) => {
      if (u.divisi && u.divisi !== '-') divs.add(u.divisi.toUpperCase());
    });
    const q = (luarDivisi || '').toUpperCase();
    return Array.from(divs).filter((d) => d.includes(q));
  }, [users, luarDivisi]);

  const reportCodesWithUser = useMemo(() => {
    const selectedDivisi = (luarDivisi || '').trim().toUpperCase();
    const q = (luarKode || '').trim().toUpperCase();
    const unique = [];
    const seen = new Set();
    Object.values(users).forEach((u) => {
      if (u.kode && u.kode !== '-') {
        const uDiv = (u.divisi || '').trim().toUpperCase();
        const uKode = u.kode.toUpperCase();
        const uNama = (u.namaUser || '-').toUpperCase();
        if ((!selectedDivisi || uDiv === selectedDivisi) && (!q || uKode.includes(q)) && !seen.has(uKode)) {
          seen.add(uKode);
          unique.push({ kode: uKode, divisi: uDiv, namaUser: uNama });
        }
      }
    });
    return unique;
  }, [users, luarDivisi, luarKode]);

  const reportJenisList = useMemo(() => {
    const jenis = new Set();
    Object.values(inventaris).forEach((inv) => {
      if (inv.kode && inv.kode !== '-') jenis.add(inv.kode.toUpperCase());
    });
    Object.values(penanganans).forEach((p) => {
      if (p.kodeJenis) jenis.add(p.kodeJenis.toUpperCase());
    });
    const q = (luarJenis || '').toUpperCase();
    return Array.from(jenis).filter((j) => j.includes(q));
  }, [inventaris, penanganans, luarJenis]);

  const resetForm = () => {
    const today = todayIso();
    setIsEditMode(false);
    setEditKey(null);
    setLuarTglMasalah(today);
    setLuarJam('');
    setLuarDivisi('');
    setLuarKode('');
    setLuarJenis('');
    setLuarKetMasalah('');
    setLuarTglSolusi(today);
    setLuarKetSolusi('');
    setLuarStatus('OK');
  };

  const openAdd = () => {
    if (!canManage()) return;
    resetForm();
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setLuarTglMasalah(item.tglMasalah || '');
    setLuarJam(item.jam || '');
    setLuarDivisi(item.divisi || '');
    setLuarKode(item.kode || '');
    setLuarJenis(item.jenis || '');
    setLuarKetMasalah(item.keteranganMasalah || '');
    setLuarTglSolusi(item.tglSolusi || '');
    setLuarKetSolusi(item.keteranganSolusi || '');
    setLuarStatus(item.status || 'PENDING');
    setModalOpen(true);
  };

  const applyPending = (key) => {
    if (!key) return;
    const item = laporanPenangananLuar[key];
    if (!item) return;
    setLuarTglMasalah(item.tglMasalah || todayIso());
    setLuarJam(item.jam || '');
    setLuarDivisi(item.divisi || '');
    setLuarKode(item.kode || '');
    setLuarJenis(item.jenis || '');
    setLuarKetMasalah(item.keteranganMasalah || '');
    setLuarTglSolusi(todayIso());
    setLuarKetSolusi('');
    setLuarStatus('OK');
    setEditKey(null);
    setIsEditMode(false);
  };

  const saveLaporan = () => {
    const newKetMasalah = (luarKetMasalah || '').trim().toUpperCase();
    const dbRef = db.ref('laporanPenangananLuar');
    const payload = {
      tglMasalah: luarTglMasalah || '',
      jam: (luarJam || '').toUpperCase(),
      divisi: (luarDivisi || '-').toUpperCase(),
      kode: (luarKode || '-').toUpperCase(),
      jenis: (luarJenis || '').toUpperCase(),
      keteranganMasalah: newKetMasalah,
      tglSolusi: luarTglSolusi || '',
      keteranganSolusi: (luarKetSolusi || '-').toUpperCase(),
      status: (luarStatus || 'PENDING').toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => closeModal())
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteLaporan = (key) => {
    if (window.confirm('HAPUS LAPORAN PENANGANAN DILUAR JAM KERJA INI DARI FIREBASE?')) {
      db.ref('laporanPenangananLuar/' + key).remove();
    }
  };

  const exportTable = (type) => {
    if (sortedData.length === 0) {
      alert('TIDAK ADA DATA UNTUK DIEXPORT!');
      return;
    }
    if (type === 'xls') {
      let html =
        '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table { border-collapse: collapse; font-family: sans-serif; font-size: 11px; } th, td { border: 1px solid #000000; padding: 6px; text-align: center; vertical-align: middle; } th { background-color: #f0f0f0; font-weight: bold; font-size: 13px; }</style></head><body>';
      html += '<h3>LAPORAN PENANGANAN DILUAR JAM KERJA</h3><table border="1"><thead>';
      html += '<tr><th colspan="7">MASALAH</th><th colspan="2">SOLUSI</th><th rowspan="2">STATUS</th></tr>';
      html += '<tr><th>NO</th><th>TGL</th><th>JAM</th><th>DIVISI</th><th>KODE USER</th><th>JENIS</th><th>KETERANGAN</th><th>TGL</th><th>KETERANGAN</th></tr></thead><tbody>';
      sortedData.forEach((item, idx) => {
        html += `<tr><td>${idx + 1}</td><td>${formatDateDisplay(item.tglMasalah)}</td><td>${(item.jam || '-').toUpperCase()}</td><td>${formatDivisiDisplay(item.divisi)}</td><td>${(item.kode || '-').toUpperCase()}</td><td>${(item.jenis || '-').toUpperCase()}</td><td>${(item.keteranganMasalah || '-').toUpperCase()}</td><td>${formatDateDisplay(item.tglSolusi)}</td><td>${(item.keteranganSolusi || '-').toUpperCase()}</td><td style="font-weight:bold;">${(item.status || 'PENDING').toUpperCase()}</td></tr>`;
      });
      html += '</tbody></table></body></html>';
      downloadXls(`laporan_penanganan_luar_jam_kerja_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const csv = [
        '"MASALAH","","","","","","","SOLUSI","","STATUS"',
        '"NO","TGL","JAM","DIVISI","KODE USER","JENIS","KETERANGAN","TGL","KETERANGAN",""',
      ];
      sortedData.forEach((item, idx) => {
        csv.push(
          [
            `"${idx + 1}"`,
            `"${formatDateDisplay(item.tglMasalah)}"`,
            `"${(item.jam || '-').toUpperCase()}"`,
            `"${formatDivisiDisplay(item.divisi)}"`,
            `"${(item.kode || '-').toUpperCase()}"`,
            `"${(item.jenis || '-').toUpperCase()}"`,
            `"${(item.keteranganMasalah || '-').toUpperCase()}"`,
            `"${formatDateDisplay(item.tglSolusi)}"`,
            `"${(item.keteranganSolusi || '-').toUpperCase()}"`,
            `"${(item.status || 'PENDING').toUpperCase()}"`,
          ].join(',')
        );
      });
      downloadCsv(`laporan_penanganan_luar_jam_kerja_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      const style =
        'body{font-family:sans-serif;font-size:11px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:6px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:13px;} td{font-size:11px;}';
      let html = '<h2>LAPORAN PENANGANAN DILUAR JAM KERJA (MASALAH &amp; SOLUSI)</h2><table border="1"><thead>';
      html += '<tr><th colspan="7">MASALAH</th><th colspan="2">SOLUSI</th><th rowspan="2">STATUS</th></tr>';
      html += '<tr><th>NO</th><th>TGL</th><th>JAM</th><th>DIVISI</th><th>KODE USER</th><th>JENIS</th><th>KETERANGAN</th><th>TGL</th><th>KETERANGAN</th></tr></thead><tbody>';
      sortedData.forEach((item, idx) => {
        html += `<tr><td>${idx + 1}</td><td>${formatDateDisplay(item.tglMasalah)}</td><td>${(item.jam || '-').toUpperCase()}</td><td>${formatDivisiDisplay(item.divisi)}</td><td>${(item.kode || '-').toUpperCase()}</td><td>${(item.jenis || '-').toUpperCase()}</td><td>${(item.keteranganMasalah || '-').toUpperCase()}</td><td>${formatDateDisplay(item.tglSolusi)}</td><td>${(item.keteranganSolusi || '-').toUpperCase()}</td><td style="font-weight:bold;">${(item.status || 'PENDING').toUpperCase()}</td></tr>`;
      });
      html += '</tbody></table>';
      printHtmlPdf('LAPORAN PENANGANAN DILUAR JAM KERJA', style, html, 900);
    }
  };

  const namaByKode = getNamaUserByKode(luarKode);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 mb-2">
            <AlarmClock className="w-3 h-3 mr-1.5 text-amber-600" />
            DILUAR JAM KERJA
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN PENANGANAN DILUAR JAM KERJA</h1>
          <p className="text-sm text-zinc-500 mt-0.5">REKAPITULASI MASALAH DAN SOLUSI YANG DITANGANI DI LUAR JAM KERJA.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2 bg-zinc-100 px-3 py-1.5 rounded-xl text-xs">
            <span className="font-semibold text-zinc-500">DARI:</span>
            <input type="date" value={filterDateStart} onChange={(e) => setFilterDateStart(e.target.value)} className="bg-transparent outline-none font-mono text-xs font-bold text-zinc-800" />
            <span className="font-semibold text-zinc-500">S/D:</span>
            <input type="date" value={filterDateEnd} onChange={(e) => setFilterDateEnd(e.target.value)} className="bg-transparent outline-none font-mono text-xs font-bold text-zinc-800" />
            <button onClick={resetDateFilter} className="text-zinc-400 hover:text-zinc-800 font-bold ml-1 text-xs px-1.5 py-0.5 bg-zinc-200 rounded cursor-pointer" title="RESET BULAN INI">
              RESET
            </button>
          </div>
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-3.5 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              TAMBAH LAPORAN
            </button>
          )}
          <ExportDropdown onExport={exportTable} />
        </div>
      </div>

      {(currentUserRole === 'MANAJEMEN' || currentUserRole === 'ADMIN') && (
        <div className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-xs flex items-center justify-center space-x-3 text-xs">
          <span className="font-semibold text-zinc-500 uppercase">FILTER AKUN OPERATOR:</span>
          <select
            value={filterOperator}
            onChange={(e) => setFilterOperator(e.target.value)}
            className="bg-zinc-100 border border-zinc-200 rounded-xl px-4 py-2 font-bold text-zinc-800 outline-none uppercase"
          >
            <option value="ALL">SEMUA OPERATOR</option>
            {getRegisteredOperators().map((op) => (
              <option key={op} value={op}>{op}</option>
            ))}
          </select>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL LAPORAN MASALAH &amp; SOLUSI (LUAR JAM KERJA)</h3>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {sortedData.length} DARI {roleFilteredEntries.length} DATA
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th colSpan={7} className="py-3 px-2 border-r border-zinc-200 uppercase text-center tracking-wide font-extrabold">MASALAH</th>
                <th colSpan={2} className="py-3 px-2 border-r border-zinc-200 uppercase text-center tracking-wide font-extrabold">SOLUSI</th>
                <th rowSpan={2} className="py-3 px-2 uppercase align-middle text-center tracking-wide font-extrabold text-[13px]">STATUS</th>
                {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                  <th rowSpan={2} className="py-3 px-2 uppercase align-middle text-center tracking-wide font-extrabold text-[13px]">AKUN</th>
                )}
                {currentUserRole !== 'MANAJEMEN' && (
                  <th rowSpan={2} className="py-3 px-2 uppercase align-middle text-right no-export tracking-wide font-extrabold text-[13px]">AKSI</th>
                )}
              </tr>
              <tr className="bg-zinc-50 text-zinc-800 font-bold text-[12px] border-b border-zinc-200 text-center">
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">NO</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">TGL</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">JAM</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">DIVISI</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">KODE USER</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">JENIS</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">KETERANGAN</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">TGL</th>
                <th className="py-2.5 px-2 border-r border-zinc-200 font-bold text-[12px]">KETERANGAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs align-middle">
              {sortedData.map((item, idx) => (
                <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3 px-2 border-r border-zinc-200 font-bold text-center align-middle text-[11px]">{idx + 1}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-medium text-center align-middle text-[11px]">{formatDateDisplay(item.tglMasalah)}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-mono font-medium text-center align-middle text-[11px]">{(item.jam || '-').toUpperCase()}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-medium text-center align-middle text-[11px]">{formatDivisiDisplay(item.divisi)}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-mono font-medium text-center align-middle text-[11px]">{(item.kode || '-').toUpperCase()}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-medium text-center align-middle text-[11px]">{(item.jenis || '-').toUpperCase()}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-normal text-center align-middle text-[11px] max-w-xs truncate">{(item.keteranganMasalah || '-').toUpperCase()}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-medium text-center align-middle text-[11px]">{formatDateDisplay(item.tglSolusi)}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 font-normal text-center align-middle text-[11px] max-w-xs truncate">{(item.keteranganSolusi || '-').toUpperCase()}</td>
                  <td className={`py-3 px-2 text-center align-middle font-semibold text-[11px] ${item.status === 'OK' ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {(item.status || 'PENDING').toUpperCase()}
                  </td>
                  {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                    <td className="py-3 px-2 text-center align-middle font-semibold text-[11px] text-zinc-600">
                      {(item.createdBy || '-').toUpperCase()}
                    </td>
                  )}
                  {currentUserRole !== 'MANAJEMEN' && (
                    <td className="py-3 px-2 text-right space-x-1.5 whitespace-nowrap align-middle no-export">
                      <button onClick={() => openEdit(item.firebaseKey, item)} className="text-zinc-400 hover:text-amber-600 transition cursor-pointer" title="EDIT">
                        <Pencil className="w-4 h-4 inline" />
                      </button>
                      <button onClick={() => deleteLaporan(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {sortedData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'ADMIN' ? 12 : 11} className="py-12 text-center text-xs text-zinc-400">
                    TIDAK ADA DATA LAPORAN PENANGANAN DILUAR JAM KERJA PADA RENTANG TANGGAL TERSEBUT.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={closeModal} maxWidth="max-w-lg">
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center space-x-2">
            <AlarmClock className="w-5 h-5 text-amber-600" />
            <h3 className="text-lg font-bold text-zinc-900">
              {isEditMode ? 'EDIT LAPORAN DILUAR JAM KERJA' : 'TAMBAH LAPORAN DILUAR JAM KERJA'}
            </h3>
          </div>

          {!isEditMode && pendingList.length > 0 && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
              <label className="block font-bold text-amber-800 uppercase">
                PILIH DARI DATA PENANGANAN PENDING (OPSIONAL)
              </label>
              <select
                onChange={(e) => { applyPending(e.target.value); e.target.value = ''; }}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 outline-none font-bold text-amber-900 uppercase"
              >
                <option value="">-- PILIH LAPORAN PENDING --</option>
                {pendingList.map((item) => (
                  <option key={item.firebaseKey} value={item.firebaseKey}>
                    {`${item.tglMasalah} | ${item.divisi} | ${item.keteranganMasalah}${
                      currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN' ? ` [${item.createdBy || '-'}]` : ''
                    }`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
            <p className="font-bold text-zinc-900 uppercase">INFORMASI MASALAH</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-zinc-600 mb-1">TGL MASALAH</label>
                <input type="date" value={luarTglMasalah} onChange={(e) => setLuarTglMasalah(e.target.value)} className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none uppercase font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-zinc-600 mb-1">JAM</label>
                <input type="time" value={luarJam} onChange={(e) => setLuarJam(e.target.value)} className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none uppercase font-mono" />
              </div>
              <SearchableDropdown
                label="DIVISI"
                value={luarDivisi}
                onChange={(v) => { setLuarDivisi(v); setLuarKode(''); }}
                options={reportDivisions}
                placeholder="PILIH/KETIK DIVISI"
                inputClassName="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 pr-8 outline-none uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <SearchableDropdown
                  label="KODE USER"
                  value={luarKode}
                  onChange={setLuarKode}
                  options={reportCodesWithUser}
                  onSelectItem={(item) => setLuarKode(item.kode)}
                  placeholder="PILIH KODE USER"
                  inputClassName="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 pr-8 outline-none uppercase font-mono"
                  renderOption={(item) => (
                    <>
                      <span className="font-mono font-bold shrink-0">{item.kode}</span>
                      <span className="text-[10px] text-zinc-600 font-semibold text-right truncate">{item.namaUser || '-'}</span>
                    </>
                  )}
                />
                {namaByKode && (
                  <p className="mt-1 text-[10px] font-bold text-emerald-700 flex items-center gap-1 truncate">
                    <UserCheck className="w-3 h-3 shrink-0" />
                    <span>{namaByKode}</span>
                  </p>
                )}
              </div>
              <SearchableDropdown
                label="JENIS"
                value={luarJenis}
                onChange={setLuarJenis}
                options={reportJenisList}
                placeholder="PILIH JENIS"
                inputClassName="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 pr-8 outline-none uppercase font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-zinc-600 mb-1">KETERANGAN MASALAH</label>
              <textarea
                value={luarKetMasalah}
                onChange={(e) => setLuarKetMasalah(e.target.value)}
                rows={2}
                placeholder="Cth. SERVER DOWN DI LUAR JAM KERJA"
                className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none uppercase"
              />
            </div>
          </div>

          <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
            <p className="font-bold text-zinc-900 uppercase">INFORMASI SOLUSI</p>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">TGL SOLUSI</label>
              <input type="date" value={luarTglSolusi} onChange={(e) => setLuarTglSolusi(e.target.value)} className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none uppercase font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">KETERANGAN SOLUSI</label>
              <textarea
                value={luarKetSolusi}
                onChange={(e) => setLuarKetSolusi(e.target.value)}
                rows={2}
                placeholder="Cth. DILAKUKAN RESTART SERVER REMOTE..."
                className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-zinc-600 mb-1">STATUS</label>
            <select value={luarStatus} onChange={(e) => setLuarStatus(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 outline-none font-bold">
              <option value="PENDING">PENDING</option>
              <option value="OK">OK</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={closeModal} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveLaporan} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
