# CATATAN PORTING — GitHub `muhammadrifqi3670/coba` → lingkungan Vite

Seluruh isi repository GitHub **`muhammadrifqi3670/coba`** telah disalin apa adanya
(tanpa terkecuali). Lingkungan sandbox ini adalah **React + Vite** (bukan Next.js),
jadi seluruh **kode aplikasi** dipakai persis seperti aslinya, sementara berkas
khusus Next.js/Node (server) disimpan utuh di folder `nextjs-original/`.

## Isi repo (23 berkas) → lokasi di proyek ini

| Berkas di GitHub | Status di sini |
| --- | --- |
| `src/components/dashboard/template.html` (299 KB) | ✅ verbatim — `src/components/dashboard/template.html` |
| `src/lib/dashboard/app.ts` (177 KB) | ✅ verbatim — `src/lib/dashboard/app.ts` |
| `src/lib/dashboard/modules.ts` | ✅ verbatim |
| `src/lib/dashboard/chart.ts` | ✅ verbatim |
| `src/lib/dashboard/lucide.ts` | ✅ verbatim |
| `src/lib/firebase/config.ts` | ✅ verbatim |
| `src/lib/firebase/index.ts` | ✅ verbatim |
| `src/lib/firebase/firestore-shim.ts` | ✅ verbatim |
| `src/components/dashboard/DashboardRuntime.tsx` | ✅ verbatim + jaring pengaman (lihat bawah) |
| `src/components/dashboard/DashboardShell.tsx` | ⚙️ adaptasi kecil: `fs.readFileSync` → `import …?raw` (Vite) |
| `src/app/globals.css` | ✅ verbatim — `src/app/globals.css` |
| `src/app/page.tsx` | ✅ verbatim — di-render oleh `src/App.tsx` |
| `.env.example` | ✅ dibuat (disebut di README, tidak ada di repo) |
| `README.md` | ✅ verbatim di akar proyek |
| `next.config.ts` | 📦 `nextjs-original/next.config.ts` (CSP dipindah ke `<meta>` di `index.html`) |
| `eslint.config.mjs` | 📦 `nextjs-original/` |
| `drizzle.config.json` | 📦 `nextjs-original/` |
| `postcss.config.mjs` | 📦 `nextjs-original/` (Vite memakai `@tailwindcss/vite`) |
| `tsconfig.json` | 📦 `nextjs-original/` (akar tetap milik Vite) |
| `package.json` | 📦 `nextjs-original/` (akar tetap milik Vite) |
| `src/app/layout.tsx` | 📦 `nextjs-original/` (metadata + font dipindah ke `index.html`) |
| `src/app/api/health/route.ts` | 📦 `nextjs-original/` (endpoint server Next) |
| `src/db/index.ts`, `src/db/schema.ts` | 📦 `nextjs-original/` (Drizzle/pg, khusus server) |

## Yang diubah (dan kenapa)

1. **`DashboardShell.tsx`** — Next membaca template via `fs.readFileSync`; di Vite
   dipakai `import template from "./template.html?raw"`. Hasilnya string yang sama.
2. **`index.html`** — menerima `<title>`, `Content-Security-Policy` (dari
   `next.config.ts`), font Inter, dan shim `window.process` (dibutuhkan
   `src/lib/firebase/config.ts` yang membaca `process.env.NEXT_PUBLIC_*`).
3. **`src/index.css`** — meng-import `src/app/globals.css` (yang isinya verbatim).
4. **`DashboardRuntime.tsx`** — logika identik, hanya ditambah jaring pengaman:
   gagal memuat satu modul tidak membuat seluruh UI terkunci di balik `x-cloak`.

## Dependensi (dari CDN → npm, sesuai README repo)

`alpinejs` • `firebase` (compat) • `chart.js` • `papaparse` • `lucide`

## Menjalankan

```bash
npm install
npm run dev      # pengembangan
npm run build    # produksi → dist/index.html (single file)
npm run preview
```

**Login bawaan:** `ADMIN` / `ADMIN123` — atau akun apa pun pada koleksi
Firestore `systemUsers` (project `laporan-div-umum`).

