// @ts-nocheck
/* eslint-disable */
// ------------------------------------------------------------------
// Catatan porting:
// Pada versi Next.js file ini membaca template lewat `fs.readFileSync`.
// Di lingkungan Vite (browser) template dibaca memakai import `?raw`
// milik Vite — hasilnya identik: string template apa adanya.
// ------------------------------------------------------------------
import template from "./template.html?raw";
import DashboardRuntime from "./DashboardRuntime";

export default function DashboardShell() {
  return (
    <>
      {/* Root komponen Alpine: disembunyikan (x-cloak) sampai Alpine selesai inisialisasi */}
      <div
        {...({ "x-data": "dashApp()", "x-cloak": "" } as Record<string, string>)}
        className="contents"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: template }}
      />
      <DashboardRuntime />
    </>
  );
}
