import React, { useEffect, useMemo, useState } from 'react';
import { Wifi, Plus, UsersRound, ShoppingCart, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import {
  currentMonthIso,
  formatDateDisplay,
  formatRupiah,
  todayIso,
  downloadXls,
  downloadCsv,
  printHtmlPdf,
} from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';

const ORBIT_TYPES = ['ORBIT DOMESTIK', 'ORBIT INTERNASIONAL', 'XL DOMESTIK', 'XL INTERNASIONAL'];

function roundTerpakai(val) {
  if (val === null || val === undefined || isNaN(val)) return null;
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

function isOrbitPurchaseRow(item) {
  if (!item) return false;
  const beli = item.beliGb;
  const harga = item.harga;
  const beliOk = beli !== '' && beli !== null && beli !== undefined && !isNaN(beli) && Number(beli) > 0;
  const hargaOk = harga !== '' && harga !== null && harga !== undefined && !isNaN(harga) && Number(harga) > 0;
  return beliOk && hargaOk;
}

export default function OrbitTab() {
  const { orbitData, currentUser, currentUserRole, matchGlobal, setActiveTableCount } = useApp();

  const [orbitType, setOrbitType] = useState('ORBIT DOMESTIK');
  const [filterBulan, setFilterBulan] = useState(() => currentMonthIso());

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [orbitTanggal, setOrbitTanggal] = useState(() => todayIso());
  const [orbitBeliGb, setOrbitBeliGb] = useState('');
  const [orbitSisaGb, setOrbitSisaGb] = useState(0);
  const [orbitHarga, setOrbitHarga] = useState('');

  const referenceList = useMemo(() => {
    const list = [];
    for (const [key, item] of Object.entries(orbitData)) {
      const itemType = (item.type || 'ORBIT DOMESTIK').toUpperCase();
      if (itemType !== (orbitType || 'ORBIT DOMESTIK').toUpperCase()) continue;
      list.push({ firebaseKey: key, tanggal: (item.tanggal || '').trim(), sisaGb: item.sisaGb });
    }
    list.sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || ''));
    return list;
  }, [orbitData, orbitType]);

  const prevSisaMap = useMemo(() => {
    const map = {};
    referenceList.forEach((row, i) => {
      map[row.firebaseKey] = i > 0 ? referenceList[i - 1] : null;
    });
    return map;
  }, [referenceList]);

  const sortedOrbitData = useMemo(() => {
    return referenceList
      .filter((item) => {
        const full = orbitData[item.firebaseKey] || item;
        if (!matchGlobal(full, ['tanggal', 'beliGb', 'sisaGb', 'harga', 'createdBy'])) return false;
        if (!filterBulan) return true;
        const itemBulan = (full.bulan || '').trim();
        const itemTanggal = (item.tanggal || '').trim();
        const derivedBulan = itemTanggal ? itemTanggal.substring(0, 7) : itemBulan;
        return derivedBulan === filterBulan;
      })
      .map((item) => ({ firebaseKey: item.firebaseKey, ...(orbitData[item.firebaseKey] || {}) }));
  }, [referenceList, orbitData, filterBulan, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(sortedOrbitData.length);
  }, [sortedOrbitData.length, setActiveTableCount]);

  const calculateTerpakai = (index, list) => {
    if (!Array.isArray(list) || index < 0) return null;
    const curItem = list[index] || {};
    if (!curItem.firebaseKey || isOrbitPurchaseRow(curItem)) return null;
    const prev = prevSisaMap[curItem.firebaseKey] || null;
    if (!prev) return null;
    const prevRaw = prev.sisaGb;
    const curRaw = curItem.sisaGb;
    const prevValid = prevRaw !== '' && prevRaw !== null && prevRaw !== undefined && !isNaN(prevRaw);
    const curValid = curRaw !== '' && curRaw !== null && curRaw !== undefined && !isNaN(curRaw);
    if (!prevValid || !curValid) return null;
    return roundTerpakai(Number(prevRaw) - Number(curRaw));
  };

  const formatTerpakai = (index, list) => {
    const val = calculateTerpakai(index, list);
    return val === null ? '-' : String(val);
  };

  const isPrevBulanBeda = (index, list) => {
    const cur = (list || [])[index];
    if (!cur || !cur.tanggal) return false;
    const prev = prevSisaMap[cur.firebaseKey];
    if (!prev || !prev.tanggal) return false;
    return prev.tanggal.substring(0, 7) !== cur.tanggal.substring(0, 7);
  };

  const terpakaiRefInfo = (index, list) => {
    const cur = (list || [])[index];
    if (!cur) return '';
    const prev = prevSisaMap[cur.firebaseKey];
    if (!prev) return 'BELUM ADA DATA SEBELUMNYA PADA JENIS INI';
    return (
      `ACUAN: ${formatDateDisplay(prev.tanggal)} (${prev.sisaGb} GB)` +
      (isPrevBulanBeda(index, list) ? ' — DATA TERAKHIR BULAN SEBELUMNYA' : '')
    );
  };

  // Modal Preview calculations
  const orbitPrevEntry = useMemo(() => {
    if (!orbitTanggal) return null;
    const ref = referenceList.filter((r) => !(isEditMode && r.firebaseKey === editKey));
    let prev = null;
    ref.forEach((r) => {
      if (r.tanggal && r.tanggal < orbitTanggal) prev = r;
    });
    return prev;
  }, [orbitTanggal, referenceList, isEditMode, editKey]);

  const orbitPrevSisa =
    orbitPrevEntry && orbitPrevEntry.sisaGb !== '' && orbitPrevEntry.sisaGb !== null && !isNaN(orbitPrevEntry.sisaGb)
      ? Number(orbitPrevEntry.sisaGb)
      : null;
  const orbitPrevTanggal = orbitPrevEntry ? orbitPrevEntry.tanggal : '';
  const orbitPrevBulanBeda = Boolean(orbitPrevTanggal && orbitTanggal && orbitPrevTanggal.substring(0, 7) !== orbitTanggal.substring(0, 7));
  const isPurchaseInput = isOrbitPurchaseRow({ beliGb: orbitBeliGb, harga: orbitHarga });
  const orbitTerpakaiPreview = (() => {
    if (isPurchaseInput || orbitPrevSisa === null) return null;
    if (orbitSisaGb === '' || orbitSisaGb === null || orbitSisaGb === undefined || isNaN(orbitSisaGb)) return null;
    return roundTerpakai(orbitPrevSisa - Number(orbitSisaGb));
  })();

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setOrbitTanggal(todayIso());
    setOrbitBeliGb('');
    setOrbitSisaGb(0);
    setOrbitHarga('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setOrbitTanggal(item.tanggal || todayIso());
    setOrbitBeliGb(Number(item.beliGb) || '');
    setOrbitSisaGb(Number(item.sisaGb) || 0);
    setOrbitHarga(Number(item.harga) || '');
    setModalOpen(true);
  };

  const saveOrbit = () => {
    if (!orbitTanggal) {
      alert('TANGGAL WAJIB DIISI!');
      return;
    }
    const payload = {
      type: orbitType || 'ORBIT DOMESTIK',
      bulan: orbitTanggal.substring(0, 7),
      tanggal: orbitTanggal,
      beliGb: orbitBeliGb !== '' && orbitBeliGb !== null && !isNaN(orbitBeliGb) ? Number(orbitBeliGb) : '',
      sisaGb: Number(orbitSisaGb) || 0,
      harga: orbitHarga !== '' && orbitHarga !== null && !isNaN(orbitHarga) ? Number(orbitHarga) : '',
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('orbitData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteOrbit = (key) => {
    if (window.confirm('HAPUS DATA PEMAKAIAN ORBIT INI?')) {
      db.ref('orbitData/' + key).remove();
    }
  };

  const exportTable = (type) => {
    if (sortedOrbitData.length === 0) {
      alert('TIDAK ADA DATA ORBIT UNTUK DIEXPORT!');
      return;
    }
    const title = `PEMAKAIAN KUOTA - ${orbitType}${filterBulan ? ` (${filterBulan})` : ''}`;
    const head =
      '<tr><th>NO</th><th>TANGGAL, BULAN &amp; TAHUN</th><th>PEMBELIAN KUOTA (GB)</th><th>SISA KUOTA (GB)</th><th>KUOTA TERPAKAI (GB)</th><th>HARGA (RP)</th></tr>';
    const legend = '<p class="legend"><span class="sw"></span> ADA PEMBELIAN KUOTA</p>';
    const buildRows = () =>
      sortedOrbitData
        .map((item, idx) => {
          const isBeli = isOrbitPurchaseRow(item);
          const terpakai = formatTerpakai(idx, sortedOrbitData);
          const beli = item.beliGb !== '' && item.beliGb !== null && !isNaN(item.beliGb) && Number(item.beliGb) > 0 ? item.beliGb : '-';
          const sisa = item.sisaGb !== '' && item.sisaGb !== null && !isNaN(item.sisaGb) ? item.sisaGb : '-';
          const harga = item.harga !== '' && item.harga !== null && !isNaN(item.harga) && Number(item.harga) > 0 ? formatRupiah(item.harga) : '-';
          const terpakaiVal = calculateTerpakai(idx, sortedOrbitData);
          const lintasBulan = !isBeli && isPrevBulanBeda(idx, sortedOrbitData) ? ' &#10548;' : '';
          const bg = isBeli ? ' bgcolor="#FEF3C7"' : '';
          const rowCls = isBeli ? ' class="beli"' : '';
          const tdBeli = isBeli ? ' class="cBeli"' : '';
          const tdTerpakai = terpakaiVal === null ? ' class="cMuted"' : terpakaiVal < 0 ? ' class="cPlus"' : ' class="cPakai"';
          return `<tr${rowCls}${bg}><td${bg} class="cNo">${idx + 1}</td><td${bg} class="cTgl">${formatDateDisplay(item.tanggal)}${isBeli ? ' <span class="badge">BELI</span>' : ''}</td><td${bg}${tdBeli}>${beli}</td><td${bg} class="cSisa">${sisa}</td><td${bg}${tdTerpakai}>${terpakai}${lintasBulan}</td><td${bg}>${harga}</td></tr>`;
        })
        .join('');

    const style = `
      body { font-family: sans-serif; text-transform: uppercase; color:#18181b; }
      h2, h3 { margin:0 0 6px 0; }
      table { width:100%; border-collapse: collapse; font-size: 11px; }
      th, td { border: 1px solid #d4d4d8; padding: 6px; text-align: center; vertical-align: middle; }
      th { background-color: #f4f4f5; font-weight: bold; font-size: 12px; color:#27272a; }
      tr.beli td { background-color: #FEF3C7; }
      .cNo { font-weight: bold; } .cTgl { font-family: monospace; font-weight: bold; }
      .cBeli { font-family: monospace; font-weight: bold; color: #059669; }
      .cSisa { font-family: monospace; font-weight: bold; }
      .cPakai { font-family: monospace; font-weight: bold; color: #2563eb; }
      .cPlus { font-family: monospace; font-weight: bold; color: #059669; }
      .cMuted { font-family: monospace; color: #a1a1aa; }
      .badge { background:#FDE68A; border:1px solid #F59E0B; color:#78350F; font-size:9px; font-weight:bold; padding:1px 4px; border-radius:3px; }
      .legend { font-size:10px; font-weight:bold; color:#92400E; margin:0 0 8px 0; }
      .legend .sw { display:inline-block; width:10px; height:10px; background:#FDE68A; border:1px solid #F59E0B; vertical-align:middle; margin-right:4px; }
    `;

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>${style}</style></head><body><h3>${title}</h3>${legend}<table border="1"><thead>${head}</thead><tbody>${buildRows()}</tbody></table></body></html>`;
      downloadXls(`laporan_orbit_${orbitType.toLowerCase()}_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'TANGGAL, BULAN & TAHUN', 'PEMBELIAN KUOTA (GB)', 'SISA KUOTA (GB)', 'KUOTA TERPAKAI (GB)', 'HARGA (RP)', 'KETERANGAN'];
      const csv = [header.map((h) => `"${h}"`).join(',')];
      sortedOrbitData.forEach((item, idx) => {
        const isBeli = isOrbitPurchaseRow(item);
        const terpakai = formatTerpakai(idx, sortedOrbitData);
        const beli = item.beliGb !== '' && item.beliGb !== null && !isNaN(item.beliGb) && Number(item.beliGb) > 0 ? item.beliGb : '-';
        const sisa = item.sisaGb !== '' && item.sisaGb !== null && !isNaN(item.sisaGb) ? item.sisaGb : '-';
        const harga = item.harga !== '' && item.harga !== null && !isNaN(item.harga) && Number(item.harga) > 0 ? formatRupiah(item.harga) : '-';
        csv.push([`"${idx + 1}"`, `"${formatDateDisplay(item.tanggal)}"`, `"${beli}"`, `"${sisa}"`, `"${terpakai}"`, `"${harga}"`, `"${isBeli ? 'ADA PEMBELIAN KUOTA' : '-'}"`].join(','));
      });
      downloadCsv(`laporan_orbit_${orbitType.toLowerCase()}_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      printHtmlPdf(
        'LAPORAN PEMAKAIAN KUOTA MODEM',
        `${style} @media print { tr.beli td { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`,
        `<h2>${title}</h2>${legend}<table border="1"><thead>${head}</thead><tbody>${buildRows()}</tbody></table>`,
        950
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
            <Wifi className="w-3 h-3 mr-1.5 text-blue-600" />
            PEMAKAIAN KUOTA MODEM
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN PEMAKAIAN KUOTA INTERNET MODEM</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN DAN MONITORING KUOTA MODEM SETIAP BULAN.</p>
        </div>
        <div className="flex items-center space-x-3">
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH DATA ORBIT
            </button>
          )}
          <ExportDropdown onExport={exportTable} />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl shadow-xs flex items-center justify-center gap-2 text-xs">
        <UsersRound className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="font-bold text-emerald-800 uppercase">
          DATA BERSAMA — SELURUH DATA KUOTA MODEM DAPAT DILIHAT &amp; DIKELOLA OLEH SEMUA AKUN.
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 border-b border-zinc-200 pb-4">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {ORBIT_TYPES.map((t, i) => (
            <button
              key={t}
              onClick={() => setOrbitType(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                orbitType === t ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {i + 1}. {t}
            </button>
          ))}
        </div>
        <div className="flex items-center space-x-2 bg-zinc-100 px-3 py-1.5 rounded-xl text-xs">
          <span className="font-semibold text-zinc-500 uppercase">BULAN:</span>
          <input type="month" value={filterBulan} onChange={(e) => setFilterBulan(e.target.value)} className="bg-transparent outline-none font-mono font-bold text-zinc-800 text-xs" />
          <button onClick={() => setFilterBulan('')} className="text-zinc-400 hover:text-zinc-800 font-bold ml-1 text-xs px-1.5 py-0.5 bg-zinc-200 rounded cursor-pointer" title="RESET BULAN">
            SEMUA
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL PEMAKAIAN KUOTA - {orbitType}</h3>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-lg">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-200 border border-amber-400" />
              ADA PEMBELIAN KUOTA
            </span>
            <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
              MENAMPILKAN {sortedOrbitData.length} DATA
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200">TANGGAL, BULAN &amp; TAHUN</th>
                <th className="py-3 px-3 border-r border-zinc-200">PEMBELIAN KUOTA (GB)</th>
                <th className="py-3 px-3 border-r border-zinc-200">SISA KUOTA (GB)</th>
                <th className="py-3 px-3 border-r border-zinc-200">KUOTA TERPAKAI (GB)</th>
                <th className="py-3 px-3 border-r border-zinc-200">HARGA (RP)</th>
                {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                  <th className="py-3 px-3 border-r border-zinc-200">AKUN</th>
                )}
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {sortedOrbitData.map((item, idx) => {
                const isBeli = isOrbitPurchaseRow(item);
                const terpakaiVal = calculateTerpakai(idx, sortedOrbitData);
                const lintasBulan = isPrevBulanBeda(idx, sortedOrbitData) && !isBeli;
                return (
                  <tr
                    key={item.firebaseKey}
                    className={`transition ${isBeli ? 'bg-amber-50 hover:bg-amber-100/70 border-l-4 border-l-amber-400' : 'hover:bg-zinc-50/60'}`}
                  >
                    <td className="py-3 px-3 border-r border-zinc-200 font-bold text-center">{idx + 1}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold">
                      <span>{formatDateDisplay(item.tanggal)}</span>
                      {isBeli && (
                        <span className="ml-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-200/70 border border-amber-300 text-amber-900 text-[9px] font-extrabold align-middle" title="ADA PEMBELIAN KUOTA PADA TANGGAL INI">
                          <ShoppingCart className="w-2.5 h-2.5" />BELI
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-emerald-600">
                      {item.beliGb !== '' && item.beliGb !== null && item.beliGb !== undefined && !isNaN(item.beliGb) && Number(item.beliGb) > 0
                        ? item.beliGb
                        : '-'}
                    </td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold">
                      {item.sisaGb !== '' && item.sisaGb !== null && item.sisaGb !== undefined && !isNaN(item.sisaGb) ? item.sisaGb : '-'}
                    </td>
                    <td
                      className={`py-3 px-3 border-r border-zinc-200 font-mono font-bold ${
                        terpakaiVal === null ? 'text-zinc-400' : terpakaiVal < 0 ? 'text-emerald-600' : 'text-blue-600'
                      }`}
                      title={isBeli ? 'BARIS PEMBELIAN KUOTA — KUOTA TERPAKAI DIKOSONGKAN' : terpakaiRefInfo(idx, sortedOrbitData)}
                    >
                      {formatTerpakai(idx, sortedOrbitData) + (lintasBulan ? ' ⤴' : '')}
                    </td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono">
                      {item.harga !== '' && item.harga !== null && item.harga !== undefined && !isNaN(item.harga) && Number(item.harga) > 0
                        ? formatRupiah(item.harga)
                        : '-'}
                    </td>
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
                        <button onClick={() => deleteOrbit(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {sortedOrbitData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 8 : 9} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA PEMAKAIAN KUOTA ORBIT.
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
            {isEditMode ? 'EDIT DATA ORBIT' : 'TAMBAH DATA ORBIT'}
          </h3>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TANGGAL, BULAN &amp; TAHUN</label>
            <input type="date" value={orbitTanggal} onChange={(e) => setOrbitTanggal(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">PEMBELIAN KUOTA (GB)</label>
            <input type="number" value={orbitBeliGb} onChange={(e) => setOrbitBeliGb(e.target.value)} placeholder="50" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">SISA KUOTA (GB)</label>
            <input type="number" value={orbitSisaGb} onChange={(e) => setOrbitSisaGb(e.target.value)} placeholder="25" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <div className={`p-3 rounded-xl border ${orbitTerpakaiPreview === null ? 'bg-zinc-50 border-zinc-200' : 'bg-blue-50 border-blue-200'}`}>
            <div className="flex items-center justify-between">
              <span className={`font-bold uppercase ${orbitTerpakaiPreview === null ? 'text-zinc-500' : 'text-blue-800'}`}>
                KUOTA TERPAKAI (OTOMATIS)
              </span>
              <span className={`font-mono font-extrabold text-sm ${orbitTerpakaiPreview === null ? 'text-zinc-400' : 'text-blue-700'}`}>
                {orbitTerpakaiPreview === null ? '-' : orbitTerpakaiPreview}
              </span>
            </div>
            <p className={`text-[10px] mt-1 leading-relaxed ${orbitTerpakaiPreview === null ? 'text-zinc-400' : 'text-blue-600'}`}>
              {isPurchaseInput
                ? '*BARIS PEMBELIAN KUOTA — KUOTA TERPAKAI DIKOSONGKAN. DATA BERIKUTNYA AKAN DIHITUNG DARI SISA KUOTA BARIS INI.'
                : orbitPrevSisa === null
                ? '*BELUM ADA DATA SEBELUMNYA PADA JENIS INI. KUOTA TERPAKAI AKAN TAMPIL SETELAH ADA DATA BERIKUTNYA.'
                : (orbitPrevBulanBeda ? '*BEDA BULAN — ACUAN: DATA TERAKHIR BULAN SEBELUMNYA (' : '*ACUAN: SISA KUOTA SEBELUMNYA (') +
                  `${orbitPrevSisa} GB, ${formatDateDisplay(orbitPrevTanggal)}) - SISA KUOTA YANG DIINPUT = KUOTA TERPAKAI`}
            </p>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">HARGA (RP)</label>
            <input type="number" value={orbitHarga} onChange={(e) => setOrbitHarga(e.target.value)} placeholder="150000" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveOrbit} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
