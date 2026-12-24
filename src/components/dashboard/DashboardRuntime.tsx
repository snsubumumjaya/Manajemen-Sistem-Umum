"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __dashAlpineStarted?: boolean;
    Alpine?: unknown;
  }
}

/**
 * Menjalankan Alpine.js (komponen `dashApp`) di atas template HTML.
 * Seluruh dependensi (Firebase/Firestore, Chart.js, PapaParse, Lucide)
 * dimuat dari npm — bukan lagi dari CDN.
 *
 * Catatan porting (Vite): sama seperti versi Next.js, hanya ditambah
 * jaring pengaman agar UI tidak pernah "terkunci" di balik x-cloak
 * apabila salah satu modul gagal dimuat (mis. jaringan Firebase).
 */
export default function DashboardRuntime() {
  useEffect(() => {
    let cancelled = false; // cegah start ganda (React StrictMode / Fast Refresh)

    (async () => {
      try {
        const [{ default: Alpine }] = await Promise.all([import("alpinejs")]);
        if (cancelled) return;

        // Urutan penting: app mendaftarkan window.dashApp, lalu modules membungkusnya.
        // Kegagalan modul tidak boleh menghentikan Alpine sepenuhnya.
        try {
          await import("@/lib/dashboard/app");
        } catch (err) {
          console.error("Gagal memuat modul app:", err);
        }
        try {
          await import("@/lib/dashboard/modules");
        } catch (err) {
          console.error("Gagal memuat modul tambahan:", err);
        }

        window.Alpine = Alpine;
        Alpine.start();
        window.__dashAlpineStarted = true;
      } catch (err) {
        console.error("Gagal memulai aplikasi:", err);
        // Jaring pengaman: pastikan tampilan tetap terlihat.
        document.querySelectorAll("[x-cloak]").forEach((el) => el.removeAttribute("x-cloak"));
        window.__dashAlpineStarted = false;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
