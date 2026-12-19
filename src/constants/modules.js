const M = (key, collection, title, desc, badge, fields, icon) => ({
  key, collection, title, desc, badge, icon, fields,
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
  { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
];

export const MODULES = {
  hrd_biodata: M('hrd_biodata', 'hrdBiodata', 'BIODATA KARYAWAN', 'DATA INDUK KARYAWAN & RIWAYAT KEPEGAWAIAN.', ['HRD', 'BIODATA'], [
    { k: 'nik', label: 'NIK', type: 'text', req: true },
    { k: 'nama', label: 'NAMA KARYAWAN', type: 'text', req: true },
    { k: 'jabatan', label: 'JABATAN', type: 'text', req: false },
    { k: 'divisi', label: 'DIVISI', type: 'text', req: false },
    { k: 'status', label: 'STATUS', type: 'select', options: ['TETAP', 'KONTRAK', 'MAGANG'], req: false },
    { k: 'tglMasuk', label: 'TANGGAL MASUK', type: 'date', req: false },
    { k: 'noHp', label: 'NO. HP', type: 'text', req: false },
    { k: 'alamat', label: 'ALAMAT', type: 'textarea', req: false },
  ]),
  hrd_absensi: M('hrd_absensi', 'hrdAbsensi', 'ABSENSI KARYAWAN', 'CATATAN KEHADIRAN HARIAN KARYAWAN.', ['HRD', 'ABSENSI'], [
    { k: 'tanggal', label: 'TANGGAL', type: 'date', req: true },
    { k: 'nama', label: 'NAMA KARYAWAN', type: 'text', req: true },
    { k: 'divisi', label: 'DIVISI', type: 'text', req: false },
    { k: 'status', label: 'STATUS', type: 'select', options: ABSEN_STATUS, req: true },
    { k: 'jamMasuk', label: 'JAM MASUK', type: 'text', req: false },
    { k: 'jamKeluar', label: 'JAM KELUAR', type: 'text', req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
  hrd_cuti: M('hrd_cuti', 'hrdCuti', 'CUTI KARYAWAN', 'PENGAJUAN & PERSETUJUAN CUTI KARYAWAN.', ['HRD', 'CUTI'], [
    { k: 'nama', label: 'NAMA KARYAWAN', type: 'text', req: true },
    { k: 'jenis', label: 'JENIS CUTI', type: 'select', options: CUTI_JENIS, req: true },
    { k: 'tglMulai', label: 'TANGGAL MULAI', type: 'date', req: true },
    { k: 'tglSelesai', label: 'TANGGAL SELESAI', type: 'date', req: false },
    { k: 'status', label: 'STATUS', type: 'select', options: CUTI_STATUS, req: false },
    { k: 'alasan', label: 'ALASAN / KETERANGAN', type: 'textarea', req: false },
  ]),
  hrd_surat: M('hrd_surat', 'hrdSurat', 'SURAT PENTING', 'ARSIP SURAT PENTING PERUSAHAAN.', ['HRD', 'SURAT'], [
    { k: 'jenisSurat', label: 'JENIS SURAT', type: 'text', req: true },
    { k: 'nomor', label: 'NOMOR SURAT', type: 'text', req: false },
    { k: 'tanggal', label: 'TANGGAL SURAT', type: 'date', req: false },
    { k: 'perihal', label: 'PERIHAL', type: 'text', req: true },
    { k: 'kepada', label: 'KEPADA / TUJUAN', type: 'text', req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
  inv_data: M('inv_data', 'inventarisData', 'DATA INVENTARIS', 'PENDATAAN SELURUH BARANG INVENTARIS.', ['INVENTARIS'], [
    { k: 'kode', label: 'KODE BARANG', type: 'text', req: true },
    { k: 'nama', label: 'NAMA BARANG', type: 'text', req: true },
    { k: 'kategori', label: 'KATEGORI', type: 'text', req: false },
    { k: 'jumlah', label: 'JUMLAH', type: 'number', req: false },
    { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
    { k: 'lokasi', label: 'LOKASI', type: 'text', req: false },
    { k: 'kondisi', label: 'KONDISI', type: 'select', options: ['BAIK', 'RUSAK RINGAN', 'RUSAK BERAT'], req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
  atk_keluar_masuk: M('atk_keluar_masuk', 'atkKeluarMasuk', 'ATK KELUAR MASUK', 'CATATAN BARANG ATK YANG MASUK & KELUAR.', ['ATK', 'KELUAR MASUK'], [
    { k: 'tanggal', label: 'TANGGAL', type: 'date', req: true },
    { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
    { k: 'jenis', label: 'JENIS', type: 'select', options: ['MASUK', 'KELUAR'], req: true },
    { k: 'jumlah', label: 'JUMLAH', type: 'number', req: true },
    { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
    { k: 'petugas', label: 'PETUGAS', type: 'text', req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
  atk_pembelian: M('atk_pembelian', 'atkPembelian', 'PEMBELIAN ATK', 'RIWAYAT PEMBELIAN ALAT TULIS KANTOR.', ['ATK', 'PEMBELIAN'], [
    { k: 'tanggal', label: 'TANGGAL PEMBELIAN', type: 'date', req: true },
    { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
    { k: 'jumlah', label: 'JUMLAH', type: 'number', req: true },
    { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
    { k: 'harga', label: 'HARGA (RP)', type: 'number', req: false },
    { k: 'supplier', label: 'SUPPLIER / TOKO', type: 'text', req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
  atk_pemakaian: M('atk_pemakaian', 'atkPemakaian', 'PEMAKAIAN ATK', 'CATATAN PEMAKAIAN ATK PER DIVISI / KARYAWAN.', ['ATK', 'PEMAKAIAN'], [
    { k: 'tanggal', label: 'TANGGAL', type: 'date', req: true },
    { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
    { k: 'jumlah', label: 'JUMLAH', type: 'number', req: true },
    { k: 'satuan', label: 'SATUAN', type: 'text', req: false },
    { k: 'pemakai', label: 'PEMAKAI', type: 'text', req: false },
    { k: 'divisi', label: 'DIVISI', type: 'text', req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
  atk_stok: M('atk_stok', 'atkStok', 'STOK ATK', 'POSISI STOK ALAT TULIS KANTOR SAAT INI.', ['ATK', 'STOK'], STOK_FIELDS.map((f) => (f.k === 'merk' ? { k: 'lokasi', label: 'LOKASI / RAK', type: 'text', req: false } : f))),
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
    { k: 'kerusakan', label: 'KERUSAKAN', type: 'textarea', req: false },
  ]),
  inv_history: M('inv_history', 'inventarisHistory', 'HISTORY INVENTARIS', 'RIWAYAT PERPINDAHAN & KONDISI BARANG INVENTARIS.', ['LAPORAN', 'INVENTARIS'], [
    { k: 'kodeInventaris', label: 'KODE INVENTARIS', type: 'text', req: true },
    { k: 'namaBarang', label: 'NAMA BARANG', type: 'text', req: true },
    { k: 'kodeUser', label: 'KODE & USER', type: 'userkode', req: false },
    { k: 'posisiAwal', label: 'POSISI AWAL', type: 'text', req: false },
    { k: 'posisiTerakhir', label: 'POSISI TERAKHIR', type: 'text', req: false },
    { k: 'kondisi', label: 'KONDISI', type: 'select', options: ['BAIK', 'RUSAK RINGAN', 'RUSAK BERAT', 'HILANG'], req: false },
    { k: 'keterangan', label: 'KETERANGAN', type: 'textarea', req: false },
  ]),
};

export const GROUPS = {
  hrd: ['hrd_biodata', 'hrd_absensi', 'hrd_cuti', 'hrd_surat'],
  inventarisBaru: ['inv_data'],
  atk: ['atk_keluar_masuk', 'atk_pembelian', 'atk_pemakaian', 'atk_stok'],
  armadaBaru: ['armada_stok_minyakrem', 'armada_stok_oli', 'armada_stok_filteroli', 'armada_stok_filtersolar'],
};

export const LAPORAN_MENU_KEYS = [
  'penanganan', 'penangananLuar', 'pembelian', 'backup', 'maintance',
  'air', 'gps', 'orbit', 'ups', 'sparepart', 'cctv', 'inv_history',
];

export const ALL_ACCESS_KEYS = [
  'dashboard',
  'user', 'inventaris', 'armada', 'apar',
  ...LAPORAN_MENU_KEYS,
  'hrd_biodata', 'hrd_absensi', 'hrd_cuti', 'hrd_surat',
  'inv_data',
  'atk_keluar_masuk', 'atk_pembelian', 'atk_pemakaian', 'atk_stok',
  'armada_stok_minyakrem', 'armada_stok_oli', 'armada_stok_filteroli', 'armada_stok_filtersolar',
  'database',
];

export const ACCESS_GROUPS = [
  { group: 'MENU UTAMA', items: [{ key: 'dashboard', label: 'DASHBOARD' }] },
  {
    group: 'MAINTANCE → DATA',
    items: [
      { key: 'user', label: 'DATA → USER' },
      { key: 'inventaris', label: 'DATA → INVENTARIS' },
      { key: 'armada', label: 'DATA → ARMADA' },
      { key: 'apar', label: 'DATA → APAR' },
    ],
  },
  {
    group: 'MAINTANCE → LAPORAN',
    items: [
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
      { key: 'inv_history', label: 'HISTORY INVENTARIS' },
    ],
  },
  {
    group: 'HRD',
    items: [
      { key: 'hrd_biodata', label: 'BIODATA KARYAWAN' },
      { key: 'hrd_absensi', label: 'ABSENSI' },
      { key: 'hrd_cuti', label: 'CUTI' },
      { key: 'hrd_surat', label: 'SURAT PENTING' },
    ],
  },
  { group: 'INVENTARIS', items: [{ key: 'inv_data', label: 'DATA INVENTARIS' }] },
  {
    group: 'ALAT TULIS KANTOR',
    items: [
      { key: 'atk_keluar_masuk', label: 'ATK KELUAR MASUK' },
      { key: 'atk_pembelian', label: 'PEMBELIAN' },
      { key: 'atk_pemakaian', label: 'PEMAKAIAN' },
      { key: 'atk_stok', label: 'STOK' },
    ],
  },
  {
    group: 'ARMADA → STOK BARANG',
    items: [
      { key: 'armada_stok_minyakrem', label: 'MINYAK REM' },
      { key: 'armada_stok_oli', label: 'OLI' },
      { key: 'armada_stok_filteroli', label: 'FILTER OLI' },
      { key: 'armada_stok_filtersolar', label: 'FILTER SOLAR' },
    ],
  },
  { group: 'SISTEM', items: [{ key: 'database', label: 'DATABASE (BACKUP & RESTORE)' }] },
];

export const DB_COLLECTIONS = [
  { node: 'users', label: 'DATA USER' },
  { node: 'inventaris', label: 'INVENTARIS' },
  { node: 'armadaData', label: 'ARMADA' },
  { node: 'aparData', label: 'APAR' },
  { node: 'laporanPenanganans', label: 'PENANGANAN' },
  { node: 'laporanPenangananLuar', label: 'PENANGANAN LUAR JAM KERJA' },
  { node: 'pembelianData', label: 'PEMBELIAN INVENTARIS' },
  { node: 'backupUsers', label: 'USER BACKUP' },
  { node: 'backupDetail', label: 'RIWAYAT BACKUP' },
  { node: 'maintanceData', label: 'MAINTANCE KOMPUTER' },
  { node: 'airData', label: 'AIR' },
  { node: 'gpsData', label: 'GPS' },
  { node: 'orbitData', label: 'KUOTA MODEM' },
  { node: 'upsData', label: 'UPS' },
  { node: 'sparepartData', label: 'SPAREPART KOMPUTER' },
  { node: 'penanganans', label: 'MASTER JENIS PENANGANAN' },
  { node: 'systemUsers', label: 'AKUN SISTEM' },
  { node: 'hrdBiodata', label: 'BIODATA KARYAWAN' },
  { node: 'hrdAbsensi', label: 'ABSENSI KARYAWAN' },
  { node: 'hrdCuti', label: 'CUTI KARYAWAN' },
  { node: 'hrdSurat', label: 'SURAT PENTING' },
  { node: 'inventarisData', label: 'DATA INVENTARIS' },
  { node: 'atkKeluarMasuk', label: 'ATK KELUAR MASUK' },
  { node: 'atkPembelian', label: 'PEMBELIAN ATK' },
  { node: 'atkPemakaian', label: 'PEMAKAIAN ATK' },
  { node: 'atkStok', label: 'STOK ATK' },
  { node: 'stokMinyakRem', label: 'STOK MINYAK REM' },
  { node: 'stokOli', label: 'STOK OLI' },
  { node: 'stokFilterOli', label: 'STOK FILTER OLI' },
  { node: 'stokFilterSolar', label: 'STOK FILTER SOLAR' },
  { node: 'cctvHistory', label: 'HISTORY CCTV' },
  { node: 'inventarisHistory', label: 'HISTORY INVENTARIS' },
];

export const WARNA_PRESETS = [
  { hex: '', nama: 'TANPA WARNA' },
  { hex: '#FEF08A', nama: 'KUNING' },
  { hex: '#FECACA', nama: 'MERAH' },
  { hex: '#BBF7D0', nama: 'HIJAU' },
  { hex: '#BFDBFE', nama: 'BIRU' },
  { hex: '#FED7AA', nama: 'ORANYE' },
  { hex: '#E9D5FF', nama: 'UNGU' },
  { hex: '#E5E7EB', nama: 'ABU-ABU' },
];

export const DIVISI_OPTIONS = ['DOMESTIK', 'INTERNASIONAL', 'DARAT', 'UMUM', 'ADMIN', 'OG'];
