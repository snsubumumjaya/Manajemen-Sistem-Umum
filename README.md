# SUPPORT UMUM — Login & Dashboard (Next.js + Firebase Firestore)

Migrasi dari single-file `index.html` (Alpine.js + Firebase) ke **Next.js (App Router)** dengan
database **Firebase Firestore** yang sama (project `laporan-div-umum`).

## Struktur
- `src/app/layout.tsx`, `src/app/page.tsx` — halaman utama (server component).
- `src/components/dashboard/template.html` — template UI asli (login, sidebar, semua tab & modal).
- `src/components/dashboard/DashboardShell.tsx` — merender template di server; `DashboardRuntime.tsx` menyalakan Alpine di client.
- `src/lib/firebase/` — konfigurasi Firebase, init, dan shim `firebase.database()` di atas Firestore.
- `src/lib/dashboard/app.ts` — logika aplikasi (komponen Alpine `dashApp`).
- `src/lib/dashboard/modules.ts` — modul HRD/Inventaris/ATK/Armada, hak akses, penguat login.
- `src/app/globals.css` — Tailwind + CSS asli.

Dependensi yang sebelumnya dari CDN (Alpine, Tailwind, Chart.js, PapaParse, Lucide, Firebase) kini dari npm.

## Menjalankan
    npm install
    npm run dev
    npm run build && npm start

Login bawaan: `ADMIN` / `ADMIN123` (atau akun pada koleksi `systemUsers`).
Konfigurasi Firebase dapat diganti lewat `NEXT_PUBLIC_FIREBASE_*` (lihat `.env.example`).
