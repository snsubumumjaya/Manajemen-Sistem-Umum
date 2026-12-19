import React, { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import {
  Cpu,
  Upload,
  Trash2,
  Plus,
  UsersRound,
  Settings2,
  Pencil,
  UploadCloud,
  FileSpreadsheet,
  Palette,
  Check,
  X,
} from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { WARNA_PRESETS } from '../../constants/modules';
import { formatDateDisplay, todayIso, downloadXls, downloadCsv, printHtmlPdf } from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

function getSparepartHistoryList(item) {
  if (!item || !Array.isArray(item.historyList)) return [];
  return item.historyList.filter((d) => d && d.tanggal);
}

export default function SparepartTab() {
  const {
    sparepartData,
    currentUser,
    currentUserRole,
    matchGlobal,
    canManage,
    deleteAllData,
    getUniqueInventarisDymoList,
    getUniqueUserCodes,
    setActiveTableCount,
  } = useApp();

  const [importModalOpen, setImportModalOpen] = useState(false);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [inventaris, setInventaris] = useState('');
  const [kode, setKode] = useState('');
  const [jenis, setJenis] = useState('KOMPUTER');
  const [lokasi, setLokasi] = useState('');
  const [pengguna, setPengguna] = useState('');
  const [divisi, setDivisi] = useState('');
  const [lokasiTerakhir, setLokasiTerakhir] = useState('');
  const [warna, setWarna] = useState('');
  const [warnaKet, setWarnaKet] = useState('');

  // History Modal
  const [historyModal, setHistoryModal] = useState(false);
  const [selectedKey, setSelectedKey] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [historyEditIndex, setHistoryEditIndex] = useState(null);
  const [historyDateValue, setHistoryDateValue] = useState('');
  const [historyKetValue, setHistoryKetValue] = useState('');
  const [historyNewDate, setHistoryNewDate] = useState(() => todayIso());
  const [historyNewKet, setHistoryNewKet] = useState('');

  const sortedData = useMemo(() => {
    const list = [];
    for (const [key, item] of Object.entries(sparepartData)) {
      if (!matchGlobal(item, ['inventaris', 'kode', 'jenis', 'lokasi', 'pengguna', 'divisi', 'lokasiTerakhir', 'createdBy'])) continue;
      list.push({ firebaseKey: key, ...item });
    }
    list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return list;
  }, [sparepartData, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(sortedData.length);
  }, [sortedData.length, setActiveTableCount]);

  const sparepartLegend = useMemo(() => {
    const seen = new Set();
    const out = [];
    sortedData.forEach((it) => {
      if (!it.warna) return;
      const key = it.warna + '|' + (it.warnaKet || '');
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ warna: it.warna, ket: (it.warnaKet || '').toUpperCase() });
    });
    return out;
  }, [sortedData]);

  const selectedItem = useMemo(() => {
    if (!selectedKey || !sparepartData[selectedKey]) return {};
    return { firebaseKey: selectedKey, ...sparepartData[selectedKey] };
  }, [selectedKey, sparepartData]);

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setInventaris('');
    setKode('');
    setJenis('KOMPUTER');
    setLokasi('');
    setPengguna('');
    setDivisi('');
    setLokasiTerakhir('');
    setWarna('');
    setWarnaKet('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setInventaris(item.inventaris || '');
    setKode(item.kode || '');
    setJenis(item.jenis || 'KOMPUTER');
    setLokasi(item.lokasi || '');
    setPengguna(item.pengguna || '');
    setDivisi(item.divisi || '');
    setLokasiTerakhir(item.lokasiTerakhir || '');
    setWarna(item.warna || '');
    setWarnaKet(item.warnaKet || '');
    setModalOpen(true);
  };

  const saveSparepart = () => {
    if (!inventaris) {
      alert('INVENTARIS (NO DYMO) WAJIB DIISI!');
      return;
    }
    const payload = {
      inventaris: (inventaris || '').toUpperCase(),
      kode: (kode || '').toUpperCase(),
      jenis: (jenis || 'KOMPUTER').toUpperCase(),
      lokasi: (lokasi || '-').toUpperCase(),
      pengguna: (pengguna || '-').toUpperCase(),
      divisi: (divisi || '-').toUpperCase(),
      lokasiTerakhir: (lokasiTerakhir || '-').toUpperCase(),
      warna: (warna || '').trim(),
      warnaKet: (warnaKet || '').trim().toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('sparepartData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteSparepart = (key) => {
    if (window.confirm('HAPUS DATA SPAREPART KOMPUTER INI?')) {
      db.ref('sparepartData/' + key).remove();
    }
  };

  const openHistoryManager = (item) => {
    if (!canManage()) return;
    setSelectedKey(item.firebaseKey);
    setHistoryList([...getSparepartHistoryList(item)]);
    setHistoryEditIndex(null);
    setHistoryDateValue('');
    setHistoryKetValue('');
    setHistoryNewDate(todayIso());
    setHistoryNewKet('');
    setHistoryModal(true);
  };

  const persistHistory = (nextList) => {
    if (!selectedKey) return;
    const list = [...nextList].filter((d) => d && d.tanggal).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    setHistoryList(list);
    db.ref('sparepartData/' + selectedKey)
      .update({ historyList: list, updatedAt: Date.now() })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const saveEditHistory = () => {
    if (!historyDateValue || !historyKetValue) {
      alert('TANGGAL DAN KETERANGAN WAJIB DIISI!');
      return;
    }
    const next = [...historyList];
    next[historyEditIndex] = {
      tanggal: historyDateValue,
      keterangan: (historyKetValue || '-').toUpperCase(),
    };
    setHistoryEditIndex(null);
    setHistoryDateValue('');
    setHistoryKetValue('');
    persistHistory(next);
  };

  const deleteHistory = (i) => {
    const tgl = formatDateDisplay(historyList[i].tanggal);
    if (!window.confirm(`HAPUS RIWAYAT SPAREPART TANGGAL ${tgl}?`)) return;
    setHistoryEditIndex(null);
    persistHistory(historyList.filter((_, idx) => idx !== i));
  };

  const addHistory = () => {
    if (!historyNewDate || !historyNewKet) {
      alert('TANGGAL DAN KETERANGAN WAJIB DIISI!');
      return;
    }
    const next = [
      ...historyList,
      { tanggal: historyNewDate, keterangan: (historyNewKet || '-').toUpperCase() },
    ];
    setHistoryNewDate(todayIso());
    setHistoryNewKet('');
    persistHistory(next);
  };

  const handleCsvUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const warnaMap = {
      KUNING: '#FEF08A', YELLOW: '#FEF08A',
      MERAH: '#FECACA', RED: '#FECACA',
      HIJAU: '#BBF7D0', GREEN: '#BBF7D0',
      BIRU: '#BFDBFE', BLUE: '#BFDBFE',
      ORANYE: '#FED7AA', ORANGE: '#FED7AA',
      UNGU: '#E9D5FF', PURPLE: '#E9D5FF',
      'ABU-ABU': '#E5E7EB', ABU: '#E5E7EB', GRAY: '#E5E7EB', GREY: '#E5E7EB',
      PINK: '#FECDD3', PUTIH: '', WHITE: '', KOSONG: '', '': '', '-': '',
    };
    const detectColor = (val) => {
      if (!val) return { hex: '', ket: '' };
      const v = val.toString().trim().toUpperCase();
      if (/^#[0-9A-F]{3,8}$/i.test(v)) return { hex: v, ket: '' };
      for (const name of Object.keys(warnaMap)) {
        if (v.includes(name) && name !== '' && name !== '-') {
          const hex = warnaMap[name];
          const ket = v.replace(name, '').replace(/^[\s\-:=]+/, '').trim();
          return { hex, ket: ket || name };
        }
      }
      return null;
    };

    Papa.parse(file, {
      header: false,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        const rows = results.data;
        let dataRows = rows;
        if (rows.length > 0 && rows[0].join(' ').toUpperCase().match(/INVENTARIS|KODE|JENIS|LOKASI|PENGGUNA|DIVISI/)) {
          dataRows = rows.slice(1);
        }
        const dbRef = db.ref('sparepartData');
        const updates = {};
        let count = 0;
        dataRows.forEach((row) => {
          let offset = 0;
          if (row.length >= 8 && !isNaN(parseInt(row[0], 10))) offset = 1;
          const invVal = (row[0 + offset] || '').trim();
          const kodeVal = (row[1 + offset] || '').trim();
          if (invVal || kodeVal) {
            let w = '';
            let wKet = '';
            const col7 = (row[7 + offset] || '').trim();
            const col8 = (row[8 + offset] || '').trim();
            if (col7) {
              if (/^#[0-9A-F]{3,8}$/i.test(col7)) {
                w = col7.toUpperCase();
                wKet = col8 ? col8.toUpperCase() : '';
              } else {
                const detected = detectColor(col7);
                if (detected) {
                  w = detected.hex;
                  wKet = detected.ket || (col8 ? col8.toUpperCase() : '');
                } else {
                  wKet = col7.toUpperCase();
                }
              }
            }
            const newId = dbRef.push().key;
            updates[newId] = {
              inventaris: invVal.toUpperCase() || '-',
              kode: kodeVal.toUpperCase() || '-',
              jenis: (row[2 + offset] || 'KOMPUTER').trim().toUpperCase(),
              lokasi: (row[3 + offset] || '-').trim().toUpperCase(),
              pengguna: (row[4 + offset] || '-').trim().toUpperCase(),
              divisi: (row[5 + offset] || '-').trim().toUpperCase(),
              lokasiTerakhir: (row[6 + offset] || '-').trim().toUpperCase(),
              warna: w,
              warnaKet: wKet,
              createdBy: currentUser || 'ADMIN',
              createdAt: Date.now() + count,
              updatedAt: Date.now(),
            };
            count++;
          }
        });
        if (count > 0) {
          dbRef
            .update(updates)
            .then(() => {
              alert(`BERHASIL MENGIMPORT ${count} DATA SPAREPART!`);
              setImportModalOpen(false);
              event.target.value = '';
            })
            .catch((err) => alert('ERROR IMPORT: ' + err.message));
        } else {
          alert('TIDAK ADA DATA VALID UNTUK DIIMPORT. PASTIKAN FORMAT SESUAI.');
        }
      },
    });
  };

  const exportTable = (type) => {
    if (sortedData.length === 0) {
      alert('TIDAK ADA DATA SPAREPART UNTUK DIEXPORT!');
      return;
    }
    const title = 'LAPORAN SPAREPART KOMPUTER';
    const curYear = new Date().getFullYear().toString();
    const head =
      '<tr><th>NO</th><th>INVENTARIS</th><th>KODE</th><th>JENIS</th><th>LOKASI</th><th>PENGGUNA</th><th>DIVISI</th><th>LOKASI TERAKHIR</th><th>PERGANTIAN/PENAMBAHAN SPAREPART</th></tr>';

    const getHistoryHtml = (item) => {
      const list = getSparepartHistoryList(item);
      if (list.length === 0) return '-';
      return list
        .map((dt) => {
          const isYearMatch = (dt.tanggal || '').startsWith(curYear);
          const style = isYearMatch
            ? 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#DBEAFE;border:1px solid #93C5FD;color:#1D4ED8;font-weight:700;'
            : 'display:inline-block;margin:1px 2px;padding:2px 6px;border-radius:4px;background:#F4F4F5;border:1px solid #E4E4E7;color:#3F3F46;';
          return `<span style="${style}">${formatDateDisplay(dt.tanggal)} - ${dt.keterangan || ''}</span>`;
        })
        .join('<br>');
    };

    const getHistoryCsv = (item) => {
      const list = getSparepartHistoryList(item);
      if (list.length === 0) return '-';
      return list
        .map((dt) => {
          const isYearMatch = (dt.tanggal || '').startsWith(curYear);
          return `${formatDateDisplay(dt.tanggal)} - ${dt.keterangan || ''}${isYearMatch ? ` [TAHUN ${curYear}]` : ''}`;
        })
        .join(' | ');
    };

    const legend =
      sparepartLegend.length === 0
        ? ''
        : '<p class="lg">' +
          sparepartLegend
            .map((l) => `<span class="sw" style="background-color:${l.warna}"></span>${l.ket || 'TANPA KETERANGAN'}`)
            .join(' &nbsp; ') +
          '</p>';

    const rows = () =>
      sortedData
        .map((item, idx) => {
          const bg = item.warna ? ` bgcolor="${item.warna}"` : '';
          return `<tr${bg}><td${bg}>${idx + 1}</td><td${bg}>${(item.inventaris || '-').toUpperCase()}</td><td${bg}>${(item.kode || '-').toUpperCase()}</td><td${bg}>${(item.jenis || '-').toUpperCase()}</td><td${bg}>${(item.lokasi || '-').toUpperCase()}</td><td${bg}>${(item.pengguna || '-').toUpperCase()}</td><td${bg}>${(item.divisi || '-').toUpperCase()}</td><td${bg}>${(item.lokasiTerakhir || '-').toUpperCase()}</td><td${bg}>${getHistoryHtml(item)}</td></tr>`;
        })
        .join('');

    const style =
      'body{font-family:sans-serif;font-size:10px;text-transform:uppercase;color:#18181b;} h2,h3{margin:0 0 6px 0;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:5px;text-align:center;vertical-align:middle;font-size:10px;} th{background:#eee;font-weight:bold;font-size:11px;} .lg{font-size:10px;font-weight:bold;margin:0 0 8px 0;} .lg .sw{display:inline-block;width:11px;height:11px;border:1px solid #666;vertical-align:middle;margin-right:4px;} @media print { tr td { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }';

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>${style}</style></head><body><h3>${title}</h3>${legend}<table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table></body></html>`;
      downloadXls(`laporan_sparepart_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'INVENTARIS', 'KODE', 'JENIS', 'LOKASI', 'PENGGUNA', 'DIVISI', 'LOKASI TERAKHIR', 'PERGANTIAN/PENAMBAHAN SPAREPART'];
      const csv = [header.map((h) => `"${h}"`).join(',')];
      sortedData.forEach((item, idx) => {
        csv.push(
          [
            `"${idx + 1}"`,
            `"${(item.inventaris || '-').toUpperCase()}"`,
            `"${(item.kode || '-').toUpperCase()}"`,
            `"${(item.jenis || '-').toUpperCase()}"`,
            `"${(item.lokasi || '-').toUpperCase()}"`,
            `"${(item.pengguna || '-').toUpperCase()}"`,
            `"${(item.divisi || '-').toUpperCase()}"`,
            `"${(item.lokasiTerakhir || '-').toUpperCase()}"`,
            `"${getHistoryCsv(item)}"`,
          ].join(',')
        );
      });
      downloadCsv(`laporan_sparepart_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      printHtmlPdf(
        'LAPORAN SPAREPART KOMPUTER',
        style,
        `<h2>${title}</h2>${legend}<table border="1"><thead>${head}</thead><tbody>${rows()}</tbody></table>`,
        1100
      );
    }
  };

  const curYear = new Date().getFullYear().toString();

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
            <Cpu className="w-3 h-3 mr-1.5 text-blue-600" />
            SPAREPART KOMPUTER
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN SPAREPART KOMPUTER</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN DAN MONITORING SPAREPART KOMPUTER DAN LAPTOP.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 transition cursor-pointer"
            >
              <Upload className="w-4 h-4 mr-1.5" />
              IMPORT DATA
            </button>
          )}
          {currentUserRole === 'ADMIN' && (
            <button
              onClick={() => deleteAllData('sparepartData', 'DATA SPAREPART')}
              className="inline-flex items-center justify-center px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              HAPUS SEMUA
            </button>
          )}
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH SPAREPART
            </button>
          )}
          <ExportDropdown onExport={exportTable} />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl shadow-xs flex items-center justify-center gap-2 text-xs">
        <UsersRound className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="font-bold text-emerald-800 uppercase">
          DATA BERSAMA — SELURUH DATA SPAREPART DAPAT DILIHAT &amp; DIKELOLA OLEH SEMUA AKUN.
        </span>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL DATA SPAREPART KOMPUTER</h3>
          <div className="flex flex-wrap items-center gap-2">
            {sparepartLegend.map((lg) => (
              <span
                key={lg.warna + lg.ket}
                className="inline-flex items-center gap-1.5 text-[10px] font-bold border border-zinc-300 px-2.5 py-1 rounded-lg"
                style={{ backgroundColor: lg.warna }}
              >
                <span className="w-2.5 h-2.5 rounded-full border border-zinc-400" style={{ backgroundColor: lg.warna }} />
                <span>{lg.ket || 'TANPA KETERANGAN'}</span>
              </span>
            ))}
            <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
              MENAMPILKAN {sortedData.length} DATA
            </span>
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200">INVENTARIS</th>
                <th className="py-3 px-3 border-r border-zinc-200">KODE</th>
                <th className="py-3 px-3 border-r border-zinc-200">JENIS</th>
                <th className="py-3 px-3 border-r border-zinc-200">LOKASI</th>
                <th className="py-3 px-3 border-r border-zinc-200">PENGGUNA</th>
                <th className="py-3 px-3 border-r border-zinc-200">DIVISI</th>
                <th className="py-3 px-3 border-r border-zinc-200">LOKASI TERAKHIR</th>
                <th className="py-3 px-3 border-r border-zinc-200">PERGANTIAN/PENAMBAHAN SPAREPART</th>
                {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                  <th className="py-3 px-3 border-r border-zinc-200">AKUN</th>
                )}
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {sortedData.map((item, idx) => {
                const histList = getSparepartHistoryList(item);
                return (
                  <tr
                    key={item.firebaseKey}
                    className={`transition ${item.warna ? '' : 'hover:bg-zinc-50/60'}`}
                    style={item.warna ? { backgroundColor: item.warna } : undefined}
                  >
                    <td className="py-3 px-3 border-r border-zinc-200 font-bold">
                      <div className="flex items-center justify-center gap-1.5">
                        {item.warna && (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-zinc-400 shrink-0"
                            style={{ backgroundColor: item.warna }}
                            title={item.warnaKet || 'PENANDA WARNA'}
                          />
                        )}
                        <span>{idx + 1}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-zinc-900">
                      <span>{(item.inventaris || '-').toUpperCase()}</span>
                      {item.warnaKet && (
                        <span className="ml-1 inline-block px-1.5 py-0.5 rounded bg-white/70 border border-zinc-400/50 text-[9px] font-extrabold align-middle">
                          {item.warnaKet}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold">{(item.kode || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-semibold">{(item.jenis || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200">{(item.lokasi || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.pengguna || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200">{(item.divisi || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200">{(item.lokasiTerakhir || '-').toUpperCase()}</td>
                    <td className="py-3 px-3 border-r border-zinc-200 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1 w-full">
                          {histList.map((dt, di) => (
                            <div
                              key={di}
                              className={`px-2 py-1 rounded-md text-[10px] whitespace-normal leading-tight transition-colors border ${
                                (dt.tanggal || '').startsWith(curYear)
                                  ? 'bg-blue-50 text-blue-800 font-bold border-blue-200'
                                  : 'bg-white text-zinc-700 border-zinc-200'
                              }`}
                            >
                              <span className="font-mono font-bold">{formatDateDisplay(dt.tanggal) + ' - '}</span>
                              <span>{(dt.keterangan || '').toUpperCase()}</span>
                            </div>
                          ))}
                          {histList.length === 0 && <span className="text-zinc-400 text-center block w-full">-</span>}
                        </div>
                        {currentUserRole !== 'MANAJEMEN' && (
                          <button
                            onClick={() => openHistoryManager(item)}
                            className="relative shrink-0 w-7 h-7 grid place-items-center rounded-lg text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
                            title={`KELOLA RIWAYAT SPAREPART (${histList.length})`}
                          >
                            <Settings2 className="w-3.5 h-3.5" />
                            {histList.length > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 grid place-items-center rounded-full bg-indigo-600 text-white text-[9px] font-bold leading-none">
                                {histList.length}
                              </span>
                            )}
                          </button>
                        )}
                      </div>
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
                        <button onClick={() => deleteSparepart(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {sortedData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 9 : 10} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA SPAREPART KOMPUTER.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CSV Import Modal */}
      <Modal open={importModalOpen} onClose={() => setImportModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-zinc-900">IMPORT DATA SPAREPART DARI CSV</h3>
          </div>
          <div className="p-4 border-2 border-dashed border-zinc-200 rounded-2xl bg-zinc-50 text-center">
            <input type="file" id="csvSparepartInput" accept=".csv" className="hidden" onChange={handleCsvUpload} />
            <label htmlFor="csvSparepartInput" className="cursor-pointer block space-y-2">
              <FileSpreadsheet className="w-8 h-8 mx-auto text-zinc-400" />
              <p className="font-bold text-zinc-600">KLIK UNTUK PILIH FILE .CSV</p>
              <p className="text-zinc-400 text-[10px]">
                URUTAN KOLOM SESUAI TABEL: <br />
                INVENTARIS, KODE, JENIS, LOKASI, PENGGUNA, DIVISI, LOKASI TERAKHIR,{' '}
                <span className="text-amber-600 font-bold">WARNA (OPSIONAL)</span>
              </p>
            </label>
          </div>
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl">
            <p className="text-amber-800 font-bold mb-1 uppercase">PETUNJUK:</p>
            <ol className="list-decimal list-inside text-amber-700 space-y-1">
              <li>Siapkan data di Excel dengan kolom sesuai urutan di atas</li>
              <li>Kolom NO <b>boleh ada atau tidak</b> (otomatis dideteksi)</li>
              <li>
                Kolom <b>WARNA</b> bersifat opsional, bisa berupa nama warna (KUNING, MERAH, HIJAU, BIRU, ORANYE, UNGU, ABU-ABU), kode hex (#FEF08A), atau nama + keterangan.
              </li>
              <li>Simpan sebagai format <b>CSV (Comma Delimited)</b> lalu upload di sini</li>
            </ol>
          </div>
          <div className="flex justify-end pt-2">
            <button onClick={() => setImportModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-medium transition cursor-pointer">
              BATAL
            </button>
          </div>
        </div>
      </Modal>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <h3 className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'EDIT DATA SPAREPART' : 'TAMBAH DATA SPAREPART'}
          </h3>
          <SearchableDropdown
            label="INVENTARIS (NO DYMO)"
            value={inventaris}
            onChange={setInventaris}
            options={getUniqueInventarisDymoList(inventaris)}
            onSelectItem={(item) => setInventaris(item.noDymo)}
            placeholder="PILIH ATAU KETIK NO DYMO"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono font-bold"
            required
            renderOption={(item) => (
              <>
                <span className="font-mono font-bold">{item.noDymo}</span>
                <span className="text-[10px] text-zinc-500 font-sans">{item.user}</span>
              </>
            )}
          />
          <SearchableDropdown
            label="KODE USER"
            value={kode}
            onChange={setKode}
            options={getUniqueUserCodes(kode)}
            onSelectItem={(item) => {
              setKode(item.kode);
              setDivisi(item.divisi);
              setPengguna(item.namaUser);
            }}
            placeholder="PILIH ATAU KETIK KODE USER"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-mono font-bold"
            required
            renderOption={(item) => (
              <>
                <span className="font-mono font-bold">{item.kode}</span>
                <span className="text-[10px] text-zinc-500 font-sans">{item.namaUser}</span>
              </>
            )}
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">JENIS</label>
            <select value={jenis} onChange={(e) => setJenis(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-bold uppercase" required>
              <option value="KOMPUTER">KOMPUTER</option>
              <option value="LAPTOP">LAPTOP</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">LOKASI</label>
            <input type="text" value={lokasi} onChange={(e) => setLokasi(e.target.value.toUpperCase())} placeholder="Cth. LANTAI 1 / RUANG OPERASIONAL" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">PENGGUNA (NAMA USER)</label>
            <input type="text" value={pengguna} onChange={(e) => setPengguna(e.target.value.toUpperCase())} placeholder="OTOMATIS DARI USER/INVENTARIS" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">DIVISI</label>
            <input type="text" value={divisi} onChange={(e) => setDivisi(e.target.value.toUpperCase())} placeholder="OTOMATIS DARI USER/INVENTARIS" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-bold" required />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">LOKASI TERAKHIR</label>
            <input type="text" value={lokasiTerakhir} onChange={(e) => setLokasiTerakhir(e.target.value.toUpperCase())} placeholder="Cth. GUDANG IT" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium" required />
          </div>

          <div className="p-3 rounded-xl border border-zinc-200 bg-zinc-50 space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-zinc-500" />
              <p className="font-bold text-zinc-900 uppercase">PENANDA WARNA (OPSIONAL)</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {WARNA_PRESETS.map((w) => (
                <button
                  key={w.nama}
                  type="button"
                  onClick={() => setWarna(w.hex)}
                  title={w.nama}
                  className={`relative w-8 h-8 rounded-lg border-2 transition cursor-pointer hover:scale-110 ${
                    warna === w.hex ? 'border-zinc-900 shadow-md' : 'border-zinc-300'
                  }`}
                  style={
                    w.hex
                      ? { backgroundColor: w.hex }
                      : { background: 'repeating-linear-gradient(45deg,#fff,#fff 4px,#e4e4e7 4px,#e4e4e7 8px)' }
                  }
                >
                  {warna === w.hex && (
                    <span className="absolute inset-0 grid place-items-center text-zinc-900 font-extrabold text-xs">✓</span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <label className="font-semibold text-zinc-600 shrink-0">WARNA BEBAS:</label>
              <input
                type="color"
                value={warna || '#ffffff'}
                onChange={(e) => setWarna(e.target.value)}
                className="w-10 h-8 rounded-lg border border-zinc-300 cursor-pointer bg-white p-0.5"
              />
              <input
                type="text"
                value={warna}
                onChange={(e) => setWarna(e.target.value)}
                placeholder="#RRGGBB"
                className="flex-1 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 outline-none font-mono text-xs"
              />
              {warna && (
                <button type="button" onClick={() => setWarna('')} className="px-2 py-1.5 bg-zinc-200 hover:bg-zinc-300 rounded-lg font-bold text-[10px] transition cursor-pointer shrink-0">
                  HAPUS
                </button>
              )}
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">ARTI WARNA / KETERANGAN</label>
              <input
                type="text"
                value={warnaKet}
                onChange={(e) => setWarnaKet(e.target.value.toUpperCase())}
                placeholder="Cth. RUSAK / PERLU GANTI / SUDAH DIPERBAIKI"
                className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs outline-none uppercase font-medium"
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="font-semibold text-zinc-500">PRATINJAU:</span>
              <span
                className="px-3 py-1 rounded-lg border border-zinc-300 font-bold text-[11px]"
                style={{ backgroundColor: warna || '#fff' }}
              >
                {warnaKet || (warna ? 'BERWARNA' : 'TANPA PENANDA')}
              </span>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveSparepart} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>

      {/* History Modal */}
      <Modal open={historyModal} onClose={() => setHistoryModal(false)} maxWidth="max-w-lg">
        <div className="flex flex-col max-h-[90vh]">
          <div className="px-6 pt-6 pb-3 border-b border-zinc-100 shrink-0">
            <div className="flex items-center gap-2">
              <span className="inline-grid place-items-center w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200">
                <Cpu className="w-4 h-4 text-indigo-600" />
              </span>
              <div>
                <h3 className="text-base font-bold text-zinc-900">RIWAYAT PERGANTIAN / PENAMBAHAN</h3>
                <p className="text-[11px] text-zinc-500 font-mono">
                  {(selectedItem.inventaris || '-') + ' • ' + (selectedItem.pengguna || '-')}
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 py-4 space-y-2 overflow-y-auto flex-1 text-xs">
            {historyList.length === 0 && (
              <p className="text-center text-zinc-400 py-6">BELUM ADA RIWAYAT SPAREPART.</p>
            )}
            {historyList.map((dt, i) => (
              <div
                key={i}
                className={`flex items-center gap-2 p-2.5 rounded-xl border ${
                  historyEditIndex === i ? 'bg-amber-50 border-amber-300' : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <span className="w-6 h-6 grid place-items-center rounded-md bg-white border border-zinc-200 font-bold text-[10px] shrink-0">
                  {i + 1}
                </span>
                {historyEditIndex !== i ? (
                  <div className="flex-1 overflow-hidden flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <span className="font-mono font-bold text-zinc-800 shrink-0">{formatDateDisplay(dt.tanggal)}</span>
                    <span className="truncate text-zinc-600">{dt.keterangan}</span>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <input
                      type="date"
                      value={historyDateValue}
                      onChange={(e) => setHistoryDateValue(e.target.value)}
                      className="w-full sm:w-32 bg-white border border-amber-300 rounded-lg px-2 py-1.5 outline-none font-mono font-bold text-xs shrink-0"
                    />
                    <input
                      type="text"
                      value={historyKetValue}
                      onChange={(e) => setHistoryKetValue(e.target.value.toUpperCase())}
                      placeholder="KETERANGAN..."
                      className="flex-1 bg-white border border-amber-300 rounded-lg px-2 py-1.5 outline-none text-xs"
                    />
                  </div>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  {historyEditIndex !== i ? (
                    <>
                      <button
                        onClick={() => {
                          setHistoryEditIndex(i);
                          setHistoryDateValue(dt.tanggal || '');
                          setHistoryKetValue(dt.keterangan || '');
                        }}
                        className="w-7 h-7 grid place-items-center rounded-md text-zinc-400 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                        title="EDIT"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteHistory(i)}
                        className="w-7 h-7 grid place-items-center rounded-md text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="HAPUS"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={saveEditHistory}
                        className="w-7 h-7 grid place-items-center rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                        title="SIMPAN"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setHistoryEditIndex(null)}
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
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="date"
                  value={historyNewDate}
                  onChange={(e) => setHistoryNewDate(e.target.value)}
                  className="w-full sm:w-32 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none font-mono font-bold text-xs shrink-0"
                />
                <input
                  type="text"
                  value={historyNewKet}
                  onChange={(e) => setHistoryNewKet(e.target.value.toUpperCase())}
                  placeholder="KETERANGAN (Cth. GANTI PROCESSOR)"
                  className="flex-1 w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none text-xs"
                />
                <button
                  onClick={addHistory}
                  className="w-full sm:w-auto inline-flex justify-center items-center gap-1 px-3 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-bold transition cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> TAMBAH
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center gap-3 px-6 py-4 border-t border-zinc-100 bg-zinc-50/60 shrink-0 text-xs">
            <span className="text-zinc-500 font-semibold">TOTAL: {historyList.length} RIWAYAT</span>
            <button onClick={() => setHistoryModal(false)} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer">
              TUTUP
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
