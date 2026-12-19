import React, { useEffect, useMemo, useState } from 'react';
import { Droplets, Plus, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { formatBulanDisplay, downloadXls, downloadCsv, printHtmlPdf } from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

export default function AirTab() {
  const {
    airData,
    currentUser,
    currentUserRole,
    filterOperator,
    setFilterOperator,
    isCreatorActive,
    matchGlobal,
    getRegisteredOperators,
    setActiveTableCount,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [airBulan, setAirBulan] = useState('');
  const [airLokasi, setAirLokasi] = useState('');
  const [airMeterAwal, setAirMeterAwal] = useState(0);
  const [airMeterAkhir, setAirMeterAkhir] = useState(0);
  const [airBatasAman, setAirBatasAman] = useState(50);
  const [airBatasAwas, setAirBatasAwas] = useState(150);

  const sortedData = useMemo(() => {
    const role = (currentUserRole || '').toUpperCase();
    const user = (currentUser || '').toUpperCase();
    const list = [];
    for (const [key, item] of Object.entries(airData)) {
      if (!matchGlobal(item, ['bulan', 'lokasi', 'meterAwal', 'meterAkhir', 'keterangan', 'createdBy'])) continue;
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
    list.sort((a, b) => (a.bulan || '').localeCompare(b.bulan || ''));
    return list;
  }, [airData, currentUserRole, currentUser, filterOperator, isCreatorActive, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(sortedData.length);
  }, [sortedData.length, setActiveTableCount]);

  const uniqueLokasi = useMemo(() => {
    const locs = new Set();
    Object.values(airData).forEach((item) => {
      if (item.lokasi) locs.add(item.lokasi.toUpperCase());
    });
    const q = (airLokasi || '').toUpperCase();
    return Array.from(locs).filter((l) => l.includes(q));
  }, [airData, airLokasi]);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setAirBulan('');
    setAirLokasi('');
    const entries = Object.values(airData);
    let awal = 0;
    if (entries.length > 0) {
      const sorted = [...entries].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      awal = Number(sorted[0].meterAkhir) || 0;
    }
    setAirMeterAwal(awal);
    setAirMeterAkhir(awal);
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setAirBulan(item.bulan || '');
    setAirLokasi(item.lokasi || '');
    setAirMeterAwal(Number(item.meterAwal) || 0);
    setAirMeterAkhir(Number(item.meterAkhir) || 0);
    setModalOpen(true);
  };

  const saveAir = () => {
    if (!airBulan || !airLokasi) {
      alert('BULAN / TAHUN DAN LOKASI WAJIB DIISI!');
      return;
    }
    const pemakaian = Number(airMeterAkhir || 0) - Number(airMeterAwal || 0);
    const aman = Number(airBatasAman || 50);
    const awas = Number(airBatasAwas || 150);
    let autoKet = 'LEBIH';
    if (pemakaian < aman) autoKet = 'AMAN';
    else if (pemakaian > awas) autoKet = 'AWAS';

    const payload = {
      bulan: (airBulan || '').toUpperCase(),
      lokasi: (airLokasi || '').toUpperCase(),
      meterAwal: Number(airMeterAwal) || 0,
      meterAkhir: Number(airMeterAkhir) || 0,
      keterangan: autoKet,
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('airData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteAir = (key) => {
    if (window.confirm('HAPUS DATA AIR INI?')) {
      db.ref('airData/' + key).remove();
    }
  };

  const autoPreviewKet = (() => {
    const pemakaian = Number(airMeterAkhir || 0) - Number(airMeterAwal || 0);
    const aman = Number(airBatasAman || 50);
    const awas = Number(airBatasAwas || 150);
    if (pemakaian < aman) return 'AMAN';
    if (pemakaian > awas) return 'AWAS';
    return 'LEBIH';
  })();

  const exportTable = (type) => {
    if (sortedData.length === 0) {
      alert('TIDAK ADA DATA AIR UNTUK DIEXPORT!');
      return;
    }
    const showAkun = currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN';
    const title = 'LAPORAN PENGGUNAAN AIR';
    const head =
      '<tr><th>NO</th><th>BULAN / TAHUN</th><th>LOKASI</th><th>METER AWAL (M3)</th><th>METER AKHIR (M3)</th><th>PEMAKAIAN (M3)</th><th>KETERANGAN</th>' +
      (showAkun ? '<th>AKUN</th>' : '') +
      '</tr>';
    const rows = () =>
      sortedData
        .map((item, idx) => {
          const pakai = Number(item.meterAkhir || 0) - Number(item.meterAwal || 0);
          return `<tr><td>${idx + 1}</td><td>${formatBulanDisplay(item.bulan)}</td><td>${(item.lokasi || '-').toUpperCase()}</td><td>${item.meterAwal || 0}</td><td>${item.meterAkhir || 0}</td><td>${pakai}</td><td>${(item.keterangan || '-').toUpperCase()}</td>${showAkun ? `<td>${(item.createdBy || '-').toUpperCase()}</td>` : ''}</tr>`;
        })
        .join('');

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;vertical-align:middle;} th{background:#f0f0f0;font-weight:bold;font-size:13px;}</style></head><body><h3>${title}</h3><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
      downloadXls(`laporan_air_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'BULAN / TAHUN', 'LOKASI', 'METER AWAL (M3)', 'METER AKHIR (M3)', 'PEMAKAIAN (M3)', 'KETERANGAN'];
      if (showAkun) header.push('AKUN');
      const csv = [header.map((h) => `"${h}"`).join(',')];
      sortedData.forEach((item, idx) => {
        const pakai = Number(item.meterAkhir || 0) - Number(item.meterAwal || 0);
        const row = [
          `"${idx + 1}"`,
          `"${formatBulanDisplay(item.bulan)}"`,
          `"${(item.lokasi || '-').toUpperCase()}"`,
          `"${item.meterAwal || 0}"`,
          `"${item.meterAkhir || 0}"`,
          `"${pakai}"`,
          `"${(item.keterangan || '-').toUpperCase()}"`,
        ];
        if (showAkun) row.push(`"${(item.createdBy || '-').toUpperCase()}"`);
        csv.push(row.join(','));
      });
      downloadCsv(`laporan_air_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      const style =
        'body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:5px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:11px;} td{font-size:10px;}';
      printHtmlPdf(
        'LAPORAN PENGGUNAAN AIR',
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
            <Droplets className="w-3 h-3 mr-1.5 text-blue-600" />
            PENGGUNAAN AIR
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">UPDATE METERAN AIR BULANAN</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN DAN MONITORING PEMAKAIAN AIR SETIAP BULAN.</p>
        </div>
        <div className="flex items-center space-x-3">
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH DATA AIR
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
          <h3 className="text-base font-bold text-zinc-900">TABEL PENGGUNAAN AIR</h3>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {sortedData.length} DATA
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200">BULAN / TAHUN</th>
                <th className="py-3 px-3 border-r border-zinc-200">LOKASI</th>
                <th className="py-3 px-3 border-r border-zinc-200">METER AWAL (M3)</th>
                <th className="py-3 px-3 border-r border-zinc-200">METER AKHIR (M3)</th>
                <th className="py-3 px-3 border-r border-zinc-200">PEMAKAIAN (M3)</th>
                <th className="py-3 px-3 border-r border-zinc-200">KETERANGAN</th>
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
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold font-mono">{formatBulanDisplay(item.bulan)}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-semibold">{(item.lokasi || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono">{item.meterAwal || 0}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono">{item.meterAkhir || 0}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-blue-600">
                    {Number(item.meterAkhir || 0) - Number(item.meterAwal || 0)}
                  </td>
                  <td className="py-3 px-2 border-r border-zinc-200">{(item.keterangan || '-').toUpperCase()}</td>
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
                      <button onClick={() => deleteAir(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {sortedData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 8 : 9} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA PENGGUNAAN AIR.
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
            {isEditMode ? 'EDIT DATA AIR' : 'TAMBAH DATA AIR'}
          </h3>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">BULAN / TAHUN</label>
            <input type="month" value={airBulan} onChange={(e) => setAirBulan(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <SearchableDropdown
            label="LOKASI"
            value={airLokasi}
            onChange={setAirLokasi}
            options={uniqueLokasi}
            placeholder="KETIK ATAU PILIH LOKASI"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase"
            required
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">METER AWAL (M3)</label>
            <input
              type="number"
              value={airMeterAwal}
              onChange={(e) => setAirMeterAwal(Number(e.target.value))}
              readOnly={!isEditMode && sortedData.length > 0}
              className={`w-full border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none ${
                !isEditMode && sortedData.length > 0 ? 'bg-zinc-200/70 text-zinc-600 cursor-not-allowed' : 'bg-zinc-50'
              }`}
              required
            />
            {!isEditMode && sortedData.length > 0 && (
              <p className="text-[10px] text-zinc-400 mt-1">*OTOMATIS DIAMBIL DARI METER AKHIR SEBELUMNYA</p>
            )}
            {!isEditMode && sortedData.length === 0 && (
              <p className="text-[10px] text-emerald-600 mt-1">*SILAKAN ISI METER AWAL PERTAMA SECARA MANUAL</p>
            )}
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">METER AKHIR (M3)</label>
            <input
              type="number"
              value={airMeterAkhir}
              onChange={(e) => setAirMeterAkhir(Number(e.target.value))}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none"
              required
            />
          </div>
          {sortedData.length === 0 && (
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
              <p className="font-bold text-zinc-900 uppercase">ACUAN BATAS PEMAKAIAN</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-600 mb-1">BATAS AMAN (&lt;)</label>
                  <input type="number" value={airBatasAman} onChange={(e) => setAirBatasAman(Number(e.target.value))} className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-600 mb-1">BATAS AWAS (&gt;)</label>
                  <input type="number" value={airBatasAwas} onChange={(e) => setAirBatasAwas(Number(e.target.value))} className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 outline-none font-mono" />
                </div>
              </div>
            </div>
          )}
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">KETERANGAN (OTOMATIS BERDASARKAN BATAS)</label>
            <input
              type="text"
              value={autoPreviewKet}
              readOnly
              className="w-full bg-zinc-200/70 text-zinc-800 font-bold border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none cursor-not-allowed"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveAir} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