## Perubahan fitur (di luar porting verbatim)

**Submenu HRD → BIODATA KARYAWAN** memakai tabel khusus (menggantikan tabel
generik hanya untuk tab `hrd_biodata`):

- Kolom: NO • NO KK • NAMA KARYAWAN • DIVISI • JABATAN • NO HP •
  MASA KERJA (dihitung otomatis dari TANGGAL MASUK) • STATUS (badge
  AKTIF hijau / TIDAK AKTIF merah) • AKSI.
- Tombol aksi per baris: **view** (modal detail lengkap + tombol EDIT DATA),
  **statistik** (modal statistik absensi dari koleksi `hrdAbsensi` — total,
  HADIR/IZIN/SAKIT/ALPHA/DINAS LUAR, % kehadiran, 5 riwayat terakhir),
  **toggle status** AKTIF/TIDAK AKTIF (konfirmasi + simpan ke Firestore),
  **hapus** (memakai `moduleDelete` generik).
- Field baru di skema: `noKk` (NO KK) dan `statusAktif` (AKTIF/TIDAK AKTIF);
  data lama tanpa `statusAktif` otomatis dianggap AKTIF. Label `status`
  menjadi STATUS KEPEGAWAIAN. Form tambah/edit generik otomatis mencakup
  field baru tersebut.
- Berkas yang diubah: `src/lib/dashboard/modules.ts` (skema + 14
  state/method `biodata*`/`masaKerja`) dan
  `src/components/dashboard/template.html` (kartu tabel khusus + 2 modal).

## Halaman Statistik Karyawan (pengganti modal)

Tombol **statistik** di tabel biodata membuka **halaman penuh**
(`STATISTIK - NAMA KARYAWAN`), bukan modal:

- **Kartu header** gaya modul asli (badge HRD + STATISTIK, judul
  `STATISTIK - NAMA`, deskripsi rumus) + tombol KEMBALI KE BIODATA.
- **Kartu Input Statistik Bulanan** (gaya form asli: label semibold, input
  `bg-zinc-50 rounded-xl`): Bulan (dropdown), Tahun, Total Hari, Hari Kerja,
  Alfa, Telat, Cuti, Libur, Sakit, Potongan + tombol gelap SIMPAN DATA /
  SIMPAN PERUBAHAN + BATAL saat mode edit (edit langsung di form ini,
  tanpa modal).
- **Total Potongan otomatis = Rp 15.000 × Potongan**, tampil live di bawah
  form (`RP 30.000` untuk potongan 2, dst.).
- **Kartu Riwayat Statistik** (tabel standar web: header `bg-zinc-100`):
  filter tahun, kolom Bulan • Tahun • Total Hari • Hari Kerja • Alfa •
  Telat • Cuti • Libur • Sakit • Potongan • **Total Potongan (badge rose)**
  • Aksi (edit amber, hapus rose — sama seperti baris biodata), plus baris
  **TOTAL** `bg-zinc-100` (penjumlahan + total potongan badge rose solid).
- Data tersimpan di koleksi Firestore baru **`hrdStatistik`**
  (realtime + ikut backup/restore Database Manager), terhubung ke karyawan
  via `empId` (+ fallback `empNama`). Tombol KEMBALI KE BIODATA dan
  otomatis keluar dari halaman saat pindah tab.
- **Perbaikan bug:**
  1. Header modul (judul BIODATA KARYAWAN + TAMBAH DATA) disembunyikan
     saat halaman statistik terbuka (`x-show="!isStatPage"`).
  2. Validasi simpan dilonggarkan — hanya BULAN & TAHUN yang wajib
     (angka kosong = 0) + `try/finally` agar tombol tidak macet + pesan
     error jelas (koneksi internet).
  3. Halaman statistik memakai **tab semu `hrd_statistik`** (bukan
     menumpang `hrd_biodata`), sehingga SEMUA klik submenu — termasuk
     BIODATA KARYAWAN — selalu berpindah tab dan menutup halaman
     statistik; state direset otomatis via watcher. Pencarian navbar juga
     memfilter riwayat statistik.
