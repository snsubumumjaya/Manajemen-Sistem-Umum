import React, { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import { ShoppingCart, Upload, Trash2, Plus, Pencil, UploadCloud, FileSpreadsheet } from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { DIVISI_OPTIONS } from '../../constants/modules';
import {
  formatDateDisplay,
  formatDateForDb,
  todayIso,
  downloadXls,
  downloadCsv,
  printHtmlPdf,
} from '../../utils/helpers';
import Modal from '../common/Modal';
import ExportDropdown from '../common/ExportDropdown';
import SearchableDropdown from '../common/SearchableDropdown';

export default function PembelianTab() {
  const {
    pembelianData,
    users,
    currentUser,
    currentUserRole,
    filterOperator,
    setFilterOperator,
    matchGlobal,
    canManage,
    deleteAllData,
    getRegisteredOperators,
    setActiveTableCount,
  } = useApp();

  const [filterDivisi, setFilterDivisi] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editKey, setEditKey] = useState(null);
  const [tanggal, setTanggal] = useState(() => todayIso());
  const [namaInventaris, setNamaInventaris] = useState('');
  const [namaBarang, setNamaBarang] = useState('');
  const [merk, setMerk] = useState('');
  const [spek, setSpek] = useState('');
  const [divisi, setDivisi] = useState('');
  const [pengguna, setPengguna] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [noDymo, setNoDymo] = useState('');

  const sortedData = useMemo(() => {
    const q = (searchQuery || '').trim().toUpperCase();
    const list = [];
    for (const [key, item] of Object.entries(pembelianData)) {
      if (!matchGlobal(item, ['tanggal', 'kode', 'namaBarang', 'merk', 'spekTambahan', 'divisi', 'user', 'keterangan', 'noDymo', 'createdBy', 'namaInventaris', 'pengguna'])) {
        continue;
      }
      if (filterDivisi && filterDivisi !== 'ALL') {
        if ((item.divisi || '').toUpperCase() !== filterDivisi.toUpperCase()) continue;
      }
      if (q) {
        const hay = [
          item.kode, item.namaBarang, item.merk, item.spekTambahan,
          item.divisi, item.user, item.pengguna, item.keterangan, item.noDymo, item.namaInventaris,
        ]
          .map((v) => (v || '').toString().toUpperCase())
          .join(' ');
        if (!hay.includes(q)) continue;
      }
      list.push({ firebaseKey: key, ...item });
    }
    list.sort((a, b) => {
      const tA = a.tanggal || '';
      const tB = b.tanggal || '';
      if (tA !== tB) return tA.localeCompare(tB);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    return list;
  }, [pembelianData, filterDivisi, searchQuery, matchGlobal]);

  useEffect(() => {
    setActiveTableCount(sortedData.length);
  }, [sortedData.length, setActiveTableCount]);

  const namaInventarisList = useMemo(() => {
    const s = new Set(['MODEM', 'PRINTER', 'HARDDISK', 'LAIN-LAIN', 'UPS', 'DVR', 'CCTV', 'STAVOLT', 'KOMPUTER', 'ABSENSI']);
    Object.values(pembelianData).forEach((item) => {
      if (item.namaInventaris && item.namaInventaris !== '-') s.add(item.namaInventaris.toUpperCase());
    });
    const q = (namaInventaris || '').trim().toUpperCase();
    return Array.from(s).filter((v) => v.includes(q)).sort();
  }, [pembelianData, namaInventaris]);

  const divisiList = useMemo(() => {
    const s = new Set(['DOMESTIK', 'INTERNASIONAL', 'DARAT', 'UMUM', 'ADMIN', 'OG', 'BM', 'INTER']);
    Object.values(pembelianData).forEach((item) => {
      if (item.divisi && item.divisi !== '-') s.add(item.divisi.toUpperCase());
    });
    Object.values(users).forEach((u) => {
      if (u.divisi && u.divisi !== '-') s.add(u.divisi.toUpperCase());
    });
    const q = (divisi || '').trim().toUpperCase();
    return Array.from(s).filter((v) => v.includes(q)).sort();
  }, [pembelianData, users, divisi]);

  const userList = useMemo(() => {
    const usrs = new Set();
    Object.values(pembelianData).forEach((item) => {
      if (item.pengguna && item.pengguna !== '-') usrs.add(item.pengguna.toUpperCase());
    });
    Object.values(users).forEach((u) => {
      if (u.namaUser && u.namaUser !== '-') usrs.add(u.namaUser.toUpperCase());
    });
    const q = (pengguna || '').toUpperCase();
    return Array.from(usrs).filter((n) => n.includes(q)).sort();
  }, [pembelianData, users, pengguna]);

  const openAdd = () => {
    if (!canManage()) return;
    setIsEditMode(false);
    setEditKey(null);
    setTanggal(todayIso());
    setNamaInventaris('');
    setNamaBarang('');
    setMerk('');
    setSpek('');
    setDivisi('');
    setPengguna('');
    setKeterangan('');
    setNoDymo('');
    setModalOpen(true);
  };

  const openEdit = (key, item) => {
    if (!canManage()) return;
    setIsEditMode(true);
    setEditKey(key);
    setTanggal(item.tanggal || todayIso());
    setNamaInventaris(item.namaInventaris || item.kode || '');
    setNamaBarang(item.namaBarang || '');
    setMerk(item.merk || '');
    setSpek(item.spekTambahan || '');
    setDivisi(item.divisi || '');
    setPengguna(item.pengguna || item.user || '');
    setKeterangan(item.keterangan || '');
    setNoDymo(item.noDymo || '');
    setModalOpen(true);
  };

  const savePembelian = () => {
    if (!namaInventaris || !namaBarang || !divisi) {
      alert('NAMA INVENTARIS, NAMA BARANG, DAN DEVISI WAJIB DIISI!');
      return;
    }
    const payload = {
      tanggal: tanggal || '',
      namaInventaris: (namaInventaris || '').toUpperCase(),
      namaBarang: (namaBarang || '').toUpperCase(),
      merk: (merk || '-').toUpperCase(),
      spekTambahan: (spek || '-').toUpperCase(),
      divisi: (divisi || '').toUpperCase(),
      pengguna: (pengguna || '-').toUpperCase(),
      keterangan: (keterangan || '-').toUpperCase(),
      noDymo: (noDymo || '-').toUpperCase(),
      kode: null,
      user: null,
      createdBy: currentUser || 'ADMIN',
      updatedAt: Date.now(),
    };
    const dbRef = db.ref('pembelianData');
    const promise =
      isEditMode && editKey
        ? dbRef.child(editKey).update(payload)
        : dbRef.push({ ...payload, createdAt: Date.now() });
    promise
      .then(() => setModalOpen(false))
      .catch((err) => alert('ERROR: ' + err.message));
  };

  const deletePembelian = (key) => {
    if (window.confirm('HAPUS DATA PEMBELIAN INVENTARIS INI?')) {
      db.ref('pembelianData/' + key).remove();
    }
  };

  const handleCsvUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    Papa.parse(file, {
      header: false,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        const rows = results.data;
        let dataRows = rows;
        if (rows.length > 0 && rows[0].join(' ').toUpperCase().includes('TGL')) {
          dataRows = rows.slice(1);
        }
        const dbRef = db.ref('pembelianData');
        const updates = {};
        let count = 0;
        dataRows.forEach((row) => {
          let offset = 0;
          if (row.length >= 10 && !isNaN(parseInt(row[0], 10))) offset = 1;
          const tglVal = row[0 + offset];
          const invVal = row[1 + offset];
          const brgVal = row[2 + offset];
          if (invVal || brgVal) {
            const newId = dbRef.push().key;
            updates[newId] = {
              tanggal: formatDateForDb(tglVal),
              namaInventaris: (invVal || '').trim().toUpperCase(),
              namaBarang: (brgVal || '').trim().toUpperCase(),
              merk: (row[3 + offset] || '-').trim().toUpperCase(),
              spekTambahan: (row[4 + offset] || '-').trim().toUpperCase(),
              divisi: (row[5 + offset] || '').trim().toUpperCase(),
              pengguna: (row[6 + offset] || '-').trim().toUpperCase(),
              keterangan: (row[7 + offset] || '-').trim().toUpperCase(),
              noDymo: (row[8 + offset] || '-').trim().toUpperCase(),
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
              alert(`BERHASIL MENGIMPORT ${count} DATA PEMBELIAN!`);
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
      alert('TIDAK ADA DATA PEMBELIAN UNTUK DIEXPORT!');
      return;
    }
    const title = 'LAPORAN PEMBELIAN INVENTARIS';
    const thHead =
      '<th>NO</th><th>TGL PEMBELIAN</th><th>NAMA INVENTARIS</th><th>NAMA BARANG</th><th>MERK</th><th>SPEK TAMBAHAN</th><th>DEVISI</th><th>PENGGUNA</th><th>KETERANGAN</th><th>DYMO</th>';
    const buildRows = () =>
      sortedData
        .map(
          (item, idx) =>
            `<tr><td>${idx + 1}</td><td>${formatDateDisplay(item.tanggal)}</td><td>${(item.namaInventaris || item.kode || '-').toUpperCase()}</td><td>${(item.namaBarang || '-').toUpperCase()}</td><td>${(item.merk || '-').toUpperCase()}</td><td>${(item.spekTambahan || '-').toUpperCase()}</td><td>${(item.divisi || '-').toUpperCase()}</td><td>${(item.pengguna || item.user || '-').toUpperCase()}</td><td>${(item.keterangan || '-').toUpperCase()}</td><td>${(item.noDymo || '-').toUpperCase()}</td></tr>`
        )
        .join('');

    if (type === 'xls') {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;} th,td{border:1px solid #000;padding:6px;text-align:center;vertical-align:middle;} th{background:#f0f0f0;font-weight:bold;font-size:13px;}</style></head><body><h3>${title}</h3><table border="1"><thead><tr>${thHead}</tr></thead><tbody>${buildRows()}</tbody></table></body></html>`;
      downloadXls(`laporan_pembelian_inventaris_${Date.now()}.xls`, html);
    } else if (type === 'csv') {
      const header = ['NO', 'TGL PEMBELIAN', 'NAMA INVENTARIS', 'NAMA BARANG', 'MERK', 'SPEK TAMBAHAN', 'DEVISI', 'PENGGUNA', 'KETERANGAN', 'DYMO'];
      const csv = [header.map((h) => `"${h}"`).join(',')];
      sortedData.forEach((item, idx) => {
        csv.push(
          [
            `"${idx + 1}"`,
            `"${formatDateDisplay(item.tanggal)}"`,
            `"${(item.namaInventaris || item.kode || '-').toUpperCase()}"`,
            `"${(item.namaBarang || '-').toUpperCase()}"`,
            `"${(item.merk || '-').toUpperCase()}"`,
            `"${(item.spekTambahan || '-').toUpperCase()}"`,
            `"${(item.divisi || '-').toUpperCase()}"`,
            `"${(item.pengguna || item.user || '-').toUpperCase()}"`,
            `"${(item.keterangan || '-').toUpperCase()}"`,
            `"${(item.noDymo || '-').toUpperCase()}"`,
          ].join(',')
        );
      });
      downloadCsv(`laporan_pembelian_inventaris_${Date.now()}.csv`, csv.join('\n'));
    } else if (type === 'pdf') {
      const style =
        'body{font-family:sans-serif;font-size:10px;text-transform:uppercase;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #999;padding:4px;text-align:center;vertical-align:middle;font-size:10px;} th{background:#eee;font-weight:bold;font-size:11px;}';
      printHtmlPdf(
        'LAPORAN PEMBELIAN INVENTARIS',
        style,
        `<h2>${title}</h2><table border="1"><thead><tr>${thHead}</tr></thead><tbody>${buildRows()}</tbody></table>`,
        1200
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 mb-2">
            <ShoppingCart className="w-3 h-3 mr-1.5 text-emerald-600" />
            PEMBELIAN INVENTARIS
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">LAPORAN PEMBELIAN INVENTARIS</h1>
          <p className="text-sm text-zinc-500 mt-0.5">PENCATATAN PEMBELIAN BARANG INVENTARIS BARU.</p>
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
              onClick={() => deleteAllData('pembelianData', 'DATA PEMBELIAN INVENTARIS')}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              HAPUS SEMUA
            </button>
          )}
          {currentUserRole !== 'MANAJEMEN' && (
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-900 hover:bg-black text-white text-xs font-medium rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              TAMBAH PEMBELIAN
            </button>
          )}
          <ExportDropdown onExport={exportTable} />
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-wrap items-center justify-center gap-4 text-xs">
        {(currentUserRole === 'MANAJEMEN' || currentUserRole === 'ADMIN') && (
          <div className="flex items-center space-x-3">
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
        <div className="flex items-center space-x-3">
          <span className="font-semibold text-zinc-500 uppercase">FILTER DIVISI:</span>
          <select
            value={filterDivisi}
            onChange={(e) => setFilterDivisi(e.target.value)}
            className="bg-zinc-100 border border-zinc-200 rounded-xl px-4 py-2 font-bold text-zinc-800 outline-none uppercase"
          >
            <option value="ALL">SEMUA DIVISI</option>
            {DIVISI_OPTIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center space-x-2 bg-zinc-100 px-3 py-1.5 rounded-xl">
          <span className="font-semibold text-zinc-500 uppercase">CARI:</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="NAMA BARANG / MERK / DYMO..."
            className="bg-transparent outline-none font-bold text-zinc-800 text-xs uppercase w-52"
          />
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-zinc-900">TABEL PEMBELIAN INVENTARIS</h3>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {sortedData.length} DATA
          </span>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[13px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200">TGL PEMBELIAN</th>
                <th className="py-3 px-3 border-r border-zinc-200">NAMA INVENTARIS</th>
                <th className="py-3 px-3 border-r border-zinc-200">NAMA BARANG</th>
                <th className="py-3 px-3 border-r border-zinc-200">MERK</th>
                <th className="py-3 px-3 border-r border-zinc-200">SPEK TAMBAHAN</th>
                <th className="py-3 px-3 border-r border-zinc-200">DEVISI</th>
                <th className="py-3 px-3 border-r border-zinc-200">PENGGUNA</th>
                <th className="py-3 px-3 border-r border-zinc-200">KETERANGAN</th>
                <th className="py-3 px-3 border-r border-zinc-200">DYMO</th>
                {(currentUserRole === 'ADMIN' || currentUserRole === 'MANAJEMEN') && (
                  <th className="py-3 px-3 border-r border-zinc-200">AKUN</th>
                )}
                {currentUserRole !== 'MANAJEMEN' && <th className="py-3 px-3 text-right">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {sortedData.map((item, idx) => (
                <tr key={item.firebaseKey} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono font-medium">{formatDateDisplay(item.tanggal)}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-semibold text-zinc-900">{(item.namaInventaris || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-semibold">{(item.namaBarang || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200">{(item.merk || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 max-w-xs truncate">{(item.spekTambahan || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold">{(item.divisi || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-medium">{(item.pengguna || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 max-w-xs truncate">{(item.keterangan || '-').toUpperCase()}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold">{(item.noDymo || '-').toUpperCase()}</td>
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
                      <button onClick={() => deletePembelian(item.firebaseKey)} className="text-zinc-400 hover:text-rose-600 transition cursor-pointer" title="HAPUS">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {sortedData.length === 0 && (
                <tr>
                  <td colSpan={currentUserRole === 'MANAJEMEN' ? 11 : 12} className="py-12 text-center text-xs text-zinc-400">
                    BELUM ADA DATA PEMBELIAN INVENTARIS.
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
            <h3 className="text-lg font-bold text-zinc-900">IMPORT DATA DARI EXCEL/CSV</h3>
          </div>
          <div className="p-4 border-2 border-dashed border-zinc-200 rounded-2xl bg-zinc-50 text-center">
            <input type="file" id="csvFileInput" accept=".csv" className="hidden" onChange={handleCsvUpload} />
            <label htmlFor="csvFileInput" className="cursor-pointer block space-y-2">
              <FileSpreadsheet className="w-8 h-8 mx-auto text-zinc-400" />
              <p className="font-bold text-zinc-600">KLIK UNTUK PILIH FILE .CSV</p>
              <p className="text-zinc-400 text-[10px]">
                PASTIKAN URUTAN KOLOM SESUAI TABEL: <br />
                TGL, NAMA INVENTARIS, NAMA BARANG, MERK, SPEK, DEVISI, PENGGUNA, KETERANGAN, DYMO
              </p>
            </label>
          </div>
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl">
            <p className="text-amber-800 font-bold mb-1 uppercase">PETUNJUK:</p>
            <ol className="list-decimal list-inside text-amber-700 space-y-1">
              <li>Copy data screenshot ke Excel</li>
              <li>Simpan Excel sebagai format <b>CSV (Comma Delimited)</b></li>
              <li>Upload file tersebut di sini</li>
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
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="max-w-lg">
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center space-x-2">
            <ShoppingCart className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-zinc-900">
              {isEditMode ? 'EDIT PEMBELIAN INVENTARIS' : 'TAMBAH PEMBELIAN INVENTARIS'}
            </h3>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">TGL PEMBELIAN</label>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none font-mono font-bold" required />
          </div>
          <SearchableDropdown
            label="NAMA INVENTARIS"
            value={namaInventaris}
            onChange={setNamaInventaris}
            options={namaInventarisList}
            placeholder="Cth. MODEM, PRINTER, HARDDISK..."
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-bold"
            required
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">NAMA BARANG</label>
            <input
              type="text"
              value={namaBarang}
              onChange={(e) => setNamaBarang(e.target.value.toUpperCase())}
              placeholder="Cth. SWITCH HUB / ROUTER WIFI"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">MERK</label>
              <input
                type="text"
                value={merk}
                onChange={(e) => setMerk(e.target.value.toUpperCase())}
                placeholder="Cth. TP-LINK / EPSON"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-zinc-600 mb-1">DYMO</label>
              <input
                type="text"
                value={noDymo}
                onChange={(e) => setNoDymo(e.target.value.toUpperCase())}
                placeholder="Cth. SN.SUB.PRT..."
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-mono font-bold"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">SPEK TAMBAHAN</label>
            <textarea
              value={spek}
              onChange={(e) => setSpek(e.target.value.toUpperCase())}
              rows={2}
              placeholder="Cth. 8 PORT / L-121"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium"
            />
          </div>
          <SearchableDropdown
            label="DEVISI"
            value={divisi}
            onChange={setDivisi}
            options={divisiList}
            placeholder="Cth. UMUM, DOMESTIK, DARAT..."
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-bold"
            required
          />
          <SearchableDropdown
            label="PENGGUNA"
            value={pengguna}
            onChange={setPengguna}
            options={userList}
            placeholder="KETIK NAMA PENGGUNA (OPSIONAL)"
            inputClassName="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-8 text-sm outline-none uppercase font-medium"
          />
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">KETERANGAN</label>
            <textarea
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value.toUpperCase())}
              rows={2}
              placeholder="Cth. PENGGANTIAN UNIT LAMA"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none uppercase font-medium"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-medium transition cursor-pointer">
              BATAL
            </button>
            <button onClick={savePembelian} className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-medium transition cursor-pointer">
              {isEditMode ? 'PERBARUI DATA' : 'SIMPAN DATA'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
