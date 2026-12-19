import React, { useEffect, useMemo, useState } from 'react';
import { Cpu, Plus, UsersRound, Printer, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { downloadXls, downloadCsv, printHtmlPdf } from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agt', 'sep', 'okt', 'nov', 'des'];
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];

function maintanceKodeKey(kode) {
  const k = (kode || '').toString().trim();
  if (!k || k === '-') return null;
  const m = k.match(/(\d+)(?!.*\d)/);
  if (!m) return null;
  return { prefix: k.substring(0, m.index).toUpperCase(), num: parseInt(m[1], 10) };
}

function compareMaintanceKode(a, b) {
  const ka = maintanceKodeKey(a.kode);
  const kb = maintanceKodeKey(b.kode);
  if (!ka && !kb) return 0;
  if (!ka) return 1;
  if (!kb) return -1;
  if (ka.prefix !== kb.prefix) return ka.prefix.localeCompare(kb.prefix);
  if (ka.num !== kb.num) return ka.num - kb.num;
  return (a.kode || '').localeCompare(b.kode || '');
}

export default function MaintanceTab() {
  const {
    maintanceData,
    currentUser,
    currentUserRole,
    matchGlobal,
    getUniqueUserCodes,
    setActiveTableCount,
  } = useApp();

  const [filterTahun, setFilterTahun] = useState(() => new Date().getFullYear().toString());
  const [filterLokasi, setFilterLokasi] = useState('MEIKO');

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [kode, setKode] = useState('');
  const [jenis, setJenis] = useState('KOMPUTER');
  const [keterangan, setKeterangan] = useState('');
  const [divisi, setDivisi] = useState('');
  const [pengguna, setPengguna] = useState('');

  const sortedMaintanceData = useMemo(() => {
    const list = [];
    for (const [key, item] of Object.entries(maintanceData)) {
      if (!matchGlobal(item, ['kode', 'jenis', 'keterangan', 'divisi', 'pengguna', 'createdBy'])) continue;
      if (filterTahun) {
        const itemYear = item.createdAt
          ? new Date(item.createdAt).getFullYear().toString()
          : new Date().getFullYear().toString();
        if (itemYear !== filterTahun.toString()) continue;
      }
      if (filterLokasi) {
        const itemLoc = (item.lokasiMaintance || item.lokasi || item.divisi || 'MEIKO').toUpperCase();
        if (itemLoc !== filterLokasi.toUpperCase()) continue;
      }
      list.push({ firebaseKey: key, ...item });
    }
    list.sort((a, b) => {
      const byKode = compareMaintanceKode(a, b);
      if (byKode !== 0) return byKode;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    return list;
  }, [maintanceData, filterTahun, filterLokasi, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(sortedMaintanceData.length);
  }, [sortedMaintanceData.length, setActiveTableCount]);

  const sortedKomputer = useMemo(
    () => sortedMaintanceData.filter((it) => (it.jenis || 'KOMPUTER').toUpperCase() !== 'PRINTER'),
    [sortedMaintanceData]
  );

  const sortedPrinter = useMemo(
    () => sortedMaintanceData.filter((it) => (it.jenis || '').toUpperCase() === 'PRINTER'),
    [sortedMaintanceData]
  );

  const openAdd = () => {
    setIsEditMode(false);
    setEditKey(null);
    setKode('');
    setJenis('KOMPUTER');
    setKeterangan('');
    setDivisi('');
    setPengguna('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    setIsEditMode(true);
    setEditKey(key);
    setKode(item.kode || '');
    setJenis(item.jenis || 'KOMPUTER');
    setKeterangan(item.keterangan || '');
    setDivisi(item.divisi || '');
    setPengguna(item.pengguna || '');
    setModalOpen(true);
  };

  const saveMaintance = () => {
    if (!kode) {
      alert('KODE WAJIB DIISI!');
      return;
    }
    const payload = {
      kode: (kode || '').toUpperCase(),
      jenis: (jenis || 'KOMPUTER').toUpperCase(),
      keterangan: (keterangan || '-').toUpperCase(),
      divisi: (divisi || '-').toUpperCase(),
      pengguna: (pengguna || '-').toUpperCase(),
      lokasiMaintance: (filterLokasi || 'MEIKO').toUpperCase(),
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('maintanceData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deleteMaintance = (key) => {
    if (window.confirm('HAPUS DATA MAINTANCE KOMPUTER INI?')) {
      db.ref('maintanceData/' + key).remove();
    }
  };

  const updateMonthText = (key, monthKey, val) => {
    if (currentUserRole === 'MANAJEMEN') return;
    db.ref(`maintanceData/${key}/months`)
      .update({ [monthKey]: (val || '').trim().toUpperCase() })
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const exportTable = (type) => {
    if (sortedKomputer.length === 0 && sortedPrinter.length === 0) {
      alert('TIDAK ADA DATA MAINTANCE UNTUK DIEXPORT!');
      return;
    }
    const tahun = filterTahun || new Date().getFullYear();
    const lokasi = filterLokasi || 'MEIKO';
    const title = `LAPORAN MAINTANCE ${lokasi} TAHUN ${tahun}`;
    const head = `<tr><th>NO</th><th>KODE</th><th>JENIS</th><th>KETERANGAN</th><th>DIVISI</th><th>PENGGUNA</th>${MONTH_NAMES.map((m) => `<th>${m}</th>`).join('')}</tr>`;
    const rows = (data) => {
      if (data.length === 0) return '<tr><td colspan="18">TIDAK ADA DATA</td></tr>';
      return data
        .map(
          (item, idx) =>
            `<tr><td>${idx + 1}</td><td>${(item.kode || '-').toUpperCase()}</td><td>${(item.jenis || '-').toUpperCase()}</td><td>${(item.keterangan || '-').toUpperCase()}</td><td>${(item.divisi || '-').toUpperCase()}</td><td>${(item.pengguna || '-').toUpperCase()}</td>${MONTHS.map(
              (m) => {
                const val = item.months && item.months[m] ? String(item.months[m]).trim() : '';
                return `<td>${val ? val.toUpperCase() : '-'}</td>`;
              }
            ).join('')}</tr>`
        )
        .join('');
    };

    const style =
      'body{font-family:sans-serif;font-size:10px;text-transform:uppercase;color:#18181b;} h2{margin:0 0 4px 0;} h3{margin:14px 0 6px 0;font-size:12px;} table{width:100%;border-collapse:collapse;margin-bottom:18px;} th,td{border:1px solid #999;padding:4px;text-align:center;vertical-align:middle;font-size:10px;} th{background:#eee;font-weight:bold;font-size:11px;} table.prn th{background:#e0e7ff;}';
    const body = `<h3>A. TABEL MAINTANCE KOMPUTER / LAPTOP</h3><table border="1"><thead>${head}</thead><tbody>${rows(sortedKomputer)}</tbody></table><h3>B. TABEL MAINTANCE PRINTER</h3><table border="1" class="prn"><thead>${head}</thead><tbody>${rows(sortedPrinter)}</tbody></table>`;

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>${style}</style></head><body><h2>${title}</h2>${body}</body></html>`;
      downloadXls(`laporan_maintance_${tahun}_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'KODE', 'JENIS', 'KETERANGAN', 'DIVISI', 'PENGGUNA', ...MONTH_NAMES];
      const csv = [`"${title}"`, ''];
      const pushSection = (judul, data) => {
        csv.push(`"${judul}"`, header.map((h) => `"${h}"`).join(','));
        if (data.length === 0) csv.push('"TIDAK ADA DATA"');
        else {
          data.forEach((item, idx) => {
            const row = [
              `"${idx + 1}"`,
              `"${(item.kode || '-').toUpperCase()}"`,
              `"${(item.jenis || '-').toUpperCase()}"`,
              `"${(item.keterangan || '-').toUpperCase()}"`,
              `"${(item.divisi || '-').toUpperCase()}"`,
              `"${(item.pengguna || '-').toUpperCase()}"`,
              ...MONTHS.map((m) => {
                const val = item.months && item.months[m] ? String(item.months[m]).trim() : '';
                return `"${val ? val.toUpperCase() : '-'}"`;
              }),
            ];
            csv.push(row.join(','));
          });
        }
        csv.push('');
      };
      pushSection('A. TABEL MAINTANCE KOMPUTER / LAPTOP', sortedKomputer);
      pushSection('B. TABEL MAINTANCE PRINTER', sortedPrinter);
      downloadCsv(`laporan_maintance_${tahun}_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      printHtmlPdf('LAPORAN MAINTANCE', style, `<h2>${title}</h2>${body}`, 1100);
    }
  };

  const renderRows = (data, isPrinter = false) => {
    if (data.length === 0) {
      return (
        <tr>
          <td colSpan={currentUserRole === 'MANAJEMEN' ? 18 : 19} className="py-12 text-center text-xs text-zinc-400">
            BELUM ADA DATA MAINTANCE {isPrinter ? 'PRINTER' : 'KOMPUTER / LAPTOP'}.
          </td>
        </tr>
      );
    }
    return data.map((item, idx) => (
      <tr key={item.firebaseKey} className={isPrinter ? 'hover:bg-indigo-50/40 transition' : 'hover:bg-zinc-50/60 transition'}>
        <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
        <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold text-zinc-900">{(item.kode || '-').toUpperCase()}</td>
        <td className={`py-3 px-3 border-r border-zinc-200 font-semibold ${isPrinter ? 'text-indigo-700' : ''}`}>
          {(item.jenis || '-').toUpperCase()}
        </td>
        <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.keterangan || '-').toUpperCase()}</td>
        <td className="py-3 px-3 border-r border-zinc-200">{(item.divisi || '-').toUpperCase()}</td>
        <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.pengguna || '-').toUpperCase()}</td>
        {MONTHS.map((m) => (
          <td key={m} className="py-3 px-1 border-r border-zinc-200 text-center">
            <input
              type="text"
              defaultValue={item.months && item.months[m] ? item.months[m] : ''}
              key={`${item.firebaseKey}_${m}_${item.months?.[m] || ''}`}
              onBlur={(e) => updateMonthText(item.firebaseKey, m, e.target.value)}
              readOnly={currentUserRole === 'MANAJEMEN'}
              className={`w-12 text-center border border-zinc-200 rounded px-1 py-1 text-[11px] font-mono uppercase outline-none ${
                currentUserRole === 'MANAJEMEN' ? 'bg-transparent text-zinc-800' : 'bg-zinc-50 focus:bg-white'
              }`}
              placeholder="-"
            />
          </td>
        ))}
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
            <button onClick={() => deleteMaintance(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
              <Trash2 className="w-4 h-4 inline" />
            </button>
          </td>
        )}
      </tr>
    ));
  };

  const renderTableHead = (bgClass = 'bg-zinc-100') => (
    <thead>
      <tr className={`${bgClass} text-zinc-800 font-extrabold text-[11px] text-center border-b border-zinc-200`}>
        <th className="py-3 px-2 border-r border-zinc-200">NO</th>
        <th className="py-3 px-2 border-r border-zinc-200">KODE</th>
        <th className="py-3 px-2 border-r border-zinc-200">JENIS</th>
        <th className="py-3 px-2 border-r border-zinc-200">KETERANGAN</th>
        <th className="py-3 px-2 border-r border-zinc-200">DIVISI</th>
        <th className="py-3 px-2 border-r border-zinc-200">PENGGUNA</th>
        {MONTH_NAMES.map((m) => (
          <th key={m} className="py-3 px-2 border-r border-zinc-200">{m}</th>
        ))}
        {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
          <th className="py-3 px-2 border-r border-zinc-200">AKUN</th>
        )}
        {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-2 text-right">AKSI</th>}
      </tr>
    </thead>
  );

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
            <Cpu className="w-3 h-3 mr-1.5 text-blue-600" />
            MAINTANCE KOMPUTER
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN MAINTANCE KOMPUTER</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN PEMELIHARAAN KOMPUTER DAN LAPTOP.</p>
        </div>
        <div className="flex items-center space-x-3">
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH MAINTANCE
            </button>
          )}
          <ExportDropdown onExport={exportTable} />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl shadow-xs flex items-center justify-center gap-2 text-xs">
        <UsersRound className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="font-bold text-emerald-800 uppercase">
          DATA BERSAMA — SELURUH DATA MAINTANCE DAPAT DILIHAT &amp; DIKELOLA OLEH SEMUA AKUN.
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
        {['MEIKO', 'JUANDA'].map((loc) => (
          <button
            key={loc}
            onClick={() => setFilterLokasi(loc)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              filterLokasi === loc ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            {loc}
          </button>
        ))}
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-zinc-100">
          <h3 className="text-base font-bold text-zinc-900">TABEL MAINTANCE KOMPUTER</h3>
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
            MENAMPILKAN {sortedKomputer.length} DATA
          </span>
        </div>
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs whitespace-nowrap">
            {renderTableHead('bg-zinc-100')}
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {renderRows(sortedKomputer, false)}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-zinc-100">
          <div className="flex items-center gap-2">
            <span className="inline-grid place-items-center w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200">
              <Printer className="w-4 h-4 text-indigo-600" />
            </span>
            <h3 className="text-base font-bold text-zinc-900">TABEL MAINTANCE PRINTER</h3>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {sortedPrinter.length} DATA
          </span>
        </div>
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs whitespace-nowrap">
            {renderTableHead('bg-indigo-50')}
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {renderRows(sortedPrinter, true)}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4 text-xs">
          <h3 className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'EDIT MAINTANCE KOMPUTER' : 'TAMBAH MAINTANCE KOMPUTER'}
          </h3>
          <SearchableDropdown
            label="KODE"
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
              <option value="PRINTER">PRINTER</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">KETERANGAN</label>
            <input
              type="text"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value.toUpperCase())}
              placeholder="Cth. SPESIFIKASI / KONDISI"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">DIVISI</label>
            <input
              type="text"
              value={divisi}
              onChange={(e) => setDivisi(e.target.value.toUpperCase())}
              placeholder="OTOMATIS / KETIK MANUAL"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-bold"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">PENGGUNA (NAMA USER)</label>
            <input
              type="text"
              value={pengguna}
              onChange={(e) => setPengguna(e.target.value.toUpperCase())}
              placeholder="OTOMATIS / KETIK MANUAL"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium"
              required
            />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={saveMaintance} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
