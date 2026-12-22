import { createIcons, icons } from "lucide";

// Pembungkus agar kode lama `lucide.createIcons()` tetap bekerja
// (mengganti seluruh <i data-lucide="..."> dengan SVG).
const lucide = {
  createIcons: () => createIcons({ icons }),
};

// Template HTML memanggil `lucide.createIcons()` langsung dari atribut Alpine
// (mis. @click="...; lucide.createIcons()"), sehingga harus tersedia secara global.
if (typeof window !== "undefined") {
  (window as unknown as { lucide: typeof lucide }).lucide = lucide;
}

export default lucide;
