// @ts-nocheck
/* eslint-disable */
// ============================================================
// MODUL TAMBAHAN: HRD • INVENTARIS • ATK • ARMADA (STOK BARANG)
// + penguat login (anti brute-force, captcha, sesi).
// Membungkus dashApp() dari ./app tanpa mengubah isinya.
// ============================================================
import firebase from "@/lib/firebase";
import lucide from "./lucide";
import { sha256Hex } from "./app";

// ============================================================
(function () {
  'use strict';

  // ---------- SKEMA MODUL ----------
  // key: id tab (dipakai di activeTab)  •  collection: nama koleksi Firestore
  const M = (key, collection, title, desc, badge, fields, icon) => ({
    key, collection, title, desc, badge, icon, fields
  });

  const ABSEN_STATUS = ['HADIR', 'IZIN', 'SAKIT', 'ALPHA', 'DINAS LUAR'];
  const CUTI_JENIS = ['CUTI TAHUNAN', 'CUTI SAKIT', 'IZIN', 'CUTI KHUSUS', 'LAINNYA'];
  const CUTI_STATUS = ['MENUNGGU', 'DISETUJUI', 'DITOLAK'];
  const STOK_FIELDS = [
    { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
    { k: 'merk', label: 'MERK / TIPE', type: 'text', req: false },
    { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
    { k: 'stok', label: 'STOK', type: 'number', req: true },
    { k: 'stokMin', label: 'STOK MINIMUM', type: 'number', req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
  ];

  const MODULES = {
    hrd_biodata: M('hrd_biodata', 'hrdBiodata', 'BIODATA KARYAWAN', 'DATA INDUK KARYAWAN & RIWAYAT KEPEGAWAIAN.', ['HRD', 'BIODATA'], [
      { k: 'nik', label: 'NIK', type: 'text', req: true },
      { k: 'noKk', label: 'NO KK', type: 'text', req: false },
      { k: 'nama', label: 'NAMA KARYAWAN', type: 'text', req: true },
      { k: 'divisi', label: 'DIVISI', type: 'text', req: false },
      { k: 'jabatan', label: 'JABATAN', type: 'text', req: false },
      { k: 'noHp', label: 'NO. HP', type: 'text', req: false },
      { k: 'tglMasuk', label: 'TANGGAL MASUK', type: 'date', req: false },
      { k: 'status', label: 'STATUS KEPEGAWAIAN', type: 'select', options: ['TETAP', 'KONTRAK', 'MAGANG'], req: false },
      { k: 'statusAktif', label: 'STATUS AKTIF', type: 'select', options: ['AKTIF', 'TIDAK AKTIF'], req: false },
      { k: 'alamat', label: 'ALAMAT', type: 'textarea', req: false }
    ]),
    hrd_absensi: M('hrd_absensi', 'hrdAbsensi', 'ABSENSI KARYAWAN', 'CATATAN KEHADIRAN HARIAN KARYAWAN.', ['HRD', 'ABSENSI'], [
      { k: 'tanggal', label: 'TANGGAL', type: 'date', req: true },
      { k: 'nama', label: 'NAMA KARYAWAN', type: 'text', req: true },
      { k: 'divisi', label: 'DIVISI', type: 'text', req: false },
      { k: 'status', label: 'STATUS', type: 'select', options: ABSEN_STATUS, req: true },
      { k: 'jamMasuk', label: 'JAM MASUK', type: 'text', req: false },
      { k: 'jamKeluar', label: 'JAM KELUAR', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),
    hrd_cuti: M('hrd_cuti', 'hrdCuti', 'CUTI KARYAWAN', 'PENGAJUAN & PERSETUJUAN CUTI KARYAWAN.', ['HRD', 'CUTI'], [
      { k: 'nama', label: 'NAMA KARYAWAN', type: 'text', req: true },
      { k: 'jenis', label: 'JENIS CUTI', type: 'select', options: CUTI_JENIS, req: true },
      { k: 'tglMulai', label: 'TANGGAL MULAI', type: 'date', req: true },
      { k: 'tglSelesai', label: 'TANGGAL SELESAI', type: 'date', req: false },
      { k: 'status', label: 'STATUS', type: 'select', options: CUTI_STATUS, req: false },
      { k: 'alasan', label: 'ALASAN / KETERANGAN', type: 'textarea', req: false }
    ]),
    hrd_surat: M('hrd_surat', 'hrdSurat', 'SURAT PENTING', 'ARSIP SURAT PENTING PERUSAHAAN.', ['HRD', 'SURAT'], [
      { k: 'jenisSurat', label: 'JENIS SURAT', type: 'text', req: true },
      { k: 'nomor', label: 'NOMOR SURAT', type: 'text', req: false },
      { k: 'tanggal', label: 'TANGGAL SURAT', type: 'date', req: false },
      { k: 'perihal', label: 'PERIHAL', type: 'text', req: true },
      { k: 'kepada', label: 'KEPADA / TUJUAN', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),

    inv_data: M('inv_data', 'inventarisData', 'DATA INVENTARIS', 'PENDATAAN SELURUH BARANG INVENTARIS.', ['INVENTARIS'], [
      { k: 'kode', label: 'KODE BARANG', type: 'text', req: true },
      { k: 'nama', label: 'NAMA BARANG', type: 'text', req: true },
      { k: 'kategori', label: 'KATEGORI', type: 'text', req: false },
      { k: 'jumlah', label: 'JUMLAH', type: 'number', req: false },
      { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
      { k: 'lokasi', label: 'LOKASI', type: 'text', req: false },
      { k: 'kondisi', label: 'KONDISI', type: 'select', options: ['BAIK', 'RUSAK RINGAN', 'RUSAK BERAT'], req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),

    atk_keluar_masuk: M('atk_keluar_masuk', 'atkKeluarMasuk', 'ATK KELUAR MASUK', 'CATATAN BARANG ATK YANG MASUK & KELUAR.', ['ATK', 'KELUAR MASUK'], [
      { k: 'tanggal', label: 'TANGGAL', type: 'date', req: true },
      { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
      { k: 'jenis', label: 'JENIS', type: 'select', options: ['MASUK', 'KELUAR'], req: true },
      { k: 'jumlah', label: 'JUMLAH', type: 'number', req: true },
      { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
      { k: 'petugas', label: 'PETUGAS', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),
    atk_pembelian: M('atk_pembelian', 'atkPembelian', 'PEMBELIAN ATK', 'RIWAYAT PEMBELIAN ALAT TULIS KANTOR.', ['ATK', 'PEMBELIAN'], [
      { k: 'tanggal', label: 'TANGGAL PEMBELIAN', type: 'date', req: true },
      { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
      { k: 'jumlah', label: 'JUMLAH', type: 'number', req: true },
      { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
      { k: 'harga', label: 'HARGA (RP)', type: 'number', req: false },
      { k: 'supplier', label: 'SUPPLIER / TOKO', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),
    atk_pemakaian: M('atk_pemakaian', 'atkPemakaian', 'PEMAKAIAN ATK', 'CATATAN PEMAKAIAN ATK PER DIVISI / KARYAWAN.', ['ATK', 'PEMAKAIAN'], [
      { k: 'tanggal', label: 'TANGGAL', type: 'date', req: true },
      { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
      { k: 'jumlah', label: 'JUMLAH', type: 'number', req: true },
      { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
      { k: 'pemakai', label: 'PEMAKAI', type: 'text', req: false },
      { k: 'divisi', label: 'DIVISI', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),
    atk_stok: M('atk_stok', 'atkStok', 'STOK ATK', 'POSISI STOK ALAT TULIS KANTOR SAAT INI.', ['ATK', 'STOK'], STOK_FIELDS.map(f => f.k === 'merk' ? { k: 'lokasi', label: 'LOKASI / RAK', type: 'text', req: false } : f)),

    armada_stok_minyakrem: M('armada_stok_minyakrem', 'stokMinyakRem', 'STOK MINYAK REM', 'PERSEDIAAN MINYAK REM ARMADA.', ['ARMADA', 'STOK BARANG'], STOK_FIELDS),
    armada_stok_oli: M('armada_stok_oli', 'stokOli', 'STOK OLI', 'PERSEDIAAN OLI MESIN & GARDU ARMADA.', ['ARMADA', 'STOK BARANG'], STOK_FIELDS),
    armada_stok_filteroli: M('armada_stok_filteroli', 'stokFilterOli', 'STOK FILTER OLI', 'PERSEDIAAN FILTER OLI ARMADA.', ['ARMADA', 'STOK BARANG'], STOK_FIELDS),
    armada_stok_filtersolar: M('armada_stok_filtersolar', 'stokFilterSolar', 'STOK FILTER SOLAR', 'PERSEDIAAN FILTER SOLAR ARMADA.', ['ARMADA', 'STOK BARANG'], STOK_FIELDS),
    cctv: M('cctv', 'cctvHistory', 'HISTORY CCTV', 'RIWAYAT KONDISI & KERUSAKAN CCTV.', ['LAPORAN', 'CCTV'], [
      { k: 'merk', label: 'MERK', type: 'text', req: true },
      { k: 'spesifikasi', label: 'SPESIFIKASI', type: 'text', req: false },
      { k: 'posisi', label: 'POSISI', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
      { k: 'kondisi', label: 'KONDISI', type: 'select', options: ['BAIK', 'RUSAK RINGAN', 'RUSAK BERAT', 'MATI'], req: false },
      { k: 'kerusakan', label: 'KERUSAKAN', type: 'textarea', req: false }
    ]),
    inv_history: M('inv_history', 'inventarisHistory', 'HISTORY INVENTARIS', 'RIWAYAT PERPINDAHAN & KONDISI BARANG INVENTARIS.', ['LAPORAN', 'INVENTARIS'], [
      { k: 'kodeInventaris', label: 'KODE INVENTARIS', type: 'text', req: true },
      { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
      { k: 'kodeUser', label: 'KODE & USER', type: 'userkode', req: false },
      { k: 'posisiAwal', label: 'POSISI AWAL', type: 'text', req: false },
      { k: 'posisiTerakhir', label: 'POSISI TERAKHIR', type: 'text', req: false },
      { k: 'kondisi', label: 'KONDISI', type: 'select', options: ['BAIK', 'RUSAK RINGAN', 'RUSAK BERAT', 'HILANG'], req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ])
  };

  // Grup menu sidebar -> tab yang membuat grup otomatis terbuka
  const GROUPS = {
    hrd: ['hrd_biodata', 'hrd_absensi', 'hrd_cuti', 'hrd_surat'],
    inventarisBaru: ['inv_data'],
    atk: ['atk_keluar_masuk', 'atk_pembelian', 'atk_pemakaian', 'atk_stok'],
    armadaBaru: ['armada_stok_minyakrem', 'armada_stok_oli', 'armada_stok_filteroli', 'armada_stok_filtersolar']
  };

  // ---------- HAK AKSES MENU PER ROLE (dikelola ADMIN) ----------
  // Kunci menu = activeTab (atau laporanSubTab saat activeTab === 'laporan').
  const ALL_ACCESS_KEYS = [
    'dashboard',
    'user', 'inventaris', 'armada', 'apar',
    'penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance',
    'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history',
    'hrd_biodata', 'hrd_absensi', 'hrd_cuti', 'hrd_surat',
    'inv_data',
    'atk_keluar_masuk', 'atk_pembelian', 'atk_pemakaian', 'atk_stok',
    'armada_stok_minyakrem', 'armada_stok_oli', 'armada_stok_filteroli', 'armada_stok_filtersolar',
    'database'
  ];

  const ACCESS_GROUPS = [
    { group: 'MENU UTAMA', items: [{ key: 'dashboard', label: 'DASHBOARD' }] },
    { group: 'MAINTANCE → DATA', items: [
      { key: 'user', label: 'DATA → USER' },
      { key: 'inventaris', label: 'DATA → INVENTARIS' },
      { key: 'armada', label: 'DATA → ARMADA' },
      { key: 'apar', label: 'DATA → APAR' }
    ] },
    { group: 'MAINTANCE → LAPORAN', items: [
      { key: 'penanganan', label: 'PENANGANAN' },
      { key: 'penangananLuar', label: 'PENANGANAN DILUAR JAM KERJA' },
      { key: 'pembelian', label: 'PEMBELIAN INVENTARIS' },
      { key: 'backup', label: 'BACKUP DATA' },
      { key: 'maintance', label: 'MAINTANCE KOMPUTER' },
      { key: 'air', label: 'AIR' },
      { key: 'gps', label: 'GPS' },
      { key: 'orbit', label: 'KUOTA MODEM' },
      { key: 'ups', label: 'UPS' },
      { key: 'sparepart', label: 'SPAREPART KOMPUTER' },
      { key: 'cctv', label: 'HISTORY CCTV' },
      { key: 'inv_history', label: 'HISTORY INVENTARIS' }
    ] },
    { group: 'HRD', items: [
      { key: 'hrd_biodata', label: 'BIODATA KARYAWAN' },
      { key: 'hrd_absensi', label: 'ABSENSI' },
      { key: 'hrd_cuti', label: 'CUTI' },
      { key: 'hrd_surat', label: 'SURAT PENTING' }
    ] },
    { group: 'INVENTARIS', items: [{ key: 'inv_data', label: 'DATA INVENTARIS' }] },
    { group: 'ALAT TULIS KANTOR', items: [
      { key: 'atk_keluar_masuk', label: 'ATK KELUAR MASUK' },
      { key: 'atk_pembelian', label: 'PEMBELIAN' },
      { key: 'atk_pemakaian', label: 'PEMAKAIAN' },
      { key: 'atk_stok', label: 'STOK' }
    ] },
    { group: 'ARMADA → STOK BARANG', items: [
      { key: 'armada_stok_minyakrem', label: 'MINYAK REM' },
      { key: 'armada_stok_oli', label: 'OLI' },
      { key: 'armada_stok_filteroli', label: 'FILTER OLI' },
      { key: 'armada_stok_filtersolar', label: 'FILTER SOLAR' }
    ] },
    { group: 'SISTEM', items: [{ key: 'database', label: 'DATABASE (BACKUP & RESTORE)' }] }
  ];

  // ---------- STATE & METHOD MODUL ----------
  function moduleState() {
    return {
      moduleDefs: MODULES,
      moduleData: {},
      moduleModal: false,
      moduleForm: {},
      moduleEditId: null,
      moduleSaving: false,
      hrdMenuOpen: false,
      inventarisMenuOpen: false,
      atkMenuOpen: false,
      armadaMenuOpen: false,
      armadaStokOpen: false,

      // ===== HAK AKSES MENU PER ROLE =====
      roleAccess: {},
      accessRoleTab: 'HRD',
      accessRoles: ['IT', 'HRD', 'OPS', 'KADIV'],
      accessGroups: ACCESS_GROUPS,

      get activeModule() { return MODULES[this.activeTab] || null; },
      get isModuleTab() { return !!MODULES[this.activeTab]; },
      get moduleFields() { return this.activeModule ? this.activeModule.fields : []; },
      get moduleRows() {
        const m = this.activeModule;
        if (!m) return [];
        const src = this.moduleData[m.key] || {};
        const q = (this.globalQuery || '').trim().toUpperCase();
        let rows = Object.keys(src).map(id => Object.assign({ firebaseKey: id }, src[id]));
        if (q) {
          rows = rows.filter(r => m.fields.some(f => String(r[f.k] === undefined || r[f.k] === null ? '' : r[f.k]).toUpperCase().includes(q)));
        }
        rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        return rows;
      },

      userKodeOptions() {
        const out = [];
        const seen = new Set();
        Object.values(this.users || {}).forEach(u => {
          const kode = ((u || {}).kode || '').trim().toUpperCase();
          if (!kode || kode === '-' || seen.has(kode)) return;
          seen.add(kode);
          const pengguna = ((u || {}).pengguna || (u || {}).namaUser || '-').toUpperCase();
          out.push({ value: kode + ' | ' + pengguna, label: kode + ' — ' + pengguna });
        });
        out.sort((a, b) => a.value.localeCompare(b.value));
        return out;
      },

      moduleCell(row, f) {
        let v = row[f.k];
        if (v === undefined || v === null || v === '') return '-';
        if (f.type === 'date') return this.formatDateDisplay(v);
        if (f.type === 'number') return Number(v).toLocaleString('id-ID');
        return String(v).toUpperCase();
      },

      moduleRowsLabel() {
        const n = this.moduleRows.length;
        return 'MENAMPILKAN ' + n.toLocaleString('id-ID') + ' DATA';
      },

      syncMenuGroupsForTab(tab) {
        if (GROUPS.hrd.includes(tab)) this.hrdMenuOpen = true;
        if (GROUPS.inventarisBaru.includes(tab)) this.inventarisMenuOpen = true;
        if (GROUPS.atk.includes(tab)) this.atkMenuOpen = true;
        if (GROUPS.armadaBaru.includes(tab)) { this.armadaMenuOpen = true; this.armadaStokOpen = true; }
        if (tab === 'cctv') this.laporanMenuOpen = true;
        if (tab === 'inv_history') this.laporanMenuOpen = true;
      },

      // ===== HAK AKSES MENU PER ROLE (dikelola ADMIN) =====
      mySystemUser() {
        const u = (this.currentUser || '').toUpperCase();
        const all = this.systemUsers || {};
        for (const k in all) {
          if (((all[k] || {}).username || '').toUpperCase() === u) return all[k];
        }
        return null;
      },

      // Daftar menu yang diizinkan untuk sebuah role (default: semua aktif)
      accessList(role) {
        const cfg = (this.roleAccess || {})[role];
        if (!cfg || !Array.isArray(cfg.menus)) return ALL_ACCESS_KEYS.slice();
        return cfg.menus;
      },

      accessChecked(key) { return this.accessList(this.accessRoleTab).includes(key); },

      accessCount(role) {
        return this.accessList(role).length + '/' + ALL_ACCESS_KEYS.length + ' MENU';
      },

      accessGroupCount(g) {
        const n = g.items.filter(it => this.accessChecked(it.key)).length;
        return n + '/' + g.items.length;
      },

      toggleAccess(key) {
        if (key === 'dashboard') return; // dashboard selalu aktif
        const role = this.accessRoleTab;
        const cur = this.accessList(role);
        const next = cur.includes(key) ? cur.filter(k => k !== key) : [...cur, key];
        this.roleAccess = Object.assign({}, this.roleAccess, { [role]: { menus: next, updatedAt: Date.now() } });
        firebase.database().ref('roleAccess/' + role).set({ menus: next, updatedAt: Date.now() })
          .catch(err => alert('ERROR: ' + err.message));
        this.refreshIcons();
      },

      setAllAccess(val) {
        const role = this.accessRoleTab;
        const next = val ? ALL_ACCESS_KEYS.slice() : [];
        this.roleAccess = Object.assign({}, this.roleAccess, { [role]: { menus: next, updatedAt: Date.now() } });
        firebase.database().ref('roleAccess/' + role).set({ menus: next, updatedAt: Date.now() })
          .catch(err => alert('ERROR: ' + err.message));
        this.refreshIcons();
      },

      resetAccess() {
        if (!confirm('KEMBALIKAN HAK AKSES ROLE ' + this.accessRoleTab + ' KE DEFAULT (SEMUA MENU AKTIF)?')) return;
        this.setAllAccess(true);
      },

      // Cek apakah role yang login boleh membuka sebuah kunci menu
      canAccessMenu(key) {
        if (!key || key === 'dashboard') return true;
        if ((this.currentUserRole || '').toUpperCase() === 'ADMIN') return true;
        const role = (this.currentUserRoleLabel || '').toUpperCase();
        if (!role || role === 'ADMIN') return true;
        if (!this.accessList(role).includes(key)) return false;
        // Submenu laporan lama: hormati juga pengaturan personal per akun (jika ada)
        const LAP = ['penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance', 'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history'];
        if (LAP.includes(key)) {
          const me = this.mySystemUser();
          if (me && Array.isArray(me.laporanAccess) && !me.laporanAccess.includes(key)) return false;
        }
        return true;
      },

      canAccessAny(keys) { return (keys || []).some(k => this.canAccessMenu(k)); },

      // Kembalikan ke dashboard jika tab yang dituju tidak diizinkan role ini
      guardTabAccess(tab) {
        if (!this.isLoggedIn) return;
        if (tab === 'manage_users') {
          if ((this.currentUserRole || '').toUpperCase() !== 'ADMIN') this.activeTab = 'dashboard';
          return;
        }
        let key = tab;
        if (tab === 'laporan') key = this.laporanSubTab;
        if (!key || !ALL_ACCESS_KEYS.includes(key)) return;
        if (!this.canAccessMenu(key)) {
          alert('AKSES DITOLAK: ROLE ' + (this.currentUserRoleLabel || '') + ' TIDAK DIIZINKAN MEMBUKA MENU INI.');
          this.activeTab = 'dashboard';
        }
      },

      initModules() {
        const db = firebase.database();
        Object.keys(MODULES).forEach(k => {
          const col = MODULES[k].collection;
          db.ref(col).on('value', snap => {
            this.moduleData[k] = snap.val() || {};
            this.refreshIcons();
          }, err => {
            this.errorMsg = 'GAGAL MEMUAT ' + MODULES[k].title + ': ' + err.message;
          });
        });
        // Pantau konfigurasi hak akses menu per role (disimpan di koleksi roleAccess)
        db.ref('roleAccess').on('value', snap => {
          this.roleAccess = snap.val() || {};
          this.refreshIcons();
        }, err => {
          this.errorMsg = 'GAGAL MEMUAT HAK AKSES ROLE: ' + err.message;
        });
        // Buka grup menu yang sesuai dengan tab aktif (termasuk saat reload)
        this.syncMenuGroupsForTab(this.activeTab);
        this.$watch('activeTab', val => {
          this.syncMenuGroupsForTab(val);
          this.guardTabAccess(val);
        });
      },

      moduleOpenAdd() {
        if (!this.canManage()) return;
        const form = {};
        this.moduleFields.forEach(f => { form[f.k] = ''; });
        this.moduleForm = form;
        this.moduleEditId = null;
        this.moduleModal = true;
        this.refreshIcons();
      },

      moduleOpenEdit(row) {
        if (!this.canManage()) return;
        const form = {};
        this.moduleFields.forEach(f => {
          const v = row[f.k];
          form[f.k] = (v === undefined || v === null) ? '' : v;
        });
        this.moduleForm = form;
        this.moduleEditId = row.firebaseKey;
        this.moduleModal = true;
        this.refreshIcons();
      },

      moduleCloseModal() {
        this.moduleModal = false;
        this.moduleForm = {};
        this.moduleEditId = null;
      },

      async moduleSave() {
        const m = this.activeModule;
        if (!m || this.moduleSaving) return;
        const missing = this.moduleFields
          .filter(f => f.req && String(this.moduleForm[f.k] === undefined || this.moduleForm[f.k] === null ? '' : this.moduleForm[f.k]).trim() === '')
          .map(f => f.label);
        if (missing.length) { alert('WAJIB DIISI: ' + missing.join(', ')); return; }
        this.moduleSaving = true;
        try {
          const payload = {};
          this.moduleFields.forEach(f => {
            let v = this.moduleForm[f.k];
            if (v === undefined || v === null) v = '';
            if (f.type === 'number') payload[f.k] = (String(v).trim() === '' ? 0 : Number(v));
            else if (f.type === 'date') payload[f.k] = String(v);
            else payload[f.k] = String(v).toUpperCase();
          });
          payload.updatedAt = Date.now();
          payload.createdBy = this.currentUser || 'ADMIN';
          const dbRef = firebase.database().ref(m.collection);
          if (this.moduleEditId) {
            await dbRef.child(this.moduleEditId).update(payload);
          } else {
            payload.createdAt = Date.now();
            await dbRef.push(payload);
          }
          this.moduleModal = false;
          this.moduleForm = {};
          this.moduleEditId = null;
        } catch (e) {
          alert('ERROR: ' + e.message);
        }
        this.moduleSaving = false;
        this.refreshIcons();
      },

      biodataDetailOpen: false,
      biodataDetail: null,
      biodataStatsOpen: false,
      biodataStatsRow: null,

      get isBiodataTab() { return this.activeTab === 'hrd_biodata'; },
      get biodataRows() { return this.isBiodataTab ? this.moduleRows : []; },

      moduleDelete(row) {
        const m = this.activeModule;
        if (!m) return;
        if (!this.canManage()) return;
        const nama = row && (row.nama || row.namaBarang || row.nik || row.nomor || row.kode) || 'DATA INI';
        if (!confirm('HAPUS "' + String(nama).toUpperCase() + '" DARI ' + m.title + '?')) return;
        firebase.database().ref(m.collection + '/' + row.firebaseKey).remove()
          .catch(err => alert('ERROR: ' + err.message));
      },

      // Nilai sel tabel biodata (selalu uppercase, '-' bila kosong)
      biodataVal(row, k) {
        const v = row ? row[k] : undefined;
        if (v === undefined || v === null || String(v).trim() === '') return '-';
        return String(v).toUpperCase();
      },

      // Status keaktifan karyawan: AKTIF (default) / TIDAK AKTIF
      biodataStatus(row) {
        const s = String((row && row.statusAktif) || 'AKTIF').trim().toUpperCase();
        return s === 'TIDAK AKTIF' ? 'TIDAK AKTIF' : 'AKTIF';
      },

      // Masa kerja dihitung otomatis dari TANGGAL MASUK (format: X TAHUN Y BULAN / N HARI)
      masaKerja(row) {
        try {
          const t = row && row.tglMasuk;
          if (!t || typeof t !== 'string') return '-';
          const m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
          if (!m) return '-';
          const start = new Date(+m[1], +m[2] - 1, +m[3]);
          const now = new Date();
          if (isNaN(start.getTime()) || start > now) return '-';
          let years = now.getFullYear() - start.getFullYear();
          let months = now.getMonth() - start.getMonth();
          if (now.getDate() < start.getDate()) months -= 1;
          if (months < 0) { years -= 1; months += 12; }
          if (years < 0) return '-';
          const parts = [];
          if (years > 0) parts.push(years + ' TAHUN');
          if (months > 0) parts.push(months + ' BULAN');
          if (!parts.length) {
            const diffDays = Math.floor((now.getTime() - start.getTime()) / 86400000);
            return diffDays <= 1 ? '1 HARI' : diffDays + ' HARI';
          }
          return parts.join(' ');
        } catch (e) { return '-'; }
      },

      // --- MODAL DETAIL (lihat & edit) ---
      biodataView(row) {
        if (!row) return;
        this.biodataDetail = Object.assign({}, row);
        this.biodataDetailOpen = true;
        this.refreshIcons();
      },
      biodataCloseDetail() {
        this.biodataDetailOpen = false;
        this.biodataDetail = null;
      },
      biodataEditFromDetail() {
        const d = this.biodataDetail;
        this.biodataCloseDetail();
        if (d) this.moduleOpenEdit(d);
      },
      biodataDetailVal(k) {
        const d = this.biodataDetail;
        if (!d) return '-';
        const v = d[k];
        if (v === undefined || v === null || String(v).trim() === '') return '-';
        if (k === 'tglMasuk') return this.formatDateDisplay(String(v));
        return String(v).toUpperCase();
      },

      // --- TOGGLE STATUS AKTIF / TIDAK AKTIF ---
      biodataToggleStatus(row) {
        if (!row || !row.firebaseKey) return;
        if (!this.canManage()) return;
        const cur = this.biodataStatus(row);
        const next = cur === 'AKTIF' ? 'TIDAK AKTIF' : 'AKTIF';
        const nama = String(row.nama || 'KARYAWAN INI').toUpperCase();
        if (!confirm((next === 'AKTIF' ? 'AKTIFKAN KEMBALI "' : 'NONAKTIFKAN "') + nama + '"?')) return;
        firebase.database().ref('hrdBiodata/' + row.firebaseKey)
          .update({ statusAktif: next, updatedAt: Date.now() })
          .catch(err => alert('ERROR: ' + err.message));
      },

      // --- MODAL STATISTIK ABSENSI (diambil dari koleksi hrdAbsensi sesuai nama) ---
      // ===== HALAMAN STATISTIK KARYAWAN (bukan modal — full page) =====
      statsPageOpen: false,
      statsPageRow: null,
      statsPageData: {},        // { [firebaseKey]: {...record} } untuk karyawan ini
      statsFilterYear: String(new Date().getFullYear()),
      statsForm: { bulan: 'Januari', tahun: String(new Date().getFullYear()), totalHari: 0, hariKerja: 0, alfa: 0, telat: 0, cuti: 0, libur: 0, sakit: 0, potongan: 0 },
      statsEditId: null,
      statsEditOpen: false,
      statsEditForm: { bulan: '', tahun: '', totalHari: 0, hariKerja: 0, alfa: 0, telat: 0, cuti: 0, libur: 0, sakit: 0, potongan: 0 },
      _statsListener: null,

      BULAN_NAMES: ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],

      biodataOpenStats(row) {
        if (!row) return;
        this.statsPageRow = Object.assign({}, row);
        this.statsFilterYear = String(new Date().getFullYear());
        this.statsForm = { bulan: 'Januari', tahun: String(new Date().getFullYear()), totalHari: 0, hariKerja: 0, alfa: 0, telat: 0, cuti: 0, libur: 0, sakit: 0, potongan: 0 };
        this.statsEditId = null;
        this.statsEditOpen = false;
        // Pasang listener Firestore untuk koleksi hrdStatistik/{nik}
        const nik = String(row.nik || row.firebaseKey || '').replace(/[^a-zA-Z0-9_-]/g, '_');
        this._statsNik = nik;
        if (this._statsListener) { try { this._statsListener(); } catch(e){} }
        const db = firebase.database();
        const ref = db.ref('hrdStatistik/' + nik);
        const onVal = (snap) => { this.statsPageData = snap.val() || {}; this.refreshIcons(); };
        ref.on('value', onVal, () => {});
        this._statsListener = () => ref.off('value', onVal);
        this.statsPageOpen = true;
        this.refreshIcons();
      },

      biodataCloseStats() {
        this.statsPageOpen = false;
        this.statsPageRow = null;
        if (this._statsListener) { try { this._statsListener(); } catch(e){} this._statsListener = null; }
        this.statsPageData = {};
      },

      // Rows difilter tahun, diurutkan Bulan→urutan bulan kalender
      get statsFilteredRows() {
        const yr = String(this.statsFilterYear || '').trim();
        const data = this.statsPageData || {};
        let rows = Object.keys(data).map(id => Object.assign({ firebaseKey: id }, data[id]));
        if (yr) rows = rows.filter(r => String(r.tahun || '') === yr);
        const order = this.BULAN_NAMES;
        rows.sort((a, b) => {
          const ia = order.indexOf(a.bulan), ib = order.indexOf(b.bulan);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        return rows;
      },

      // Baris TOTAL
      get statsTotal() {
        const rows = this.statsFilteredRows;
        const sum = k => rows.reduce((s, r) => s + (Number(r[k]) || 0), 0);
        const pot = sum('potongan');
        return { totalHari: sum('totalHari'), hariKerja: sum('hariKerja'), alfa: sum('alfa'), telat: sum('telat'), cuti: sum('cuti'), libur: sum('libur'), sakit: sum('sakit'), potongan: pot, totalPotongan: pot * 15000 };
      },

      // Format Rp
      statsRupiah(n) {
        const v = Number(n) || 0;
        return 'Rp ' + v.toLocaleString('id-ID');
      },

      // Simpan record baru
      async statsSave() {
        if (!this.statsPageRow) return;
        const nik = this._statsNik || '';
        if (!nik) return;
        const f = this.statsForm;
        if (!f.bulan) { alert('PILIH BULAN TERLEBIH DAHULU!'); return; }
        const payload = {
          bulan: f.bulan,
          tahun: String(f.tahun || new Date().getFullYear()),
          totalHari: Number(f.totalHari) || 0,
          hariKerja: Number(f.hariKerja) || 0,
          alfa: Number(f.alfa) || 0,
          telat: Number(f.telat) || 0,
          cuti: Number(f.cuti) || 0,
          libur: Number(f.libur) || 0,
          sakit: Number(f.sakit) || 0,
          potongan: Number(f.potongan) || 0,
          totalPotongan: (Number(f.potongan) || 0) * 15000,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: this.currentUser || 'ADMIN',
        };
        try {
          await firebase.database().ref('hrdStatistik/' + nik).push(payload);
          this.statsForm = { bulan: 'Januari', tahun: String(new Date().getFullYear()), totalHari: 0, hariKerja: 0, alfa: 0, telat: 0, cuti: 0, libur: 0, sakit: 0, potongan: 0 };
          this.refreshIcons();
        } catch(e) { alert('ERROR SIMPAN: ' + e.message); }
      },

      // Buka modal edit
      statsOpenEdit(row) {
        this.statsEditForm = {
          bulan: row.bulan || 'Januari',
          tahun: String(row.tahun || new Date().getFullYear()),
          totalHari: Number(row.totalHari) || 0,
          hariKerja: Number(row.hariKerja) || 0,
          alfa: Number(row.alfa) || 0,
          telat: Number(row.telat) || 0,
          cuti: Number(row.cuti) || 0,
          libur: Number(row.libur) || 0,
          sakit: Number(row.sakit) || 0,
          potongan: Number(row.potongan) || 0,
        };
        this.statsEditId = row.firebaseKey;
        this.statsEditOpen = true;
        this.refreshIcons();
      },

      // Simpan perubahan edit
      async statsSaveEdit() {
        if (!this.statsEditId || !this._statsNik) return;
        const f = this.statsEditForm;
        const payload = {
          bulan: f.bulan,
          tahun: String(f.tahun || new Date().getFullYear()),
          totalHari: Number(f.totalHari) || 0,
          hariKerja: Number(f.hariKerja) || 0,
          alfa: Number(f.alfa) || 0,
          telat: Number(f.telat) || 0,
          cuti: Number(f.cuti) || 0,
          libur: Number(f.libur) || 0,
          sakit: Number(f.sakit) || 0,
          potongan: Number(f.potongan) || 0,
          totalPotongan: (Number(f.potongan) || 0) * 15000,
          updatedAt: Date.now(),
          updatedBy: this.currentUser || 'ADMIN',
        };
        try {
          await firebase.database().ref('hrdStatistik/' + this._statsNik + '/' + this.statsEditId).update(payload);
          this.statsEditOpen = false;
          this.statsEditId = null;
          this.refreshIcons();
        } catch(e) { alert('ERROR UPDATE: ' + e.message); }
      },

      // Hapus record
      statsDelete(row) {
        if (!row || !row.firebaseKey || !this._statsNik) return;
        if (!confirm('HAPUS DATA ' + (row.bulan || '') + ' ' + (row.tahun || '') + '?')) return;
        firebase.database().ref('hrdStatistik/' + this._statsNik + '/' + row.firebaseKey).remove()
          .catch(e => alert('ERROR HAPUS: ' + e.message));
      },

      // Tahun yang tersedia di dropdown filter
      get statsAvailableYears() {
        const data = this.statsPageData || {};
        const yrs = new Set();
        Object.values(data).forEach(r => { if (r && r.tahun) yrs.add(String(r.tahun)); });
        const cur = String(new Date().getFullYear());
        yrs.add(cur); yrs.add(String(Number(cur) - 1));
        return [...yrs].sort((a, b) => Number(b) - Number(a));
      },
    };
  }

  // ---------- BUNGKUS dashApp() ----------
  const originalDashApp = window.dashApp;
  window.dashApp = function () {
    const app = originalDashApp();
    const ext = moduleState();

    // Salin state & getter tanpa mengevaluasi getter
    Object.keys(ext).forEach(k => {
      Object.defineProperty(app, k, Object.getOwnPropertyDescriptor(ext, k));
    });

    // Daftarkan koleksi baru ke Database Manager (backup/restore)
    const COLS = [
      ['hrdBiodata', 'BIODATA KARYAWAN'], ['hrdAbsensi', 'ABSENSI KARYAWAN'], ['hrdCuti', 'CUTI KARYAWAN'], ['hrdSurat', 'SURAT PENTING'],
      ['inventarisData', 'DATA INVENTARIS'],
      ['atkKeluarMasuk', 'ATK KELUAR MASUK'], ['atkPembelian', 'PEMBELIAN ATK'], ['atkPemakaian', 'PEMAKAIAN ATK'], ['atkStok', 'STOK ATK'],
      ['stokMinyakRem', 'STOK MINYAK REM'], ['stokOli', 'STOK OLI'], ['stokFilterOli', 'STOK FILTER OLI'], ['stokFilterSolar', 'STOK FILTER SOLAR'],
      ['cctvHistory', 'HISTORY CCTV'],
      ['inventarisHistory', 'HISTORY INVENTARIS'],
      ['hrdStatistik', 'STATISTIK KARYAWAN']
    ];
    if (Array.isArray(app.dbCollections)) {
      COLS.forEach(([node, label]) => {
        if (!app.dbCollections.some(c => c.node === node)) app.dbCollections.push({ node, label });
      });
    }

    // Submenu laporan lama ikut menghormati hak akses per role (selain pengaturan personal)
    app.hasLaporanAccess = function (subName) {
      const role = (this.currentUserRole || '').toUpperCase();
      if (role === 'ADMIN') return true;
      if (!this.canAccessMenu(subName)) return false;
      const me = this.mySystemUser();
      if (me && Array.isArray(me.laporanAccess)) return me.laporanAccess.includes(subName);
      return true;
    };

    // Kaitkan getter navbar (jumlah hasil & placeholder pencarian) untuk tab modul
    const patchGetter = (name, moduleGetter) => {
      const d = Object.getOwnPropertyDescriptor(app, name);
      if (!d || !d.get) return;
      const orig = d.get;
      Object.defineProperty(app, name, {
        configurable: true,
        get() { return this.isModuleTab ? moduleGetter.call(this) : orig.call(this); }
      });
    };
    patchGetter('activeTableCount', function () { return this.moduleRows.length; });
    patchGetter('globalSearchPlaceholder', function () { return this.activeModule ? 'CARI ' + this.activeModule.title + '...' : 'CARI DATA...'; });

    // ===== PENGUAT LOGIN: anti brute-force, captcha, sesi =====
    function loadGuards() { try { return JSON.parse(localStorage.getItem('monodash_lock') || '{}') || {}; } catch (e) { return {}; } }
    function saveGuards(g) { try { localStorage.setItem('monodash_lock', JSON.stringify(g)); } catch (e) {} }

    app.loginGuards = loadGuards();
    app.captchaA = Math.floor(Math.random() * 8) + 2;
    app.captchaB = Math.floor(Math.random() * 8) + 2;
    app.captchaInput = '';

    Object.assign(app, {
      getGuard(u) {
        u = (u || '').toUpperCase();
        if (!this.loginGuards[u]) this.loginGuards[u] = { fails: 0, lockUntil: 0, needCaptcha: false };
        return this.loginGuards[u];
      },
      failCount(u) { return (this.loginGuards[(u || '').toUpperCase()] || {}).fails || 0; },
      isLoginLocked(u) {
        const g = this.loginGuards[(u || '').toUpperCase()];
        return !!(g && g.lockUntil && g.lockUntil > Date.now());
      },
      lockRemaining(u) {
        const g = this.loginGuards[(u || '').toUpperCase()] || {};
        const ms = Math.max(0, (g.lockUntil || 0) - Date.now());
        const m = Math.floor(ms / 60000), s = Math.ceil((ms % 60000) / 1000);
        return (m > 0 ? m + ' MENIT ' : '') + s + ' DETIK';
      },
      loginCaptchaRequired(u) {
        const g = this.loginGuards[(u || '').toUpperCase()];
        return !!(g && g.needCaptcha && !this.isLoginLocked(u));
      },
      loginLockInfo() {
        const u = (this.loginUsername || '').toUpperCase();
        if (this.isLoginLocked(u)) return 'AKUN TERKUNCI SEMENTARA. COBA LAGI DALAM ' + this.lockRemaining(u) + '.';
        return '';
      },
      newCaptcha() {
        this.captchaA = Math.floor(Math.random() * 8) + 2;
        this.captchaB = Math.floor(Math.random() * 8) + 2;
        this.captchaInput = '';
        this.refreshIcons();
      },
      recordLoginFail(u) {
        u = (u || '').toUpperCase();
        const g = this.getGuard(u);
        g.fails += 1;
        if (g.fails >= 3) g.needCaptcha = true;
        if (g.fails >= 5) {
          const delays = [30000, 120000, 300000, 600000, 900000];
          g.lockUntil = Date.now() + delays[Math.min(g.fails - 5, 4)];
        }
        saveGuards(this.loginGuards);
      },
      clearLoginFail(u) {
        u = (u || '').toUpperCase();
        if (this.loginGuards[u]) { delete this.loginGuards[u]; saveGuards(this.loginGuards); }
      },
      async verifyPassword(p, usr) {
        try {
          if (usr.pwdSalt && usr.password) {
            const h = await sha256Hex(usr.pwdSalt + '|' + p);
            return h === usr.password;
          }
        } catch (e) {}
        return (usr.password || '').toUpperCase() === p;
      },
      upgradePassword(key, p) {
        try {
          const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
          sha256Hex(salt + '|' + p).then(h => {
            try {
              firebase.database().ref('systemUsers/' + key).update({ password: h, pwdSalt: salt, updatedAt: Date.now() }).catch(() => {});
              if (this.systemUsers && this.systemUsers[key]) { this.systemUsers[key].password = h; this.systemUsers[key].pwdSalt = salt; }
            } catch (e) {}
          }).catch(() => {});
        } catch (e) {}
      },
      enforceSessionExpiry() {
        try {
          const t = parseInt(localStorage.getItem('monodash_login_at') || '0', 10);
          if (this.isLoggedIn && t && (Date.now() - t) > 12 * 3600 * 1000) {
            alert('SESI BERAKHIR (MAKSIMAL 12 JAM). SILAKAN LOGIN KEMBALI.');
            this.handleLogout();
            return;
          }
        } catch (e) {}
        if (this._sessTimer) return;
        const bump = () => { try { if (this.isLoggedIn) localStorage.setItem('monodash_last_active', String(Date.now())); } catch (e) {} };
        ['click', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, bump, { passive: true }));
        this._sessTimer = setInterval(() => {
          try {
            const last = parseInt(localStorage.getItem('monodash_last_active') || '0', 10);
            if (this.isLoggedIn && last && (Date.now() - last) > 30 * 60 * 1000) {
              alert('SESI BERAKHIR OTOMATIS KARENA TIDAK ADA AKTIVITAS SELAMA 30 MENIT.');
              this.handleLogout();
            }
          } catch (e) {}
        }, 60000);
        bump();
      }
    });

    // Inisialisasi modul setelah init bawaan
    const origInit = app.init;
    app.init = function () {
      if (typeof origInit === 'function') origInit.call(this);
      this.initModules();
      this.enforceSessionExpiry();
    };

    return app;
  };
})();
