import React, { useEffect, useMemo, useState } from 'react';
import { BatteryCharging, Plus, UsersRound, Settings2, Pencil, Trash2, Check, X } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { formatDateDisplay, todayIso, downloadXls, downloadCsv, printHtmlPdf } from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agt', 'sep', 'okt', 'nov', 'des'];
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];

function getBateraiList(item) {
  if (!item) return [];
  if (Array.isArray(item.pergantianBateraiList)) return item.pergantianBateraiList.filter(Boolean);
  return item.pergantianBaterai ? [item.pergantianBaterai] : [];
}

export default function UpsTab() {
  const {
    upsData,
    currentUser,
    currentUserRole,
    matchGlobal,
    canManage,
    getUniqueInventarisDymoList,
    setActiveTableCount,
  } = useApp();

  const [filterTahun, setFilterTahun] = useState(() => new Date().getFullYear().toString());

  // Main Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [kodeInventaris, setKodeInventaris] = useState('');
  const [tahun, setTahun] = useState(() => new Date().getFullYear().toString());
  const [lokasi, setLokasi] = useState('');
  const [pengguna, setPengguna] = useState('');
  const [divisi, setDivisi] = useState('');
  const [lokasiTerakhir, setLokasiTerakhir] = useState('');
  const [pergantianBaterai, setPergantianBaterai] = useState(() => todayIso());

  // Baterai History Modal
  const [bateraiModal, setBateraiModal] = useState(false);
  const [selectedBateraiKey, setSelectedBateraiKey] = useState(null);
  const [bateraiList, setBateraiList] = useState([]);
  const [bateraiEditIndex, setBateraiEditIndex] = useState(null);
  const [bateraiEditValue, setBateraiEditValue] = useState('');
  const [bateraiNewValue, setBateraiNewValue] = useState(() => todayIso());

  const sortedData = useMemo(() => {
    const list = [];
    for (const [key, item] of Object.entries(upsData)) {
      if (!matchGlobal(item, ['kodeInventaris', 'tahun', 'lokasi', 'pengguna', 'divisi', 'lokasiTerakhir', 'createdBy'])) continue;
      list.push({ firebaseKey: key, ...item });
    }
    list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return list;
  }, [upsData, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(sortedData.length);
  }, [sortedData.length, setActiveTableCount]);

  const selectedBateraiItem = useMemo(() => {
    if (!selectedBateraiKey || !upsData[selectedBateraiKey]) return {};
    return { firebaseKey: selectedBateraiKey, ...upsData[selectedBateraiKey] };
  }, [selectedBateraiKey, upsData]);

  const getUpsMonthValue = (item, m) => {
    const yr = filterTahun.toString();
    if (item['months_' + yr]) {
      const val = item['months_' + yr][m];
      if (val !== undefined && val !== null) return String(val).trim();
    }
    if (item.months) {
      const val = item.months[m];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        const itemYr = (item.tahun || '').toString();
        if (!itemYr || itemYr === yr) return String(val).trim();
      }
    }
    return '';
  };

  const updateUpsMonthText = (key, monthKey, val) => {
    if (currentUserRole === 'MANAJEMEN') return;
    const yr = filterTahun.toString();
    const cleaned = (val || '').trim().toUpperCase();
    db.ref('upsData/' + key)
      .child('months_' + yr)
      .update({ [monthKey]: cleaned })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setKodeInventaris('');
    setTahun(new Date().getFullYear().toString());
    setLokasi('');
    setPengguna('');
    setDivisi('');
    setLokasiTerakhir('');
    setPergantianBaterai(todayIso());
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setKodeInventaris(item.kodeInventaris || '');
    setTahun(item.tahun || new Date().getFullYear().toString());
    setLokasi(item.lokasi || '');
    setPengguna(item.pengguna || '');
    setDivisi(item.divisi || '');
    setLokasiTerakhir(item.lokasiTerakhir || '');
    setPergantianBaterai(item.pergantianBaterai || todayIso());
    setModalOpen(true);
  };

  const saveUps = () => {
    if (!kodeInventaris) {
      alert('KODE INVENTARIS WAJIB DIISI!');
      return;
    }
    const dbRef = db.ref('upsData');
    let promise;
    if (isEditMode && editKey) {
      const existingItem = upsData[editKey] || {};
      const list = Array.isArray(existingItem.pergantianBateraiList)
        ? [...existingItem.pergantianBateraiList]
        : existingItem.pergantianBaterai
        ? [existingItem.pergantianBaterai]
        : [];
      if (pergantianBaterai && !list.includes(pergantianBaterai)) list.push(pergantianBaterai);
      promise = dbRef.child(editKey).update({
        kodeInventaris: (kodeInventaris || '').toUpperCase(),
        tahun: (tahun || '').toUpperCase(),
        lokasi: (lokasi || '-').toUpperCase(),
        pengguna: (pengguna || '-').toUpperCase(),
        divisi: (divisi || '-').toUpperCase(),
        lokasiTerakhir: (lokasiTerakhir || '-').toUpperCase(),
        pergantianBaterai: pergantianBaterai || '',
        pergantianBateraiList: list,
        updatedAt: Date.now(),
      });
    } else {
      const list = pergantianBaterai ? [pergantianBaterai] : [];
      promise = dbRef.push({
        kodeInventaris: (kodeInventaris || '').toUpperCase(),
        tahun: (tahun || '').toUpperCase(),
        lokasi: (lokasi || '-').toUpperCase(),
        pengguna: (pengguna || '-').toUpperCase(),
        divisi: (divisi || '-').toUpperCase(),
        lokasiTerakhir: (lokasiTerakhir || '-').toUpperCase(),
        pergantianBaterai: pergantianBaterai || '',
        pergantianBateraiList: list,
        createdBy: currentUser || 'ADMIN',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteUps = (key) => {
    if (window.confirm('HAPUS DATA LAPORAN UPS INI?')) {
      db.ref('upsData/' + key).remove();
    }
  };

  // Baterai manager
  const openBateraiManager = (item) => {
    if (!canManage()) return;
    setSelectedBateraiKey(item.firebaseKey);
    setBateraiList([...getBateraiList(item)]);
    setBateraiEditIndex(null);
    setBateraiEditValue('');
    setBateraiNewValue(todayIso());
    setBateraiModal(true);
  };

  const persistBateraiList = (nextList) => {
    if (!selectedBateraiKey) return;
    const list = [...nextList].filter(Boolean).sort((a, b) => a.localeCompare(b));
    setBateraiList(list);
    db.ref('upsData/' + selectedBateraiKey)
      .update({
        pergantianBateraiList: list,
        pergantianBaterai: list.length > 0 ? list[list.length - 1] : '',
        updatedAt: Date.now(),
      })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const saveEditBaterai = () => {
    if (!bateraiEditValue) { alert('TANGGAL WAJIB DIISI!'); return; }
    if (bateraiList.some((d, i) => d === bateraiEditValue && i !== bateraiEditIndex)) {
      alert('TANGGAL INI SUDAH ADA DI RIWAYAT!');
      return;
    }
    const next = [...bateraiList];
    next[bateraiEditIndex] = bateraiEditValue;
    setBateraiEditIndex(null);
    setBateraiEditValue('');
    persistBateraiList(next);
  };

  const deleteBaterai = (i) => {
    const tgl = formatDateDisplay(bateraiList[i]);
    if (!window.confirm(`HAPUS RIWAYAT PERGANTIAN BATERAI TANGGAL ${tgl}?`)) return;
    const next = bateraiList.filter((_, idx) => idx !== i);
    setBateraiEditIndex(null);
    persistBateraiList(next);
  };

  const addBaterai = () => {
    if (!bateraiNewValue) { alert('TANGGAL WAJIB DIISI!'); return; }
    if (bateraiList.includes(bateraiNewValue)) {
      alert('TANGGAL INI SUDAH ADA DI RIWAYAT!');
      return;
    }
    persistBateraiList([...bateraiList, bateraiNewValue]);
  };

  const exportTable = (type) => {
    if (sortedData.length === 0) {
      alert('TIDAK ADA DATA UPS UNTUK DIEXPORT!');
      return;
    }
    const selectedYear = (filterTahun || new Date().getFullYear()).toString();
    const title = `LAPORAN DATA UPS TAHUN ${selectedYear}`;
    const buildBatHtml = (item) => {
      const list = getBateraiList(item);
      if (list.length === 0) return '-';
      return list
        .map((dt) => {
          const isYearMatch = (dt || '').startsWith(selectedYear);
          const style = isYearMatch
            ? 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#DBEAFE;border:1px solid #93C5FD;color:#1D4ED8;font-weight:700;'
            : 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#F4F4F5;border:1px solid #E4E4E7;color:#3F3F46;';
          return `<span style="${style}">${formatDateDisplay(dt)}</span>`;
        })
        .join(' ');
    };
    const head = `<tr><th>NO</th><th>KODE INVENTARIS</th><th>TAHUN</th><th>LOKASI</th><th>PENGGUNA</th><th>DIVISI</th><th>LOKASI TERAKHIR</th><th>PERGANTIAN BATERAI</th>${MONTH_NAMES.map((m) => `<th>${m}</th>`).join('')}</tr>`;
    const rows = () =>
      sortedData
        .map(
          (item, idx) =>
            `<tr><td>${idx + 1}</td><td>${(item.kodeInventaris || '-').toUpperCase()}</td><td>${(item.tahun || '-').toUpperCase()}</td><td>${(item.lokasi || '-').toUpperCase()}</td><td>${(item.pengguna || '-').toUpperCase()}</td><td>${(item.divisi || '-').toUpperCase()}</td><td>${(item.lokasiTerakhir || '-').toUpperCase()}</td><td>${buildBatHtml(item)}</td>${MONTHS.map(
              (m) => {
                const val = getUpsMonthValue(item, m);
                return `<td>${val ? val.toUpperCase() : '-'}</td>`;
              }
            ).join('')}</tr>`
        )
        .join('');

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table { border-collapse: collapse; font-family: sans-serif; font-size: 11px; } th, td { border: 1px solid #000000; padding: 6px; text-align: center; vertical-align: middle; } th { background-color: #f0f0f0; font-weight: bold; font-size: 13px; } .legend{font-size:10px;font-weight:bold;margin:0 0 8px 0;color:#1D4ED8;} .legend .box{display:inline-block;width:11px;height:11px;background:#DBEAFE;border:1px solid #93C5FD;vertical-align:middle;margin-right:4px;}</style></head><body><h3>${title}</h3><p class="legend"><span class="box"></span>TANGGAL PERGANTIAN BATERAI TAHUN ${selectedYear}</p><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
      downloadXls(`laporan_ups_${selectedYear}_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'KODE INVENTARIS', 'TAHUN', 'LOKASI', 'PENGGUNA', 'DIVISI', 'LOKASI TERAKHIR', 'PERGANTIAN BATERAI', ...MONTH_NAMES];
      const csv = [header.map((h) => `"${h}"`).join(',')];
      sortedData.forEach((item, idx) => {
        const batList = getBateraiList(item).map((d) => formatDateDisplay(d)).join(', ');
        const row = [
          idx + 1,
          `"${(item.kodeInventaris || '-').toUpperCase()}"`,
          `"${(item.tahun || '-').toUpperCase()}"`,
          `"${(item.lokasi || '-').toUpperCase()}"`,
          `"${(item.pengguna || '-').toUpperCase()}"`,
          `"${(item.divisi || '-').toUpperCase()}"`,
          `"${(item.lokasiTerakhir || '-').toUpperCase()}"`,
          `"${batList || '-'}"`,
          ...MONTHS.map((m) => {
            const val = getUpsMonthValue(item, m);
            return `"${val ? val.toUpperCase() : '-'}"`;
          }),
        ];
        csv.push(row.join(','));
      });
      downloadCsv(`laporan_ups_${selectedYear}_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      const style =
        'body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:4px;text-align:center;vertical-align:middle;} th{background:#eee;font-weight:bold;font-size:11px;} td{font-size:10px;} .legend{font-size:10px;font-weight:bold;margin:0 0 8px 0;color:#1D4ED8;} .legend .box{display:inline-block;width:11px;height:11px;background:#DBEAFE;border:1px solid #93C5FD;vertical-align:middle;margin-right:4px;} @media print { span{ -webkit-print-color-adjust: exact; print-color-adjust: exact; } }';
      printHtmlPdf(
        'LAPORAN DATA UPS',
        style,
        `<h2>${title}</h2><p class="legend"><span class="box"></span>TANGGAL PERGANTIAN BATERAI TAHUN ${selectedYear}</p><table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table>`,
        1000
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
            <BatteryCharging className="w-3 h-3 mr-1.5 text-blue-600" />
            LAPORAN UPS
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN DATA UPS</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN DAN MONITORING PERANGKAT UPS.</p>
        </div>
        <div className="flex items-center space-x-3">
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH DATA UPS
            </button>
          )}
          <ExportDropdown onExport={exportTable} />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl shadow-xs flex items-center justify-center gap-2 text-xs">
        <UsersRound className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="font-bold text-emerald-800 uppercase">
          DATA BERSAMA — SELURUH DATA UPS DAPAT DILIHAT &amp; DIKELOLA OLEH SEMUA AKUN.
        </span>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-zinc-100">
          <h3 className="text-base font-bold text-zinc-900">TABEL DATA UPS</h3>
          <div className="flex items-center space-x-2 bg-zinc-100 px-3 py-1.5 rounded-xl text-xs">
            <span className="font-semibold text-zinc-500 uppercase">TAHUN:</span>
            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="bg-transparent outline-none font-mono font-bold text-zinc-800 text-xs uppercase"
            >
              {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                <option key={yr} value={String(yr)}>{yr}</option>
              ))}
            </select>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {sortedData.length} DATA
          </span>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200">KODE INVENTARIS</th>
                <th className="py-3 px-3 border-r border-zinc-200">TAHUN</th>
                <th className="py-3 px-3 border-r border-zinc-200">LOKASI</th>
                <th className="py-3 px-3 border-r border-zinc-200">PENGGUNA</th>
                <th className="py-3 px-3 border-r border-zinc-200">DIVISI</th>
                <th className="py-3 px-3 border-r border-zinc-200">LOKASI TERAKHIR</th>
                <th className="py-3 px-3 border-r border-zinc-200">PERGANTIAN BATERAI</th>
                {MONTH_NAMES.map((m) => (
                  <th key={m} className="py-3 px-2 border-r border-zinc-200">{m}</th>
                ))}
                {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                  <th className="py-3 px-3 border-r border-zinc-200">AKUN</th>
                )}
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {sortedData.map((item, idx) => {
                const batList = getBateraiList(item);
                return (
                  <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                    <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-zinc-900">
                      {(item.kodeInventaris || '-').toUpperCase()}
                    </td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono">{(item.tahun || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200">{(item.lokasi || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.pengguna || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200">{(item.divisi || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200">{(item.lokasiTerakhir || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono">
                      <div className="flex items-center justify-center gap-2">
                        <div className="flex flex-col items-center gap-0.5">
                          {batList.map((dt, di) => (
                            <span
                              key={di}
                              className={`text-[11px] whitespace-nowrap px-1.5 py-0.5 rounded-md transition-colors ${
                                (dt || '').startsWith(filterTahun) ? 'bg-blue-100 text-blue-800 font-bold border border-blue-200' : ''
                              }`}
                            >
                              {formatDateDisplay(dt)}
                            </span>
                          ))}
                          {batList.length === 0 && <span className="text-zinc-400">-</span>}
                        </div>
                        {currentUserRole !== 'MANAJEMEN' && (
                          <button
                            onClick={() => openBateraiManager(item)}
                            className="relative shrink-0 w-7 h-7 grid place-items-center rounded-lg text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
                            title={`KELOLA RIWAYAT PERGANTIAN BATERAI (${batList.length})`}
                          >
                            <Settings2 className="w-3.5 h-3.5" />
                            {batList.length > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 grid place-items-center rounded-full bg-indigo-600 text-white text-[9px] font-bold leading-none">
                                {batList.length}
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                    {MONTHS.map((m) => {
                      const val = getUpsMonthValue(item, m);
                      return (
                        <td key={m} className="py-3 px-1 border-r border-zinc-200 text-center">
                          <input
                            type="text"
                            defaultValue={val}
                            key={`${item.firebaseKey}_${filterTahun}_${m}_${val}`}
                            onBlur={(e) => updateUpsMonthText(item.firebaseKey, m, e.target.value)}
                            readOnly={currentUserRole === 'MANAJEMEN'}
                            className={`w-12 text-center border border-zinc-200 rounded px-1 py-1 text-[11px] font-mono uppercase outline-none ${
                              currentUserRole === 'MANAJEMEN' ? 'bg-transparent text-zinc-800' : 'bg-zinc-50 focus:bg-white'
                            }`}
                            placeholder="-"
                          />
                        </td>
                      );
                    })}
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
                        <button onClick={() => deleteUps(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {sortedData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 20 : 21} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA LAPORAN UPS.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add/Edit UPS */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <h3 className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'EDIT DATA UPS' : 'TAMBAH DATA UPS'}
          </h3>
          <SearchableDropdown
            label="KODE INVENTARIS (NO DYMO)"
            value={kodeInventaris}
            onChange={setKodeInventaris}
            options={getUniqueInventarisDymoList(kodeInventaris)}
            onSelectItem={(item) => {
              setKodeInventaris(item.noDymo);
              setPengguna(item.user);
              setDivisi(item.divisi);
            }}
            placeholder="PILIH ATAU KETIK NO DYMO"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono font-bold"
            required
            renderOption={(item) => (
              <>
                <span className="font-mono font-bold">{item.noDymo}</span>
                <span className="text-[10px] text-zinc-500 font-sans">{`${item.user} (${item.divisi})`}</span>
              </>
            )}
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TAHUN</label>
            <input type="text" value={tahun} onChange={(e) => setTahun(e.target.value.toUpperCase())} placeholder="Cth. 2026" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold uppercase" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">LOKASI</label>
            <input type="text" value={lokasi} onChange={(e) => setLokasi(e.target.value.toUpperCase())} placeholder="Cth. LANTAI 1 / SERVER" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">PENGGUNA (PEMAKAI)</label>
            <input type="text" value={pengguna} onChange={(e) => setPengguna(e.target.value.toUpperCase())} placeholder="OTOMATIS DARI INVENTARIS" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">DIVISI</label>
            <input type="text" value={divisi} onChange={(e) => setDivisi(e.target.value.toUpperCase())} placeholder="OTOMATIS DARI INVENTARIS" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-bold" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">LOKASI TERAKHIR</label>
            <input type="text" value={lokasiTerakhir} onChange={(e) => setLokasiTerakhir(e.target.value.toUpperCase())} placeholder="Cth. RUANG IT / GUDANG" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">PERGANTIAN BATERAI</label>
            <input type="date" value={pergantianBaterai} onChange={(e) => setPergantianBaterai(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveUps} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Kelola Riwayat Baterai */}
      <Modal open={bateraiModal} onClose={() => setBateraiModal(false)}>
        <div className="flex flex-col max-h-[90vh]">
          <div className="px-6 pt-6 pb-3 border-b border-zinc-100 shrink-0">
            <div className="flex items-center gap-2">
              <span className="inline-grid place-items-center w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200">
                <BatteryCharging className="w-4 h-4 text-emerald-600" />
              </span>
              <div>
                <h3 className="text-base font-bold text-zinc-900">RIWAYAT PERGANTIAN BATERAI</h3>
                <p className="text-[11px] text-zinc-500 font-mono">
                  {(selectedBateraiItem.kodeInventaris || '-') + ' • ' + (selectedBateraiItem.pengguna || '-')}
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 py-4 space-y-2 overflow-y-auto flex-1 text-xs">
            {bateraiList.length === 0 && (
              <p className="text-center text-zinc-400 py-6">BELUM ADA RIWAYAT PERGANTIAN BATERAI.</p>
            )}
            {bateraiList.map((dt, i) => (
              <div
                key={i}
                className={`flex items-center gap-2 p-2.5 rounded-xl border ${
                  bateraiEditIndex === i ? 'bg-amber-50 border-amber-300' : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <span className="w-6 h-6 grid place-items-center rounded-md bg-white border border-zinc-200 font-bold text-[10px] shrink-0">
                  {i + 1}
                </span>
                {bateraiEditIndex !== i ? (
                  <span className="flex-1 font-mono font-bold text-zinc-800">{formatDateDisplay(dt)}</span>
                ) : (
                  <input
                    type="date"
                    value={bateraiEditValue}
                    onChange={(e) => setBateraiEditValue(e.target.value)}
                    className="flex-1 bg-white border border-amber-300 rounded-lg px-2 py-1.5 outline-none font-mono font-bold text-xs"
                  />
                )}
                <div className="flex items-center gap-1 shrink-0">
                  {bateraiEditIndex !== i ? (
                    <>
                      <button
                        onClick={() => { setBateraiEditIndex(i); setBateraiEditValue(dt || ''); }}
                        className="w-7 h-7 grid place-items-center rounded-md text-zinc-400 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                        title="EDIT"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteBaterai(i)}
                        className="w-7 h-7 grid place-items-center rounded-md text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="HAPUS"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={saveEditBaterai}
                        className="w-7 h-7 grid place-items-center rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                        title="SIMPAN"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setBateraiEditIndex(null)}
                        className="w-7 h-7 grid place-items-center rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
                        title="BATAL"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-3 mt-2 border-t border-zinc-100">
              <label className="block font-semibold text-zinc-600 mb-1.5">TAMBAH RIWAYAT BARU</label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={bateraiNewValue}
                  onChange={(e) => setBateraiNewValue(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none font-mono font-bold text-xs"
                />
                <button
                  onClick={addBaterai}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-bold transition cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> TAMBAH
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center gap-3 px-6 py-4 border-t border-zinc-100 bg-zinc-50/60 shrink-0 text-xs">
            <span className="text-zinc-500 font-semibold">TOTAL: {bateraiList.length} RIWAYAT</span>
            <button onClick={() => setBateraiModal(false)} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer">
              TUTUP
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
