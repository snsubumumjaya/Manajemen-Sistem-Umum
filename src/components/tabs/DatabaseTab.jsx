import React, { useEffect, useMemo, useState } from 'react';
import {
  DatabaseBackup,
  Layers,
  Rows3,
  HardDriveDownload,
  ShieldCheck,
  DownloadCloud,
  Table2,
  CheckCircle2,
  ClipboardCopy,
  UploadCloud,
  Lock,
  FileJson2,
  Info,
  History,
  Download,
} from 'lucide-react';
import { db } from '../../firebase/db';
import { useApp } from '../../context/AppContext';
import { DB_COLLECTIONS, MODULES } from '../../constants/modules';

export default function DatabaseTab() {
  const app = useApp();
  const { currentUser, currentUserRole, currentUserRoleLabel, setActiveTableCount } = app;

  const [dbBackupLoading, setDbBackupLoading] = useState(false);
  const [dbBackupInfo, setDbBackupInfo] = useState('');
  const [dbLastBackup, setDbLastBackup] = useState(() => localStorage.getItem('db_last_backup') || '');
  const [dbImportMode, setDbImportMode] = useState('merge');
  const [dbImportConfirm, setDbImportConfirm] = useState(false);
  const [dbImportLoading, setDbImportLoading] = useState(false);
  const [dbImportFileName, setDbImportFileName] = useState('');
  const [dbImportSize, setDbImportSize] = useState('');
  const [dbImportPreview, setDbImportPreview] = useState('');
  const [dbImportMeta, setDbImportMeta] = useState('');
  const [dbImportData, setDbImportData] = useState(null);
  const [dbImportResult, setDbImportResult] = useState('');
  const [dbImportOk, setDbImportOk] = useState(false);

  // Map moduleData collection -> state object
  const collectionMap = useMemo(() => {
    const map = {
      users: app.users,
      inventaris: app.inventaris,
      armadaData: app.armadaData,
      aparData: app.aparData,
      laporanPenanganans: app.laporanPenanganans,
      laporanPenangananLuar: app.laporanPenangananLuar,
      pembelianData: app.pembelianData,
      backupUsers: app.backupUsers,
      backupDetail: app.backupDetail,
      maintanceData: app.maintanceData,
      airData: app.airData,
      gpsData: app.gpsData,
      orbitData: app.orbitData,
      upsData: app.upsData,
      sparepartData: app.sparepartData,
      penanganans: app.penanganans,
      systemUsers: app.systemUsers,
    };
    Object.values(MODULES).forEach((m) => {
      map[m.collection] = app.moduleData[m.key] || {};
    });
    return map;
  }, [app]);

  const dbCounts = useMemo(() => {
    const out = {};
    DB_COLLECTIONS.forEach((c) => {
      const v = collectionMap[c.node];
      out[c.node] = v && typeof v === 'object' ? Object.keys(v).length : 0;
    });
    return out;
  }, [collectionMap]);

  const dbTotalRecords = useMemo(
    () => Object.values(dbCounts).reduce((a, b) => a + (b || 0), 0),
    [dbCounts]
  );

  useEffect(() => {
    setActiveTableCount(dbTotalRecords);
  }, [dbTotalRecords, setActiveTableCount]);

  const buildFullBackupObject = () => {
    const data = {};
    DB_COLLECTIONS.forEach((c) => {
      data[c.node] = collectionMap[c.node] || {};
    });
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return {
      meta: {
        app: 'SUPPORT UMUM - DATABASE BACKUP',
        version: 1,
        exportedAt: now.toISOString(),
        exportedAtLocal: `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ${pad(
          now.getHours()
        )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
        exportedBy: currentUser || 'ADMIN',
        exportedRole: currentUserRole || 'ADMIN',
        totalRecords: Object.values(data).reduce((a, v) => a + (v ? Object.keys(v).length : 0), 0),
      },
      data,
    };
  };

  const dbEstimatedSize = useMemo(() => {
    try {
      const s = JSON.stringify(buildFullBackupObject()).length;
      if (s < 1024) return s + ' B';
      if (s < 1024 * 1024) return (s / 1024).toFixed(1) + ' KB';
      return (s / (1024 * 1024)).toFixed(2) + ' MB';
    } catch (e) {
      return '-';
    }
  }, [collectionMap]);

  const downloadJsonFile = (filename, obj) => {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const backupAllDatabase = () => {
    setDbBackupLoading(true);
    setDbBackupInfo('');
    setTimeout(() => {
      try {
        const payload = buildFullBackupObject();
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const fname = `BACKUP-SUPPORT-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
          now.getHours()
        )}${pad(now.getMinutes())}.json`;
        downloadJsonFile(fname, payload);
        const label = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(
          now.getHours()
        )}:${pad(now.getMinutes())}`;
        setDbLastBackup(label);
        localStorage.setItem('db_last_backup', label);
        setDbBackupInfo(`BERHASIL! ${payload.meta.totalRecords.toLocaleString('id-ID')} RECORD TERSIMPAN KE ${fname}`);
      } catch (e) {
        setDbBackupInfo('');
        alert('GAGAL MEMBUAT BACKUP: ' + e.message);
      }
      setDbBackupLoading(false);
    }, 400);
  };

  const exportDbNode = (node) => {
    const col = DB_COLLECTIONS.find((c) => c.node === node);
    const label = col ? col.label : node.toUpperCase();
    const payload = {
      meta: {
        app: 'SUPPORT UMUM - BACKUP PER TABEL',
        table: node,
        label,
        exportedAt: new Date().toISOString(),
        exportedBy: currentUser || 'ADMIN',
      },
      data: { [node]: collectionMap[node] || {} },
    };
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    downloadJsonFile(
      `BACKUP-${node.toUpperCase()}-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}.json`,
      payload
    );
  };

  const copyBackupSummary = () => {
    const lines = [
      `RINGKASAN DATABASE SUPPORT - ${new Date().toLocaleString('id-ID')}`,
      `OLEH: ${currentUser} (${currentUserRole})`,
      `TOTAL: ${dbTotalRecords.toLocaleString('id-ID')} RECORD`,
      '------------------------------',
      ...DB_COLLECTIONS.map((c) => `${c.label}: ${(dbCounts[c.node] || 0).toLocaleString('id-ID')}`),
    ];
    const txt = lines.join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(txt).then(() => alert('RINGKASAN BERHASIL DISALIN!')).catch(() => alert(txt));
    } else {
      alert(txt);
    }
  };

  const handleDbFileSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    setDbImportResult('');
    setDbImportOk(false);
    setDbImportData(null);
    setDbImportPreview('');
    setDbImportMeta('');
    if (!file) {
      setDbImportFileName('');
      return;
    }
    setDbImportFileName(file.name.toUpperCase());
    const kb = file.size / 1024;
    setDbImportSize(kb < 1024 ? kb.toFixed(1) + ' KB' : (kb / 1024).toFixed(2) + ' MB');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        let dataObj = null;
        let meta = null;
        if (parsed && parsed.data && typeof parsed.data === 'object') {
          dataObj = parsed.data;
          meta = parsed.meta || null;
        } else if (parsed && typeof parsed === 'object') {
          dataObj = parsed;
        }
        const known = DB_COLLECTIONS.map((c) => c.node);
        const found = Object.keys(dataObj || {}).filter((k) => known.includes(k));
        if (found.length === 0) throw new Error('FILE TIDAK MENGANDUNG KOLEKSI YANG DIKENAL.');
        let total = 0;
        found.forEach((k) => {
          const v = dataObj[k];
          if (v && typeof v === 'object') total += Object.keys(v).length;
        });
        setDbImportData(dataObj);
        setDbImportPreview(`${found.length} KOLEKSI • ${total.toLocaleString('id-ID')} RECORD`);
        setDbImportMeta(
          meta && (meta.exportedAtLocal || meta.exportedAt)
            ? String(meta.exportedAtLocal || meta.exportedAt).toUpperCase() +
                (meta.exportedBy ? ' • OLEH ' + String(meta.exportedBy).toUpperCase() : '')
            : '-'
        );
      } catch (err) {
        setDbImportData(null);
        setDbImportPreview('');
        setDbImportOk(false);
        setDbImportResult('FILE TIDAK VALID: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const restoreDatabase = async () => {
    if (currentUserRole !== 'ADMIN') { alert('HANYA ADMIN YANG DAPAT MELAKUKAN RESTORE!'); return; }
    if (!dbImportData) { alert('PILIH FILE BACKUP .JSON DULU!'); return; }
    if (!dbImportConfirm) { alert('CENTANG PERSETUJUAN DULU SEBAGAI TANDA KAMU SUDAH BACKUP TERBARU!'); return; }
    const modeTxt =
      dbImportMode === 'replace' ? 'TIMPA SEMUA (DATA LAMA DIHAPUS DULU)' : 'GABUNG (DATA LAMA TETAP ADA)';
    if (!window.confirm(`MULAI RESTORE DENGAN MODE:\n${modeTxt}\n\nLANJUTKAN?`)) return;
    if (dbImportMode === 'replace') {
      const ketik = window.prompt('MODE TIMPA SANGAT BERISIKO.\nKETIK "RESTORE" UNTUK LANJUT:');
      if ((ketik || '') !== 'RESTORE') {
        alert('RESTORE DIBATALKAN. DATA AMAN.');
        return;
      }
    }
    setDbImportLoading(true);
    setDbImportResult('');
    try {
      const known = DB_COLLECTIONS.map((c) => c.node);
      const jobs = [];
      for (const node of known) {
        if (!(node in dbImportData)) continue;
        const val = dbImportData[node] || {};
        if (dbImportMode === 'replace') {
          jobs.push(db.ref(node).set(val));
        } else if (val && typeof val === 'object' && Object.keys(val).length > 0) {
          jobs.push(db.ref(node).update(val));
        }
      }
      await Promise.all(jobs);
      setDbImportOk(true);
      setDbImportResult(`RESTORE SELESAI! ${jobs.length} KOLEKSI BERHASIL DIPULIHKAN (${dbImportMode.toUpperCase()}).`);
      setDbImportConfirm(false);
    } catch (e) {
      setDbImportOk(false);
      setDbImportResult('GAGAL RESTORE: ' + e.message);
    }
    setDbImportLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 mb-2">
            <DatabaseBackup className="w-3 h-3 mr-1.5 text-emerald-600" />
            DATABASE • BACKUP &amp; RESTORE
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">DATABASE MANAGER</h1>
          <p className="text-sm text-zinc-500 mt-0.5">BACKUP SELURUH DATA FIREBASE KE FILE JSON &amp; KEMBALIKAN KAPAN SAJA.</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border ${
              dbLastBackup ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-zinc-100 text-zinc-500 border-zinc-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${dbLastBackup ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`} />
            <span>{dbLastBackup ? `TERAKHIR: ${dbLastBackup}` : 'BELUM PERNAH BACKUP'}</span>
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-3">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">TOTAL KOLEKSI</p>
          <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{DB_COLLECTIONS.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center mb-3">
            <Rows3 className="w-5 h-5 text-white" />
          </div>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">TOTAL RECORD</p>
          <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{dbTotalRecords.toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center mb-3">
            <HardDriveDownload className="w-5 h-5 text-white" />
          </div>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">UKURAN ESTIMASI</p>
          <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{dbEstimatedSize}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center mb-3">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">AKSES RESTORE</p>
          <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{currentUserRoleLabel}</p>
        </div>
      </div>

      {/* Backup & Restore Cards */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-grid place-items-center w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200">
              <DownloadCloud className="w-5 h-5 text-emerald-600" />
            </span>
            <div>
              <h3 className="text-base font-bold text-zinc-900">1. BACKUP SELURUH DATA</h3>
              <p className="text-xs text-zinc-500">UNDUH SEMUA KOLEKSI JADI 1 FILE .JSON.</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-xs space-y-2 max-h-52 overflow-y-auto">
            {DB_COLLECTIONS.map((c) => (
              <div key={c.node} className="flex items-center justify-between gap-2 py-1 border-b border-zinc-100 last:border-0">
                <span className="font-bold text-zinc-700 flex items-center gap-2">
                  <Table2 className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{c.label}</span>
                </span>
                <span className="font-mono font-bold text-zinc-900 bg-white border border-zinc-200 rounded-md px-2 py-0.5">
                  {(dbCounts[c.node] || 0).toLocaleString('id-ID')} DATA
                </span>
              </div>
            ))}
          </div>
          {dbBackupInfo && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{dbBackupInfo}</span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={backupAllDatabase}
              disabled={dbBackupLoading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-zinc-900 hover:bg-black disabled:opacity-50 text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4" />
              <span>{dbBackupLoading ? 'MENYIAPKAN FILE...' : 'DOWNLOAD BACKUP (.JSON)'}</span>
            </button>
            <button
              onClick={copyBackupSummary}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              <ClipboardCopy className="w-4 h-4" /> SALIN RINGKASAN
            </button>
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            FILE BERISI TANGGAL BACKUP, AKUN PELAKU &amp; SELURUH KOLEKSI. SIMPAN DI GOOGLE DRIVE / FLASHDISK SECARA BERKALA.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-rose-200/70 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-grid place-items-center w-9 h-9 rounded-xl bg-rose-50 border border-rose-200">
              <UploadCloud className="w-5 h-5 text-rose-600" />
            </span>
            <div>
              <h3 className="text-base font-bold text-zinc-900">2. RESTORE / IMPOR BACKUP</h3>
              <p className="text-xs text-zinc-500">KEMBALIKAN DATA DARI FILE .JSON.</p>
            </div>
          </div>
          {currentUserRole !== 'ADMIN' && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>HANYA ADMIN YANG DAPAT MELAKUKAN RESTORE. AKUN KAMU ({currentUserRoleLabel}) HANYA BISA BACKUP.</span>
            </div>
          )}
          <div
            className={`p-4 border-2 border-dashed rounded-2xl text-center transition ${
              dbImportFileName ? 'border-emerald-300 bg-emerald-50/50' : 'border-zinc-200 bg-zinc-50'
            }`}
          >
            <input type="file" id="dbImportInput" accept=".json,application/json" className="hidden" onChange={handleDbFileSelect} />
            <label
              htmlFor="dbImportInput"
              className={`cursor-pointer block space-y-2 ${currentUserRole !== 'ADMIN' ? 'pointer-events-none opacity-50' : ''}`}
            >
              <FileJson2 className={`w-8 h-8 mx-auto ${dbImportFileName ? 'text-emerald-600' : 'text-zinc-400'}`} />
              <p className={`font-bold text-xs ${dbImportFileName ? 'text-emerald-800' : 'text-zinc-600'}`}>
                {dbImportFileName || 'KLIK UNTUK PILIH FILE BACKUP .JSON'}
              </p>
              <p className="text-zinc-400 text-[10px]">
                {dbImportFileName ? `${dbImportSize} • ${dbImportPreview}` : 'FORMAT: HASIL BACKUP DARI MENU INI (MAX ±20MB)'}
              </p>
            </label>
          </div>
          {dbImportPreview && (
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs space-y-1">
              <p className="font-bold text-zinc-800">ISI FILE: {dbImportPreview}</p>
              <p className="text-zinc-500">TANGGAL BACKUP: {dbImportMeta || '-'}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <button
              onClick={() => setDbImportMode('merge')}
              disabled={currentUserRole !== 'ADMIN'}
              className={`border rounded-xl px-3 py-2.5 transition cursor-pointer ${
                dbImportMode === 'merge' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-600 border-zinc-200'
              }`}
            >
              GABUNG (AMAN)
            </button>
            <button
              onClick={() => setDbImportMode('replace')}
              disabled={currentUserRole !== 'ADMIN'}
              className={`border rounded-xl px-3 py-2.5 transition cursor-pointer ${
                dbImportMode === 'replace' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-zinc-600 border-zinc-200'
              }`}
            >
              TIMPA SEMUA
            </button>
          </div>
          <p className={`text-[11px] leading-relaxed ${dbImportMode === 'replace' ? 'text-rose-600 font-bold' : 'text-zinc-400'}`}>
            {dbImportMode === 'replace'
              ? 'MODE TIMPA: SELURUH DATA LAMA PADA KOLEKSI TERPILIH AKAN DIHAPUS DULU!'
              : 'MODE GABUNG: DATA BARU DITAMBAHKAN, DATA LAMA TETAP AMAN.'}
          </p>
          <label className={`flex items-start gap-2 text-xs cursor-pointer ${currentUserRole !== 'ADMIN' ? 'opacity-50 pointer-events-none' : ''}`}>
            <input
              type="checkbox"
              checked={dbImportConfirm}
              onChange={(e) => setDbImportConfirm(e.target.checked)}
              className="mt-0.5 rounded border-zinc-300 text-zinc-900 focus:ring-0"
            />
            <span className="text-zinc-600 font-medium">
              SAYA PAHAM RISIKONYA &amp; SUDAH PUNYA BACKUP TERBARU SEBELUM RESTORE.
            </span>
          </label>
          {dbImportResult && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                dbImportOk ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-700'
              }`}
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>{dbImportResult}</span>
            </div>
          )}
          <button
            onClick={restoreDatabase}
            disabled={currentUserRole !== 'ADMIN' || dbImportLoading || !dbImportData}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              currentUserRole !== 'ADMIN' || !dbImportData
                ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                : 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20'
            }`}
          >
            <History className="w-4 h-4" />
            <span>{dbImportLoading ? 'MEMULIHKAN DATA...' : 'MULAI RESTORE SEKARANG'}</span>
          </button>
        </div>
      </div>

      {/* Backup per table */}
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-zinc-900">3. BACKUP PER TABEL</h3>
            <p className="text-xs text-zinc-500">UNDUH SATU KOLEKSI SAJA JIKA TIDAK BUTUH SEMUANYA.</p>
          </div>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-lg font-semibold">
            MENAMPILKAN {DB_COLLECTIONS.length} KOLEKSI
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-zinc-200 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-zinc-800 font-extrabold text-[12px] text-center border-b border-zinc-200">
                <th className="py-3 px-3 border-r border-zinc-200">NO</th>
                <th className="py-3 px-3 border-r border-zinc-200 text-left">NAMA KOLEKSI</th>
                <th className="py-3 px-3 border-r border-zinc-200">NODE FIREBASE</th>
                <th className="py-3 px-3 border-r border-zinc-200">JUMLAH</th>
                <th className="py-3 px-3 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs text-center align-middle">
              {DB_COLLECTIONS.map((c, idx) => (
                <tr key={c.node} className="hover:bg-zinc-50/60 transition">
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold">{idx + 1}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-bold text-left">{c.label}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono text-zinc-500">{c.node}</td>
                  <td className="py-3 px-3 border-r border-zinc-200 font-mono font-bold">
                    {(dbCounts[c.node] || 0).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      onClick={() => exportDbNode(c.node)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-black text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
          <span className="font-bold">TIPS AMAN:</span> BACKUP RUTIN SEMINGGU SEKALI, SIMPAN MINIMAL 2 SALINAN (LAPTOP + DRIVE), DAN UJI RESTORE DI JAM SEPI. JANGAN BAGIKAN FILE BACKUP KARENA BERISI SELURUH DATA OPERASIONAL.
        </div>
      </div>
    </div>
  );
}
