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
  const M = (key, collection, title, desc, badge, fields, icon, opts) => ({
    key, collection, title, desc, badge, icon, fields, ...(opts || {})
  });

  const STAT_BULAN = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
  const STAT_POTONGAN_RP = 15000; // Total Potongan = Rp 15.000 x Potongan

  // ---------- HALAMAN DETAIL KARYAWAN (KARTU BIODATA) ----------
  // Skema tampilan kartu: dipakai untuk mode LIHAT (teks) maupun EDIT/TAMBAH (input).
  // type: text | select | suggest | textarea | date | email | ttl (tempat+tgl lahir) | computed (otomatis, tidak bisa diedit)
  const BIO_AGAMA = ['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU'];
  const BIO_NIKAH = ['SUDAH MENIKAH', 'BELUM MENIKAH'];
  // side: true  -> tampil di kolom kiri (di bawah kartu nama); false -> kolom kanan
  // icon: nama ikon lucide untuk judul kartu & setiap field; wide: field selebar penuh
  // grow: kartu terakhir di kolomnya; melar mengisi sisa tinggi supaya dasar kedua kolom rata persis
  const BIO_SECTIONS = [
    { title: 'DATA PRIBADI', icon: 'user-round', side: false, fields: [
      { k: 'nama', label: 'NAMA LENGKAP', icon: 'user', type: 'text', req: true, wide: true },
      { k: 'jenisKelamin', label: 'JENIS KELAMIN', icon: 'venus-and-mars', type: 'select', options: ['LAKI-LAKI', 'PEREMPUAN'] },
      { k: 'statusNikah', label: 'STATUS PERNIKAHAN', icon: 'heart-handshake', type: 'select', options: BIO_NIKAH },
      { k: 'ttl', label: 'TEMPAT, TANGGAL LAHIR', icon: 'cake', type: 'ttl', wide: true },
      { k: 'agama', label: 'AGAMA', icon: 'book-open', type: 'select', options: BIO_AGAMA },
      { k: 'pendidikan', label: 'PENDIDIKAN', icon: 'graduation-cap', type: 'suggest', list: 'bioPendidikanList' },
      { k: 'ibuKandung', label: 'IBU KANDUNG', icon: 'heart', type: 'text', wide: true },
      { k: 'alamat', label: 'ALAMAT', icon: 'house', type: 'textarea', wide: true }
    ] },
    { title: 'KEPEGAWAIAN', icon: 'briefcase', side: true, grow: true, fields: [
      { k: 'jabatan', label: 'JABATAN', icon: 'briefcase', type: 'text' },
      { k: 'divisi', label: 'DIVISI', icon: 'building-2', type: 'select_dynamic', dynamicOptions: 'divisiOptions' },
      { k: 'tglMasuk', label: 'TANGGAL MASUK KERJA', icon: 'calendar-check', type: 'date' },
      { k: 'masaKerja', label: 'MASA KERJA', icon: 'hourglass', type: 'computed' },
      { k: 'status', label: 'STATUS KEPEGAWAIAN', icon: 'badge-check', type: 'select', options: ['TETAP', 'KONTRAK', 'MAGANG'] },
      { k: 'statusAktif', label: 'STATUS', icon: 'user-check', type: 'select', options: ['AKTIF', 'TIDAK AKTIF'] }
    ] },
    { title: 'KONTAK', icon: 'contact', side: false, fields: [
      { k: 'noHp', label: 'NO. HP', icon: 'phone', type: 'text' },
      { k: 'email', label: 'EMAIL', icon: 'mail', type: 'email' }
    ] },
    { title: 'IDENTITAS', icon: 'id-card', side: false, grow: true, fields: [
      { k: 'nik', label: 'NIK', icon: 'fingerprint', type: 'text', req: true },
      { k: 'noKk', label: 'NO KK', icon: 'users', type: 'text' },
      { k: 'noKpj', label: 'NO KPJ', icon: 'shield-check', type: 'text' }
    ] }
  ];
  // Semua key isian pribadi yang disimpan (ttl dipecah jadi tempatLahir + tglLahir; computed tidak disimpan)
  const BIO_KEYS = [];
  BIO_SECTIONS.forEach(s => s.fields.forEach(f => {
    if (f.type === 'ttl') BIO_KEYS.push('tempatLahir', 'tglLahir');
    else if (f.type !== 'computed') BIO_KEYS.push(f.k);
  }));
  const BIO_DATE_KEYS = ['tglLahir', 'tglMasuk'];
  const BIO_FOTO_SIZE = 256; // sisi foto profil (px) setelah dipangkas persegi & dikecilkan
  const BIO_AVATAR_COLORS = [
    'from-emerald-500 to-teal-600', 'from-sky-500 to-indigo-600', 'from-violet-500 to-fuchsia-600',
    'from-amber-500 to-orange-600', 'from-rose-500 to-pink-600', 'from-cyan-500 to-blue-600',
    'from-lime-600 to-emerald-700', 'from-slate-600 to-zinc-800'
  ];
  let keluargaSeq = 0; // id unik baris anak di popup (untuk :key)
  const emptyPasangan = () => ({ nama: '', tempatLahir: '', tglLahir: '', pekerjaan: '', pendidikan: '' });
  const emptyAnak = () => ({ _id: ++keluargaSeq, nama: '', tempatLahir: '', tglLahir: '', jenisKelamin: '', status: '' });
  const upperTrim = (v) => String(v === undefined || v === null ? '' : v).trim().toUpperCase();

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
      { k: 'divisi', label: 'DIVISI', type: 'select_dynamic', dynamicOptions: 'divisiOptions', req: false },
      { k: 'jabatan', label: 'JABATAN', type: 'text', req: false },
      { k: 'noHp', label: 'NO. HP', type: 'text', req: false },
      { k: 'tglMasuk', label: 'TANGGAL MASUK', type: 'date', req: false },
      { k: 'status', label: 'STATUS KEPEGAWAIAN', type: 'select', options: ['TETAP', 'KONTRAK', 'MAGANG'], req: false },
      { k: 'statusAktif', label: 'STATUS AKTIF', type: 'select', options: ['AKTIF', 'TIDAK AKTIF'], req: false },
      { k: 'alamat', label: 'ALAMAT', type: 'textarea', req: false },
      // Field kartu detail (diisi lewat halaman detail karyawan; ada di sini agar ikut dicari)
      { k: 'jenisKelamin', label: 'JENIS KELAMIN', type: 'text', req: false },
      { k: 'tempatLahir', label: 'TEMPAT LAHIR', type: 'text', req: false },
      { k: 'tglLahir', label: 'TANGGAL LAHIR', type: 'date', req: false },
      { k: 'ibuKandung', label: 'IBU KANDUNG', type: 'text', req: false },
      { k: 'pendidikan', label: 'PENDIDIKAN', type: 'text', req: false },
      { k: 'agama', label: 'AGAMA', type: 'text', req: false },
      { k: 'email', label: 'EMAIL', type: 'text', req: false },
      { k: 'noKpj', label: 'NO KPJ', type: 'text', req: false },
      { k: 'statusNikah', label: 'STATUS PERNIKAHAN', type: 'text', req: false }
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
    hrd_pengajuan_cuti: M('hrd_pengajuan_cuti', 'hrdPengajuanCuti', 'PENGAJUAN CUTI', 'PENGAJUAN & PERSETUJUAN CUTI KARYAWAN.', ['HRD', 'CUTI'], [
      { k: 'nama', label: 'NAMA KARYAWAN', type: 'searchable_select', dynamicOptions: 'cutiNamaOptions', req: true },
      { k: 'nik', label: 'NO NIK', type: 'readonly', req: false },
      { k: 'jenisCuti', label: 'JENIS CUTI', type: 'select_dynamic', dynamicOptions: 'cutiJenisOptions', req: true },
      { k: 'jumlahHari', label: 'JUMLAH HARI', type: 'readonly', req: false },
      { k: 'alasan', label: 'ALASAN', type: 'textarea', req: false },
      { k: 'opsiCuti', label: 'OPSI CUTI', type: 'radio_cuti', req: false },
      { k: 'status', label: 'STATUS', type: 'select', options: CUTI_STATUS, req: false }
    ], null, { trimValues: true }),
    hrd_surat: M('hrd_surat', 'hrdSurat', 'SURAT PENTING', 'ARSIP SURAT PENTING PERUSAHAAN.', ['HRD', 'SURAT'], [
      { k: 'jenisSurat', label: 'JENIS SURAT', type: 'text', req: true },
      { k: 'nomor', label: 'NOMOR SURAT', type: 'text', req: false },
      { k: 'tanggal', label: 'TANGGAL SURAT', type: 'date', req: false },
      { k: 'perihal', label: 'PERIHAL', type: 'text', req: true },
      { k: 'kepada', label: 'KEPADA / TUJUAN', type: 'text', req: false },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ]),

    // ===== MASTER DATA HRD =====
    hrd_divisi: M('hrd_divisi', 'hrdDivisi', 'DIVISI', 'MASTER DATA DIVISI / BAGIAN KARYAWAN.', ['HRD', 'MASTER DATA'], [
      { k: 'nama', label: 'NAMA DIVISI', type: 'text', req: true },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ], null, { trimValues: true }),
    hrd_jenis_cuti: M('hrd_jenis_cuti', 'hrdJenisCuti', 'JENIS CUTI', 'MASTER JENIS CUTI & JUMLAH HARI PER JENIS CUTI.', ['HRD', 'MASTER DATA'], [
      { k: 'nama', label: 'NAMA CUTI', type: 'text', req: true },
      { k: 'jumlahHari', label: 'JUMLAH HARI', type: 'number', req: true },
      { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false }
    ], null, { trimValues: true }),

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
    hrd: ['hrd_biodata', 'hrd_detail', 'hrd_master', 'hrd_absensi', 'hrd_cuti', 'hrd_surat'],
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
    'hrd_biodata', 'hrd_master', 'hrd_absensi', 'hrd_cuti', 'hrd_surat',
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
      { key: 'hrd_surat', label: 'SURAT PENTING' },
      { key: 'hrd_master', label: 'MASTER DATA' }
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
      masterMenuOpen: false,
      masterSubTab: 'hrd_divisi',
      cutiMenuOpen: false,
      cutiSubTab: 'hrd_pengajuan_cuti',
      inventarisMenuOpen: false,
      atkMenuOpen: false,
      armadaMenuOpen: false,
      armadaStokOpen: false,

      // ===== HAK AKSES MENU PER ROLE =====
      roleAccess: {},
      accessRoleTab: 'HRD',
      accessRoles: ['IT', 'HRD', 'OPS', 'KADIV'],
      accessGroups: ACCESS_GROUPS,

      // Tab semu 'hrd_master' memetakan ke modul sesuai sub-tab (divisi / jenis cuti)
      get activeTabKey() { if (this.activeTab === 'hrd_master') return this.masterSubTab || 'hrd_divisi'; if (this.activeTab === 'hrd_cuti') return this.cutiSubTab || 'hrd_pengajuan_cuti'; return this.activeTab; },
      get activeModule() { return MODULES[this.activeTabKey] || null; },
      get isModuleTab() { return !!this.activeModule; },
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
        const n = this.isBiodataTab ? this.biodataRows.length : this.moduleRows.length;
        return 'MENAMPILKAN ' + n.toLocaleString('id-ID') + ' DATA';
      },

      syncMenuGroupsForTab(tab) {
        if (GROUPS.hrd.includes(tab)) this.hrdMenuOpen = true;
        if (tab === 'hrd_master') this.masterMenuOpen = true;
        if (tab === 'hrd_cuti') this.cutiMenuOpen = true;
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
        // Koleksi statistik bulanan per karyawan (halaman statistik biodata)
        db.ref('hrdStatistik').on('value', snap => {
          this.moduleData.hrd_statistik = snap.val() || {};
          this.refreshIcons();
        }, err => {
          this.errorMsg = 'GAGAL MEMUAT STATISTIK KARYAWAN: ' + err.message;
        });
        // Buka grup menu yang sesuai dengan tab aktif (termasuk saat reload)
        this.syncMenuGroupsForTab(this.activeTab);
        this.$watch('activeTab', val => {
          this.syncMenuGroupsForTab(val);
          this.guardTabAccess(val);
          // Tinggalkan halaman statistik saat pindah ke tab mana pun (termasuk kembali ke biodata)
          if (val !== 'hrd_statistik' && this.statKaryawan) this.statResetState();
          // Tinggalkan halaman detail karyawan saat pindah ke tab lain (bersihkan draft & popup keluarga)
          if (val !== 'hrd_detail' && this.biodataHasState()) this.biodataResetState();
        });
        // Ganti sub-menu MASTER DATA (divisi <-> jenis cuti) tidak mengubah activeTab,
        // padahal baris tabel diganti total -> ikon lucide harus dipasang ulang
        this.$watch('masterSubTab', () => this.refreshIcons());
        this.$watch('cutiSubTab', () => this.refreshIcons());
      },

      moduleOpenAdd() {
        // Biodata karyawan: isiannya banyak -> pakai halaman kartu detail (mode tambah), bukan modal
        if (this.isBiodataTab) { this.biodataOpenAdd(); return; }
        if (!this.canManage()) return;
        const form = {};
        this.moduleFields.forEach(f => { form[f.k] = ''; });
        this.moduleForm = form;
        this.moduleEditId = null;
        this.moduleModal = true;
        this.refreshIcons();
        // Auto-fill: NIK -> Nama, Jenis Cuti -> Jumlah Hari
        if (this.activeTabKey === 'hrd_pengajuan_cuti') {
          this.$watch('moduleForm.nama', () => this.cutiAutoNik());
          this.$watch('moduleForm.jenisCuti', () => this.cutiAutoHari());
        }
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
        if (this.activeTabKey === 'hrd_pengajuan_cuti') {
          this.$watch('moduleForm.nama', () => this.cutiAutoNik());
          this.$watch('moduleForm.jenisCuti', () => this.cutiAutoHari());
        }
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
            if (f.type === 'number' || f.k === 'jumlahHari') payload[f.k] = (String(v).trim() === '' ? 0 : Number(v));
            else if (f.type === 'date') payload[f.k] = String(v);
            else payload[f.k] = (m.trimValues ? String(v).trim() : String(v)).toUpperCase();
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

      // ===== STATE HALAMAN DETAIL KARYAWAN (kartu biodata; menggantikan modal lama) =====
      biodataSideSections: BIO_SECTIONS.filter(sec => sec.side),   // kolom kiri (di bawah kartu nama)
      biodataMainSections: BIO_SECTIONS.filter(sec => !sec.side),  // kolom kanan
      biodataDetailId: null,          // firebaseKey karyawan yang dibuka (null pada mode tambah)
      biodataMode: 'view',            // 'view' | 'edit' | 'add'
      biodataForm: {},                // draft isian pribadi (mode edit/tambah)
      biodataFormSnap: '',            // snapshot JSON untuk mendeteksi perubahan yang belum disimpan
      biodataDraftKeluarga: { pasangan: emptyPasangan(), anak: [] }, // keluarga sementara (mode tambah)
      biodataSaving: false,
      keluargaModal: false,
      keluargaSaving: false,
      keluargaSnap: '',
      keluargaForm: { pasangan: emptyPasangan(), anak: [] },
      // Halaman statistik bulanan per karyawan (pengganti modal)
      statKaryawan: null,
      statForm: { bulan: '', tahun: '', totalHari: '', hariKerja: '', alfa: '', telat: '', cuti: '', libur: '', sakit: '', potongan: '' },
      statEditId: null,
      statSaving: false,
      statYearFilter: '',

      get isBiodataTab() { return this.activeTab === 'hrd_biodata'; },

      // ===== FILTER & URUT TABEL BIODATA =====
      // Masa kerja: '' = urutan bawaan, 'TERMUDA KE TERLAMA', 'TERLAMA KE TERMUDA'
      biodataFilterMasaKerja: '',
      // Status keaktifan: '' = semua, 'AKTIF', 'TIDAK AKTIF'
      biodataFilterStatus: '',
      biodataFilterOn() { return !!(this.biodataFilterMasaKerja || this.biodataFilterStatus); },
      biodataResetFilter() {
        this.biodataFilterMasaKerja = '';
        this.biodataFilterStatus = '';
      },

      // Masa kerja dalam satuan BULAN untuk keperluan pengurutan.
      // null = tanggal tidak ada/tidak valid/mendatang (selalu diletakkan di akhir).
      masaKerjaBulan(row) {
        try {
          const t = row && row.tglMasuk;
          if (!t || typeof t !== 'string') return null;
          const m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
          if (!m) return null;
          const start = new Date(+m[1], +m[2] - 1, +m[3]);
          const now = new Date();
          if (isNaN(start.getTime()) || start > now) return null;
          let years = now.getFullYear() - start.getFullYear();
          let months = now.getMonth() - start.getMonth();
          if (now.getDate() < start.getDate()) months -= 1;
          if (months < 0) { years -= 1; months += 12; }
          if (years < 0) return null;
          return years * 12 + months;
        } catch (e) { return null; }
      },

      get biodataRows() {
        if (!this.isBiodataTab) return [];
        let rows = this.moduleRows.slice();

        // 1) Filter status: AKTIF / TIDAK AKTIF (default tetap semua)
        const st = String(this.biodataFilterStatus || '').trim().toUpperCase();
        if (st === 'AKTIF' || st === 'TIDAK AKTIF') {
          rows = rows.filter(r => this.biodataStatus(r) === st);
        }

        // 2) Urut masa kerja: termuda (paling singkat) ke terlama, atau sebaliknya
        const urut = String(this.biodataFilterMasaKerja || '').trim().toUpperCase();
        if (urut === 'TERMUDA KE TERLAMA' || urut === 'TERLAMA KE TERMUDA') {
          const asc = urut === 'TERMUDA KE TERLAMA';
          const key = new Map();
          rows.forEach(r => key.set(r, this.masaKerjaBulan(r)));
          rows.sort((a, b) => {
            const A = key.get(a), B = key.get(b);
            if (A === null && B === null) return 0;
            if (A === null) return 1;   // data tanpa tanggal masuk selalu di bawah
            if (B === null) return -1;
            return asc ? A - B : B - A;
          });
        }
        return rows;
      },


      // Daftar opsi divisi didapat dari data master hrdDivisi
      get divisiOptions() {
        const src = this.moduleData.hrd_divisi || {};
        const lst = Object.values(src).map(r => String(r.nama || '').trim().toUpperCase()).filter(Boolean);
        return [...new Set(lst)].sort();
      },


      // Daftar NIK dari biodata (dropdown pengajuan cuti)
      get cutiNamaOptions() {
        const src = this.moduleData.hrd_biodata || {};
        return [...new Set(Object.values(src).filter(r => String(r.statusAktif || 'AKTIF').toUpperCase() !== 'TIDAK AKTIF').map(r => String(r.nama || '').trim().toUpperCase()).filter(Boolean))].sort();
      },
      // Ketika NIK dipilih, otomatis isi nama
      cutiAutoNik() {
        const nama = String(this.moduleForm.nama || '').trim().toUpperCase();
        const src = this.moduleData.hrd_biodata || {};
        const row = Object.values(src).find(r => String(r.nama || '').trim().toUpperCase() === nama);
        this.moduleForm.nik = row ? String(row.nik || '').trim() : '';
      },
      // Daftar jenis cuti dari master (format: "NAMA CUTI (X HARI)")
      get cutiJenisOptions() {
        const src = this.moduleData.hrd_jenis_cuti || {};
        return Object.values(src).map(r => {
          const nama = String(r.nama || '').trim().toUpperCase();
          const hari = r.jumlahHari || 0;
          return nama ? nama + ' (' + hari + ' HARI)' : '';
        }).filter(Boolean).sort();
      },
      // Ketika jenis cuti dipilih, otomatis isi jumlah hari
      cutiAutoHari() {
        const val = String(this.moduleForm.jenisCuti || '');
        const m = val.match(/\((\d+)\s*HARI\)/i);
        if (m) this.moduleForm.jumlahHari = Number(m[1]);
      },
      // Tahun filter saldo cuti
      cutiSaldoTahun: String(new Date().getFullYear()),
      get cutiSaldoTahunOptions() {
        const y = new Date().getFullYear(); return [y-2, y-1, y, y+1].map(String);
      },
      // SALDO CUTI: hitung per karyawan per tahun
      get cutiSaldoRows() {
        const tahun = String(this.cutiSaldoTahun || new Date().getFullYear());
        const bioSrc = this.moduleData.hrd_biodata || {};
        const cutiSrc = this.moduleData.hrd_pengajuan_cuti || {};
        const karyawanMap = {};
        // kumpulkan semua karyawan aktif
        for (const [id, r] of Object.entries(bioSrc)) {
          if (!r || !r.nik) continue;
          const statusAktif = String(r.statusAktif || 'AKTIF').toUpperCase();
          if (statusAktif === 'TIDAK AKTIF') continue;
          karyawanMap[String(r.nik).trim()] = { nik: String(r.nik).trim(), nama: String(r.nama || '-').toUpperCase(), divisi: String(r.divisi || '-').toUpperCase(), tglMasuk: r.tglMasuk || '' };
        }
        // hitung cuti disetujui per NIK per tahun
        const used = {};
        const added = {};
        for (const c of Object.values(cutiSrc)) {
          if (!c || String(c.status || '').toUpperCase() !== 'DISETUJUI') continue;
          const nik = String(c.nik || '').trim();
          const hari = Number(c.jumlahHari || 0);
          if (!nik || !hari) continue;
          // cek tahun (dari tanggal simpan)
          const y = c.createdAt ? String(new Date(c.createdAt).getFullYear()) : '';
          if (y !== tahun) continue;
          
          const opsi = String(c.opsiCuti || '').trim().toUpperCase();
          if (opsi === 'INFORMASI SAJA') {
            // tidak memotong, tidak menambah
          } else if (opsi === 'MENAMBAH CUTI TAHUNAN') {
            added[nik] = (added[nik] || 0) + hari;
          } else {
            // normal (memotong saldo)
            used[nik] = (used[nik] || 0) + hari;
          }
        }
        const CUTI_PER_TAHUN = 12;
        const SALDO_PER_HARI = 40000;
        const q = (this.globalQuery || '').trim().toUpperCase();
        const rows = Object.values(karyawanMap).map(k => {
          const digunakan = used[k.nik] || 0;
          const tersedia = CUTI_PER_TAHUN + (added[k.nik] || 0);
          const sisa = Math.max(0, tersedia - digunakan);
          const saldo = sisa * SALDO_PER_HARI;
          return { nik: k.nik, nama: k.nama, divisi: k.divisi, tersedia, digunakan, sisa, saldo };
        });
        if (q) return rows.filter(r => [r.nik, r.nama, r.divisi].some(v => v.includes(q)));
        rows.sort((a,b) => a.nama.localeCompare(b.nama));
        return rows;
      },
      cutiFormatRp(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); },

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

      // =====================================================================
      // HALAMAN DETAIL KARYAWAN (kartu biodata) — lihat, edit, tambah, foto, keluarga
      // =====================================================================
      get isDetailPage() { return this.activeTab === 'hrd_detail'; },
      get biodataEditing() { return this.biodataMode === 'edit' || this.biodataMode === 'add'; },
      get biodataReady() { return this.biodataMode === 'add' || !!this.biodataLiveRow(); },
      get biodataTodayIso() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      },
      // Data yang ditampilkan di kartu: baris tersimpan (lihat) atau draft form (edit/tambah)
      get biodataShown() {
        const live = this.biodataLiveRow();
        if (this.biodataMode === 'view') return live || {};
        const base = live || this.biodataDraftKeluarga; // keluarga tetap dari data tersimpan / draft
        return Object.assign({}, base, this.biodataForm);
      },

      // Akses basis data dipisah ke satu titik agar mudah diuji
      biodataDb() { return firebase.database(); },

      // Baris karyawan terkini dari Firestore (realtime). null bila tidak ada/dihapus.
      biodataLiveRow() {
        const id = this.biodataDetailId;
        if (id === null || id === undefined || id === '') return null;
        const src = (this.moduleData.hrd_biodata || {})[id];
        return src ? Object.assign({ firebaseKey: id }, src) : null;
      },
      biodataHasState() {
        return this.biodataDetailId !== null || this.biodataMode !== 'view' || this.keluargaModal;
      },
      biodataResetState() {
        this.biodataDetailId = null;
        this.biodataMode = 'view';
        this.biodataForm = {};
        this.biodataFormSnap = '';
        this.biodataDraftKeluarga = { pasangan: emptyPasangan(), anak: [] };
        this.biodataSaving = false;
        this.keluargaModal = false;
        this.keluargaSaving = false;
        this.keluargaSnap = '';
        this.keluargaForm = { pasangan: emptyPasangan(), anak: [] };
      },
      biodataScrollTop() {
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
        try { const m = document.querySelector('main'); if (m && m.scrollTo) m.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      },

      // --- Navigasi halaman ---
      // Tombol "mata" di tabel biodata -> buka halaman kartu detail (mode lihat)
      biodataView(row) {
        if (!row || !row.firebaseKey) return;
        this.biodataResetState();
        this.biodataDetailId = row.firebaseKey;
        this.biodataMode = 'view';
        this.activeTab = 'hrd_detail';
        this.refreshIcons();
        this.biodataScrollTop();
      },
      // Tombol "TAMBAH DATA" di biodata -> halaman kartu kosong (mode tambah)
      biodataOpenAdd() {
        if (!this.canManage()) return;
        this.biodataResetState();
        this.biodataMode = 'add';
        this.biodataForm = this.biodataBuildForm(null);
        this.biodataFormSnap = JSON.stringify(this.biodataForm);
        this.activeTab = 'hrd_detail';
        this.refreshIcons();
        this.biodataScrollTop();
      },
      biodataStartEdit() {
        if (!this.canManage()) return;
        const live = this.biodataLiveRow();
        if (!live) return;
        this.biodataForm = this.biodataBuildForm(live);
        this.biodataFormSnap = JSON.stringify(this.biodataForm);
        this.biodataMode = 'edit';
        this.refreshIcons();
      },
      biodataDirty() {
        if (!this.biodataEditing) return false;
        if (JSON.stringify(this.biodataForm) !== this.biodataFormSnap) return true;
        const k = this.biodataDraftKeluarga;
        return this.biodataMode === 'add' && !!(k && (k.anak.length || Object.values(k.pasangan).some(v => String(v || '').trim() !== '')));
      },
      // BATAL pada mode edit/tambah
      biodataCancelEdit() {
        if (this.biodataDirty() && !confirm('BATALKAN PERUBAHAN? DATA YANG BELUM DISIMPAN AKAN HILANG.')) return;
        if (this.biodataMode === 'add') { this.biodataKembali(true); return; }
        this.biodataMode = 'view';
        this.biodataForm = {};
        this.biodataFormSnap = '';
        this.refreshIcons();
      },
      // Kembali ke tabel biodata
      biodataKembali(skipConfirm) {
        if (!skipConfirm && this.biodataDirty() && !confirm('KEMBALI KE TABEL? DATA YANG BELUM DISIMPAN AKAN HILANG.')) return;
        this.biodataResetState();
        this.activeTab = 'hrd_biodata';
        this.refreshIcons();
        this.biodataScrollTop();
      },

      // --- Form & penyimpanan data pribadi ---
      biodataBuildForm(src) {
        const f = {};
        BIO_KEYS.forEach(k => {
          const v = src ? src[k] : '';
          f[k] = (v === undefined || v === null) ? '' : v;
        });
        f.foto = (src && typeof src.foto === 'string') ? src.foto : '';
        f.email = String(f.email || '').trim().toLowerCase(); // email selalu huruf kecil
        if (!String(f.statusAktif || '').trim()) f.statusAktif = 'AKTIF';
        return f;
      },
      // Validasi + susun payload. Mengembalikan null (dan menampilkan alert) bila tidak valid.
      biodataBuildPayload() {
        const f = this.biodataForm || {};
        const missing = [];
        if (!String(f.nama || '').trim()) missing.push('NAMA LENGKAP');
        if (!String(f.nik || '').trim()) missing.push('NIK');
        if (missing.length) { alert('WAJIB DIISI: ' + missing.join(', ')); return null; }
        const email = String(f.email || '').trim().toLowerCase();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('FORMAT EMAIL TIDAK VALID.'); return null; }
        const today = this.biodataTodayIso;
        if (f.tglLahir && String(f.tglLahir) > today) { alert('TANGGAL LAHIR TIDAK BOLEH MELEBIHI HARI INI.'); return null; }
        const payload = {};
        BIO_KEYS.forEach(k => {
          const v = f[k];
          if (k === 'email') payload[k] = email;
          else if (BIO_DATE_KEYS.includes(k)) payload[k] = String(v === undefined || v === null ? '' : v).trim();
          else payload[k] = upperTrim(v);
        });
        payload.foto = typeof f.foto === 'string' ? f.foto : '';
        return payload;
      },
      async biodataSave() {
        if (!this.biodataEditing || this.biodataSaving) return;
        if (!this.canManage()) return;
        const payload = this.biodataBuildPayload();
        if (!payload) return;
        this.biodataSaving = true;
        try {
          const db = this.biodataDb();
          payload.updatedAt = Date.now();
          if (this.biodataMode === 'add') {
            payload.createdAt = Date.now();
            payload.createdBy = this.currentUser || 'ADMIN';
            const dk = this.biodataDraftKeluarga || {};
            payload.pasangan = Object.assign(emptyPasangan(), dk.pasangan || {});
            payload.anak = (dk.anak || []).map(a => Object.assign({}, a));
            const p = db.ref('hrdBiodata').push(payload);
            const newId = p && p.key;
            await p;
            this.biodataForm = {};
            this.biodataFormSnap = '';
            this.biodataDraftKeluarga = { pasangan: emptyPasangan(), anak: [] };
            if (newId) { this.biodataDetailId = newId; this.biodataMode = 'view'; }
            else { this.biodataKembali(true); }
          } else {
            payload.updatedBy = this.currentUser || 'ADMIN';
            await db.ref('hrdBiodata/' + this.biodataDetailId).update(payload);
            this.biodataForm = {};
            this.biodataFormSnap = '';
            this.biodataMode = 'view';
          }
        } catch (e) {
          alert('ERROR: ' + e.message);
        }
        this.biodataSaving = false;
        this.refreshIcons();
      },

      // --- Foto profil: dipangkas persegi, dikecilkan, disimpan sebagai data-URL JPEG ---
      biodataPickFoto(ev) {
        const input = ev && ev.target;
        const file = input && input.files && input.files[0];
        if (input) input.value = ''; // izinkan memilih file yang sama lagi
        if (!file || !this.biodataEditing) return;
        if (!/^image\//i.test(file.type || '')) { alert('FILE HARUS BERUPA GAMBAR (JPG, PNG, ATAU WEBP).'); return; }
        if (file.size > 10 * 1024 * 1024) { alert('UKURAN FOTO TERLALU BESAR. MAKSIMAL 10 MB.'); return; }
        const reader = new FileReader();
        reader.onerror = () => alert('GAGAL MEMBACA FILE FOTO.');
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => alert('GAMBAR TIDAK DAPAT DIPROSES. COBA FORMAT JPG ATAU PNG.');
          img.onload = () => {
            try {
              const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
              const side = Math.min(w, h);
              if (!side) throw new Error('UKURAN GAMBAR TIDAK VALID');
              const out = Math.min(BIO_FOTO_SIZE, side);
              const canvas = document.createElement('canvas');
              canvas.width = out; canvas.height = out;
              const ctx = canvas.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, out, out);
              ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, out, out);
              this.biodataForm.foto = canvas.toDataURL('image/jpeg', 0.82);
            } catch (e) {
              alert('GAGAL MEMPROSES FOTO: ' + e.message);
            }
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      },
      biodataRemoveFoto() {
        if (this.biodataEditing) this.biodataForm.foto = '';
      },
      // Inisial nama untuk avatar bila tidak ada foto: "MUHAMMAD RIFQI" -> "MR"
      biodataInitials(nama) {
        const words = String(nama || '').trim().split(/\s+/).filter(Boolean);
        const first = [];
        for (const w of words) {
          const m = w.match(/[A-Za-z0-9\u00C0-\u024F]/);
          if (m) first.push(m[0]);
          if (first.length === 2) break;
        }
        if (first.length === 1) {
          const letters = (words.find(w => /[A-Za-z0-9\u00C0-\u024F]/.test(w)) || '').replace(/[^A-Za-z0-9\u00C0-\u024F]/g, '');
          if (letters.length >= 2) return letters.slice(0, 2).toUpperCase(); // satu kata: dua huruf pertama
        }
        return first.length ? first.join('').toUpperCase() : '?';
      },
      // Warna avatar tetap per karyawan (berdasarkan id, tidak berubah saat nama diketik)
      biodataAvatarClass() {
        const seed = String(this.biodataDetailId || 'BARU');
        let h = 0;
        for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
        return 'bg-gradient-to-br ' + BIO_AVATAR_COLORS[h % BIO_AVATAR_COLORS.length];
      },

      // --- Teks tampilan (mode lihat) ---
      biodataTtl(tempat, tgl) {
        const t = String(tempat || '').trim().toUpperCase();
        const g = String(tgl || '').trim() ? this.formatDateDisplay(String(tgl).trim()) : '';
        return [t, g].filter(Boolean).join(', ') || '-';
      },
      biodataFieldText(f) {
        const d = this.biodataShown || {};
        if (f.type === 'ttl') return this.biodataTtl(d.tempatLahir, d.tglLahir);
        if (f.type === 'computed') return this.masaKerja(d);
        const v = d[f.k];
        if (v === undefined || v === null || String(v).trim() === '') return '-';
        if (f.type === 'date') return this.formatDateDisplay(String(v));
        if (f.k === 'email') return String(v).toLowerCase();
        if (f.k === 'statusAktif') return this.biodataStatus(d);
        return String(v).toUpperCase();
      },

      // --- KELUARGA: data istri/suami + daftar anak (popup tambah/edit) ---
      biodataPasangan() {
        const p = (this.biodataShown || {}).pasangan;
        return Object.assign(emptyPasangan(), (p && typeof p === 'object') ? p : {});
      },
      biodataPasanganAda() {
        return Object.values(this.biodataPasangan()).some(v => String(v || '').trim() !== '');
      },
      biodataAnak() {
        const a = (this.biodataShown || {}).anak;
        if (Array.isArray(a)) return a;
        if (a && typeof a === 'object') return Object.values(a);
        return [];
      },
      // Istri bila karyawan laki-laki, Suami bila perempuan
      pasanganLabel() {
        const jk = String((this.biodataShown || {}).jenisKelamin || '').toUpperCase();
        if (jk === 'LAKI-LAKI') return 'ISTRI';
        if (jk === 'PEREMPUAN') return 'SUAMI';
        return 'ISTRI / SUAMI';
      },
      keluargaOpen() {
        if (!this.canManage()) return;
        const p = this.biodataPasangan();
        this.keluargaForm = {
          pasangan: {
            nama: p.nama || '', tempatLahir: p.tempatLahir || '', tglLahir: p.tglLahir || '',
            pekerjaan: p.pekerjaan || '', pendidikan: p.pendidikan || ''
          },
          anak: this.biodataAnak().map(a => Object.assign(emptyAnak(), {
            nama: (a && a.nama) || '', tempatLahir: (a && a.tempatLahir) || '', tglLahir: (a && a.tglLahir) || '',
            jenisKelamin: (a && a.jenisKelamin) || '', status: (a && a.status) || ''
          }))
        };
        this.keluargaSnap = JSON.stringify(this.keluargaForm);
        this.keluargaModal = true;
        this.refreshIcons();
      },
      keluargaClose() {
        if (this.keluargaSaving) return;
        if (this.keluargaModal && JSON.stringify(this.keluargaForm) !== this.keluargaSnap
            && !confirm('TUTUP TANPA MENYIMPAN? PERUBAHAN DATA KELUARGA AKAN HILANG.')) return;
        this.keluargaModal = false;
      },
      keluargaAddAnak() {
        this.keluargaForm.anak.push(emptyAnak());
        this.refreshIcons();
        this.$nextTick(() => {
          const el = this.$refs && this.$refs.keluargaBody;
          if (el) el.scrollTop = el.scrollHeight;
        });
      },
      keluargaRemoveAnak(i) {
        const a = this.keluargaForm.anak[i];
        if (!a) return;
        const filled = [a.nama, a.tempatLahir, a.tglLahir, a.jenisKelamin, a.status].some(v => String(v || '').trim() !== '');
        if (filled && !confirm('HAPUS DATA ANAK KE-' + (i + 1) + (a.nama ? ' (' + String(a.nama).toUpperCase() + ')' : '') + '?')) return;
        this.keluargaForm.anak.splice(i, 1);
      },
      // Validasi + susun payload keluarga. null bila tidak valid.
      keluargaBuildPayload() {
        const today = this.biodataTodayIso;
        const P = this.keluargaForm.pasangan || {};
        const pasangan = {
          nama: upperTrim(P.nama), tempatLahir: upperTrim(P.tempatLahir),
          tglLahir: String(P.tglLahir || '').trim(),
          pekerjaan: upperTrim(P.pekerjaan), pendidikan: upperTrim(P.pendidikan)
        };
        if (Object.values(pasangan).some(v => v !== '') && !pasangan.nama) {
          alert('NAMA ' + this.pasanganLabel() + ' WAJIB DIISI.'); return null;
        }
        if (pasangan.tglLahir && pasangan.tglLahir > today) {
          alert('TANGGAL LAHIR ' + this.pasanganLabel() + ' TIDAK BOLEH MELEBIHI HARI INI.'); return null;
        }
        const anak = [];
        const rows = this.keluargaForm.anak || [];
        for (let i = 0; i < rows.length; i++) {
          const a = rows[i];
          const r = {
            nama: upperTrim(a.nama), tempatLahir: upperTrim(a.tempatLahir),
            tglLahir: String(a.tglLahir || '').trim(),
            jenisKelamin: upperTrim(a.jenisKelamin), status: upperTrim(a.status)
          };
          if (Object.values(r).every(v => v === '')) continue; // baris kosong diabaikan
          if (!r.nama) { alert('NAMA ANAK PADA BARIS NO. ' + (i + 1) + ' WAJIB DIISI.'); return null; }
          if (r.tglLahir && r.tglLahir > today) { alert('TANGGAL LAHIR ANAK NO. ' + (i + 1) + ' TIDAK BOLEH MELEBIHI HARI INI.'); return null; }
          anak.push(r);
        }
        return { pasangan, anak };
      },
      async keluargaSave() {
        if (!this.keluargaModal || this.keluargaSaving) return;
        if (!this.canManage()) return;
        const data = this.keluargaBuildPayload();
        if (!data) return;
        this.keluargaSaving = true;
        try {
          if (this.biodataMode === 'add') {
            // Karyawan belum tersimpan: keluarga disimpan sementara & ikut tersimpan bersama data karyawan
            this.biodataDraftKeluarga = { pasangan: data.pasangan, anak: data.anak };
          } else {
            await this.biodataDb().ref('hrdBiodata/' + this.biodataDetailId).update({
              pasangan: data.pasangan, anak: data.anak, updatedAt: Date.now(), updatedBy: this.currentUser || 'ADMIN'
            });
          }
          this.keluargaModal = false;
          this.keluargaSnap = '';
        } catch (e) {
          alert('ERROR: ' + e.message);
        }
        this.keluargaSaving = false;
        this.refreshIcons();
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

      // ===== HALAMAN STATISTIK BULANAN PER KARYAWAN (koleksi hrdStatistik) =====
      get isStatPage() { return this.activeTab === 'hrd_statistik'; },
      get statNama() { return this.statKaryawan ? String(this.statKaryawan.nama || '-').toUpperCase() : '-'; },
      get statBulanOptions() { return STAT_BULAN.slice(); },
      get statTahunOptions() {
        const y = new Date().getFullYear();
        const out = [];
        for (let t = y - 5; t <= y + 1; t++) out.push(String(t));
        return out.reverse();
      },

      statBulanLabel(b) {
        const s = String(b || '').trim();
        if (!s) return '-';
        return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
      },
      statBulanIdx(b) {
        const i = STAT_BULAN.indexOf(String(b || '').trim().toUpperCase());
        return i < 0 ? 99 : i;
      },
      statNum(v) {
        if (v === undefined || v === null || String(v).trim() === '') return 0;
        const n = Number(v);
        return isNaN(n) || n < 0 ? 0 : n;
      },
      statRupiah(n) {
        return 'RP ' + Number(n || 0).toLocaleString('id-ID');
      },
      // Total Potongan = Rp 15.000 x Potongan
      statTotalRp(s) { return this.statNum(s && s.potongan) * STAT_POTONGAN_RP; },
      statFormPotongan() { return this.statNum(this.statForm.potongan) * STAT_POTONGAN_RP; },

      // Seluruh baris statistik milik karyawan terpilih (tanpa filter tahun)
      statEmpRows() {
        if (!this.statKaryawan) return [];
        const src = (this.moduleData && this.moduleData.hrd_statistik) || {};
        const id = String(this.statKaryawan.firebaseKey || '');
        const nama = String(this.statKaryawan.nama || '').trim().toUpperCase();
        return Object.keys(src)
          .map(k => Object.assign({ firebaseKey: k }, src[k]))
          .filter(s => (s.empId && String(s.empId) === id) || (!s.empId && String(s.empNama || '').trim().toUpperCase() === nama));
      },
      // Baris tampil (terfilter tahun) — urut kronologis menaik
      get statRows() {
        if (!this.isStatPage) return [];
        let rows = this.statEmpRows();
        const yf = String(this.statYearFilter || '');
        if (yf && yf !== 'SEMUA') rows = rows.filter(s => String(s.tahun) === yf);
        const q = (this.globalQuery || '').trim().toUpperCase();
        if (q) {
          rows = rows.filter(s => [
            this.statBulanLabel(s.bulan), s.tahun, s.totalHari, s.hariKerja,
            s.alfa, s.telat, s.cuti, s.libur, s.sakit, s.potongan
          ].map(v => String(v === undefined || v === null ? '' : v).toUpperCase()).join(' ').includes(q));
        }
        rows.sort((a, b) => (Number(a.tahun) - Number(b.tahun)) || (this.statBulanIdx(a.bulan) - this.statBulanIdx(b.bulan)) || ((a.createdAt || 0) - (b.createdAt || 0)));
        return rows;
      },
      // Pilihan tahun filter (tahun yang ada datanya + tahun berjalan)
      get statYearOptions() {
        const set = new Set();
        this.statEmpRows().forEach(s => { if (s.tahun !== undefined && s.tahun !== null && String(s.tahun) !== '') set.add(String(s.tahun)); });
        set.add(String(new Date().getFullYear()));
        return Array.from(set).sort((a, b) => Number(b) - Number(a));
      },
      // Baris TOTAL (penjumlahan + total potongan keseluruhan)
      get statTotals() {
        const t = { totalHari: 0, hariKerja: 0, alfa: 0, telat: 0, cuti: 0, libur: 0, sakit: 0, potongan: 0, totalRp: 0 };
        this.statRows.forEach(s => {
          t.totalHari += this.statNum(s.totalHari);
          t.hariKerja += this.statNum(s.hariKerja);
          t.alfa += this.statNum(s.alfa);
          t.telat += this.statNum(s.telat);
          t.cuti += this.statNum(s.cuti);
          t.libur += this.statNum(s.libur);
          t.sakit += this.statNum(s.sakit);
          t.potongan += this.statNum(s.potongan);
          t.totalRp += this.statTotalRp(s);
        });
        return t;
      },

      // Buka halaman statistik untuk karyawan terpilih (tombol statistik di tabel biodata)
      biodataOpenStats(row) {
        if (!row) return;
        const now = new Date();
        this.statKaryawan = Object.assign({}, row);
        this.statEditId = null;
        this.statForm = {
          bulan: STAT_BULAN[now.getMonth()],
          tahun: String(now.getFullYear()),
          totalHari: '', hariKerja: '', alfa: '', telat: '', cuti: '', libur: '', sakit: '', potongan: ''
        };
        this.statYearFilter = String(now.getFullYear());
        // Pindah ke tab semu statistik agar SEMUA klik submenu (termasuk BIODATA KARYAWAN) selalu menutup halaman ini
        this.activeTab = 'hrd_statistik';
        this.refreshIcons();
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      },
      // Reset state halaman statistik tanpa pindah tab (dipakai watcher saat pindah tab)
      statResetState() {
        this.statKaryawan = null;
        this.statEditId = null;
        this.statSaving = false;
        this.statYearFilter = '';
        this.statForm = { bulan: '', tahun: '', totalHari: '', hariKerja: '', alfa: '', telat: '', cuti: '', libur: '', sakit: '', potongan: '' };
      },
      // Kembali ke tabel biodata
      statKembali() {
        this.statResetState();
        this.activeTab = 'hrd_biodata';
        this.refreshIcons();
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      },
      // Isi form dari baris riwayat (mode edit, tanpa modal)
      statOpenEdit(s) {
        if (!s) return;
        if (!this.canManage()) return;
        this.statEditId = s.firebaseKey;
        this.statForm = {
          bulan: String(s.bulan || ''),
          tahun: String(s.tahun || ''),
          totalHari: (s.totalHari === undefined || s.totalHari === null) ? '' : s.totalHari,
          hariKerja: (s.hariKerja === undefined || s.hariKerja === null) ? '' : s.hariKerja,
          alfa: (s.alfa === undefined || s.alfa === null) ? '' : s.alfa,
          telat: (s.telat === undefined || s.telat === null) ? '' : s.telat,
          cuti: (s.cuti === undefined || s.cuti === null) ? '' : s.cuti,
          libur: (s.libur === undefined || s.libur === null) ? '' : s.libur,
          sakit: (s.sakit === undefined || s.sakit === null) ? '' : s.sakit,
          potongan: (s.potongan === undefined || s.potongan === null) ? '' : s.potongan
        };
        this.refreshIcons();
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      },
      statBatalEdit() {
        this.statEditId = null;
        this.statForm = {
          bulan: STAT_BULAN[new Date().getMonth()],
          tahun: String(new Date().getFullYear()),
          totalHari: '', hariKerja: '', alfa: '', telat: '', cuti: '', libur: '', sakit: '', potongan: ''
        };
        this.refreshIcons();
      },
      // Simpan data statistik bulanan (tambah / perbarui)
      async statSave() {
        if (!this.isStatPage || this.statSaving) return;
        if (!this.canManage()) return;
        const f = this.statForm || {};
        const missing = [];
        if (!String(f.bulan || '').trim()) missing.push('BULAN');
        if (!String(f.tahun || '').trim()) missing.push('TAHUN');
        if (missing.length) { alert('WAJIB DIISI: ' + missing.join(', ')); return; }
        this.statSaving = true;
        try {
          const payload = {
            empId: String(this.statKaryawan.firebaseKey || ''),
            empNama: String(this.statKaryawan.nama || '').toUpperCase(),
            bulan: String(f.bulan).toUpperCase(),
            tahun: Number(f.tahun),
            totalHari: this.statNum(f.totalHari),
            hariKerja: this.statNum(f.hariKerja),
            alfa: this.statNum(f.alfa),
            telat: this.statNum(f.telat),
            cuti: this.statNum(f.cuti),
            libur: this.statNum(f.libur),
            sakit: this.statNum(f.sakit),
            potongan: this.statNum(f.potongan),
            updatedAt: Date.now(),
            createdBy: this.currentUser || 'ADMIN'
          };
          const dbRef = firebase.database().ref('hrdStatistik');
          if (this.statEditId) {
            await dbRef.child(this.statEditId).update(payload);
          } else {
            payload.createdAt = Date.now();
            await dbRef.push(payload);
          }
          this.statYearFilter = String(payload.tahun);
          this.statEditId = null;
          this.statForm = {
            bulan: payload.bulan,
            tahun: String(payload.tahun),
            totalHari: '', hariKerja: '', alfa: '', telat: '', cuti: '', libur: '', sakit: '', potongan: ''
          };
        } catch (e) {
          try { console.error('GAGAL MENYIMPAN STATISTIK:', e); } catch (err) {}
          alert('GAGAL MENYIMPAN DATA STATISTIK. PERIKSA KONEKSI INTERNET LALU COBA LAGI.' + (e && e.message ? ' (' + e.message + ')' : ''));
        } finally {
          this.statSaving = false;
        }
        this.refreshIcons();
      },
      statDelete(s) {
        if (!s || !s.firebaseKey) return;
        if (!this.canManage()) return;
        const label = this.statBulanLabel(s.bulan) + ' ' + s.tahun;
        if (!confirm('HAPUS DATA STATISTIK ' + String(label).toUpperCase() + ' MILIK "' + this.statNama + '"?')) return;
        firebase.database().ref('hrdStatistik/' + s.firebaseKey).remove()
          .catch(err => alert('ERROR: ' + err.message));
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
      ['hrdBiodata', 'BIODATA KARYAWAN'], ['hrdAbsensi', 'ABSENSI KARYAWAN'], ['hrdPengajuanCuti', 'PENGAJUAN CUTI'], ['hrdSurat', 'SURAT PENTING'], ['hrdDivisi', 'MASTER DIVISI'], ['hrdJenisCuti', 'MASTER JENIS CUTI'],
      ['inventarisData', 'DATA INVENTARIS'],
      ['atkKeluarMasuk', 'ATK KELUAR MASUK'], ['atkPembelian', 'PEMBELIAN ATK'], ['atkPemakaian', 'PEMAKAIAN ATK'], ['atkStok', 'STOK ATK'],
      ['stokMinyakRem', 'STOK MINYAK REM'], ['stokOli', 'STOK OLI'], ['stokFilterOli', 'STOK FILTER OLI'], ['stokFilterSolar', 'STOK FILTER SOLAR'],
      ['cctvHistory', 'HISTORY CCTV'],
      ['inventarisHistory', 'HISTORY INVENTARIS']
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
        get() { return (this.isModuleTab || this.isStatPage) ? moduleGetter.call(this) : orig.call(this); }
      });
    };
    patchGetter('activeTableCount', function () { return this.isStatPage ? this.statRows.length : (this.isBiodataTab ? this.biodataRows.length : this.moduleRows.length); });
    patchGetter('globalSearchPlaceholder', function () { return this.isStatPage ? 'CARI RIWAYAT STATISTIK...' : (this.activeModule ? 'CARI ' + this.activeModule.title + '...' : 'CARI DATA...'); });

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
