import { Chart, registerables } from "chart.js";

// Versi CDN Chart.js mendaftarkan semua controller secara otomatis;
// di versi npm kita daftarkan manual agar perilakunya identik.
Chart.register(...registerables);

export { Chart };
