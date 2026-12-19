import React, { useEffect, useMemo, useState } from 'react';
import { Navigation, Plus, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import {
  defaultMonthRange,
  formatDateDisplay,
  todayIso,
  downloadXls,
  downloadCsv,
  printHtmlPdf,
} from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

export default function GpsTab() {
  const {
    gpsData,
    armadaData,
    currentUser,
    currentUserRole,
    filterOperator,
    setFilterOperator,
    isCreatorActive,
    matchGlobal,
    getRegisteredOperators,
    getUniqueArmadaDivisions,
    setActiveTableCount,
  } = useApp();

  const initialRange = useMemo(() => defaultMonthRange(), []);
  const [filterDateStart, setFilterDateStart] = useState(initialRange.start);
  const [filterDateEnd, setFilterDateEnd] = useState(initialRange.end);

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [gpsTanggal, setGpsTanggal] = useState(() => todayIso());
  const [gpsNopol, setGpsNopol] = useState('');
  const [gpsDivisi, setGpsDivisi] = useState('');
  const [gpsKeterangan, setGpsKeterangan] = useState('');
  const [gpsWaktu, setGpsWaktu] = useState('');
  const [gpsTindakan, setGpsTindakan] = useState('');

  const roleFilteredEntries = useMemo(() => {
    const role = (currentUserRole || '').toUpperCase();
    const user = (currentUser || '').toUpperCase();
    const list = [];
    for (const [key, item] of Object.entries(gpsData)) {
      if (!matchGlobal(item, ['tanggal', 'nopol', 'divisi', 'keterangan', 'waktu', 'tindakan', 'createdBy'])) continue;
      if (!isCreatorActive(item.createdBy)) continue;
      if (role === 'OPERATOR') {
        if (item.createdBy && item.createdBy.toUpperCase() !== user) continue;
      } else if (role === 'MANAJEMEN' || role === 'ADMIN') {
        if (filterOperator && filterOperator !== 'ALL') {
          if (!item.createdBy || item.createdBy.toUpperCase() !== filterOperator.toUpperCase()) continue;
        }
      }
      list.push({ firebaseKey: key, ...item });
    }
    return list;
  }, [gpsData, currentUserRole, currentUser, filterOperator, isCreatorActive, matchGlobal]);

  const sortedData = useMemo(() => {
    return roleFilteredEntries
      .filter((item) => {
        if (!item.tanggal) return true;
        if (filterDateStart && item.tanggal < filterDateStart) return false;
        if (filterDateEnd && item.tanggal > filterDateEnd) return false;
        return true;
      })
      .sort((a, b) => {
        if (!a.tanggal && !b.tanggal) return 0;
        if (!a.tanggal) return 1;
        if (!b.tanggal) return -1;
        return a.tanggal.localeCompare(b.tanggal);
      });
  }, [roleFilteredEntries, filterDateStart, filterDateEnd]);

  useEffect(() => {
    setActiveTableCount(sortedData.length);
  }, [sortedData.length, setActiveTableCount]);

  const resetDateFilter = () => {
    const r = defaultMonthRange();
    setFilterDateStart(r.start);
    setFilterDateEnd(r.end);
  };

  const filteredNopols = useMemo(() => {
    const nopols = new Set();
    const selectedDivisi = (gpsDivisi || '').trim().toUpperCase();
    Object.values(armadaData).forEach((item) => {
      const itemDiv = (item.divisi || '').trim().toUpperCase();
      if ((!selectedDivisi || itemDiv === selectedDivisi) && item.nopol) {
        nopols.add(item.nopol.toUpperCase());
      }
    });
    const q = (gpsNopol || '').toUpperCase();
    return Array.from(nopols).filter((n) => n.includes(q));
  }, [armadaData, gpsDivisi, gpsNopol]);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setGpsTanggal(todayIso());
    setGpsNopol('');
    setGpsDivisi('');
    setGpsKeterangan('');
    setGpsWaktu('');
    setGpsTindakan('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setGpsTanggal(item.tanggal || todayIso());
    setGpsNopol(item.nopol || '');
    setGpsDivisi(item.divisi || '');
    setGpsKeterangan(item.keterangan || '');
    setGpsWaktu(item.waktu || '');
    setGpsTindakan(item.tindakan || '');
    setModalOpen(true);
  };

  const saveGps = () => {
    if (!gpsNopol || !gpsKeterangan) {
      alert('NOPOL DAN KETERANGAN WAJIB DIISI!');
      return;
    }
    const payload = {
      tanggal: gpsTanggal || '',
      nopol: (gpsNopol || '').toUpperCase(),
      divisi: (gpsDivisi || '-').toUpperCase(),
      keterangan: (gpsKeterangan || '-').toUpperCase(),
      waktu: (gpsWaktu || '').toUpperCase(),
      tindakan: (gpsTindakan || '-').toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('gpsData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteGps = (key) => {
    if (window.confirm('HAPUS DATA LAPORAN GPS INI?')) {
      db.ref('gpsData/' + key).remove();
    }
  };

  const exportTable = (type) => {
    if (sortedData.length === 0) {
      alert('TIDAK ADA DATA GPS UNTUK DIEXPORT!');
      return;
    }
    const showAkun = currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN';
    const periode =
      filterDateStart || filterDateEnd
        ? ` (${formatDateDisplay(filterDateStart)} S/D ${formatDateDisplay(filterDateEnd)})`
        : '';
    const title = 'LAPORAN GPS' + periode;
    const head =
      '<tr><th>NO</th><th>TANGGAL</th><th>NOPOL</th><th>DIVISI</th><th>KETERANGAN</th><th>WAKTU</th><th>TINDAKAN</th>' +
      (showAkun ? '<th>AKUN</th>' : '') +
      '</tr>';
    const rows = () =>
      sortedData
        .map(
          (item, idx) =>
            `<tr><td>${idx + 1}</td><td>${formatDateDisplay(item.tanggal)}</td><td>${(item.nopol || '-').toUpperCase()}</td><td>${(item.divisi || '-').toUpperCase()}</td><td>${(item.keterangan || '-').toUpperCase()}</td><td>${(item.waktu || '-').toUpperCase()}</td><td>${(item.tindakan || '-').toUpperCase()}</td>${showAkun ? `<td>${(item.createdBy || '-').toUpperCase()}</td>` : ''}</tr>`
        )
        .join('');

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;vertical-align:middle;} th{background:#f0f0f0;font-weight:bold;font-size:13px;}</style></head><body><h3>${title}</h3><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
      downloadXls(`laporan_gps_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'TANGGAL', 'NOPOL', 'DIVISI', 'KETERANGAN', 'WAKTU', 'TINDAKAN'];
      if (showAkun) header.push('AKUN');
      const csv = [header.map((h) => `"${h}"`).join(',')];
      sortedData.forEach((item, idx) => {
        const row = [
          `"${idx + 1}"`,
          `"${formatDateDisplay(item.tanggal)}"`,
          `"${(item.nopol || '-').toUpperCase()}"`,
          `"${(item.divisi || '-').toUpperCase()}"`,
          `"${(item.keterangan || '-').toUpperCase()}"`,
          `"${(item.waktu || '-').toUpperCase()}"`,
          `"${(item.tindakan || '-').toUpperCase()}"`,
        ];
        if (showAkun) row.push(`"${(item.createdBy || '-').toUpperCase()}"`);
        csv.push(row.join(','));
      });
      downloadCsv(`laporan_gps_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      const style =
        'body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:5px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:11px;} td{font-size:10px;}';
      printHtmlPdf(
        'LAPORAN GPS',
        style,
        `<h2>${title}</h2><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table>`,
        1000
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
            <Navigation className="w-3 h-3 mr-1.5 text-blue-600" />
            LAPORAN GPS
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">MONITORING &amp; LAPORAN GPS</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN DAN KENDALA KENDARAAN BERDASARKAN GPS.</p>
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
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH LAPORAN GPS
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
          <h3 className="text-base font-bold text-zinc-900">TABEL LAPORAN GPS</h3>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {sortedData.length} DARI {roleFilteredEntries.length} DATA
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200">TANGGAL</th>
                <th className="py-3 px-3 border-r border-zinc-200">NOPOL</th>
                <th className="py-3 px-3 border-r border-zinc-200">DIVISI</th>
                <th className="py-3 px-3 border-r border-zinc-200">KETERANGAN</th>
                <th className="py-3 px-3 border-r border-zinc-200">WAKTU</th>
                <th className="py-3 px-3 border-r border-zinc-200">TINDAKAN</th>
                {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                  <th className="py-3 px-3 border-r border-zinc-200">AKUN</th>
                )}
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {sortedData.map((item, idx) => (
                <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold text-center">{idx + 1}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono font-medium">{formatDateDisplay(item.tanggal)}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-zinc-900">{(item.nopol || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-semibold">{(item.divisi || '-').toUpperCase()}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 max-w-xs truncate">{(item.keterangan || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono">{(item.waktu || '-').toUpperCase()}</td>
                  <td className="py-3 px-2 border-r border-zinc-200 max-w-xs truncate">{(item.tindakan || '-').toUpperCase()}</td>
                  {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                    <td className="py-3 px-2 border-r border-zinc-200 font-semibold text-zinc-600">
                      {(item.createdBy || '-').toUpperCase()}
                    </td>
                  )}
                  {currentUserRole !== 'MANAJEMEN' && (
                    <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <button onClick={() => openEdit(item.firebaseKey, item)} className="text-zinc-400 hover:text-amber-600 transition cursor-pointer" title="EDIT">
                        <Pencil className="w-4 h-4 inline" />
                      </button>
                      <button onClick={() => deleteGps(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {sortedData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 8 : 9} className="py-12 text-center text-xs text-zinc-400">
                    TIDAK ADA DATA LAPORAN GPS PADA RENTANG TANGGAL TERSEBUT.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <h3 className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'EDIT LAPORAN GPS' : 'TAMBAH LAPORAN GPS'}
          </h3>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TANGGAL</label>
            <input type="date" value={gpsTanggal} onChange={(e) => setGpsTanggal(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <SearchableDropdown
            label="DIVISI"
            value={gpsDivisi}
            onChange={(v) => { setGpsDivisi(v); setGpsNopol(''); }}
            options={getUniqueArmadaDivisions(gpsDivisi)}
            placeholder="PILIH ATAU KETIK DIVISI"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-bold"
            required
          />
          <SearchableDropdown
            label="NOPOL (KENDARAAN)"
            value={gpsNopol}
            onChange={setGpsNopol}
            options={filteredNopols}
            placeholder="PILIH ATAU KETIK NOPOL"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono font-bold"
            required
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">KETERANGAN</label>
            <textarea
              value={gpsKeterangan}
              onChange={(e) => setGpsKeterangan(e.target.value.toUpperCase())}
              rows={2}
              placeholder="Cth. GPS OFFLINE / TIDAK TERDETEKSI"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">WAKTU</label>
            <input type="time" value={gpsWaktu} onChange={(e) => setGpsWaktu(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TINDAKAN</label>
            <textarea
              value={gpsTindakan}
              onChange={(e) => setGpsTindakan(e.target.value.toUpperCase())}
              rows={2}
              placeholder="Cth. RESTART DEVICE GPS"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase"
              required
            />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveGps} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
