// Security & formatting helpers

export function installSecurityGuards() {
  try {
    if (window.top !== window.self) window.top.location = window.self.location;
  } catch (e) {}

  try {
    if (!window.__safeOpenPatched) {
      window.__safeOpenPatched = true;
      const _open = window.open;
      window.open = function (url, target, features) {
        try {
          const f = (features ? features + ',' : '') + 'noopener,noreferrer';
          const w = _open.call(window, url, target, f);
          if (w) {
            try { w.opener = null; } catch (e) {}
          }
          return w;
        } catch (e) {
          return _open.call(window, url, target, features);
        }
      };
    }
  } catch (e) {}
}

export async function sha256Hex(str) {
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function todayIso() {
  return new Date().toISOString().split('T')[0];
}

export function currentMonthIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function defaultMonthRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const monthStr = String(month).padStart(2, '0');
  const lastDay = String(new Date(year, month, 0).getDate()).padStart(2, '0');
  return {
    start: `${year}-${monthStr}-01`,
    end: `${year}-${monthStr}-${lastDay}`,
  };
}

export function getTodayId() {
  const now = new Date();
  const hari = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'][now.getDay()];
  const bulan = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'][now.getMonth()];
  return `${hari}, ${now.getDate()} ${bulan} ${now.getFullYear()}`;
}

export function formatDateDisplay(dateStr) {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];
    const month = monthNames[parseInt(parts[1], 10) - 1] || parts[1];
    const day = parseInt(parts[2], 10);
    return `${day} ${month} ${year}`;
  }
  return String(dateStr).toUpperCase();
}

export function formatDivisiDisplay(div) {
  if (!div) return '-';
  const d = String(div).trim().toUpperCase();
  if (d === 'INTERNASIONAL') return 'INTER';
  if (d === 'DOMESTIK') return 'DOM';
  return d;
}

export function formatBulanDisplay(bulanStr) {
  if (!bulanStr) return '-';
  const parts = String(bulanStr).split('-');
  if (parts.length === 2) {
    const year = parts[0];
    const monthNames = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
    const month = monthNames[parseInt(parts[1], 10) - 1] || parts[1];
    return `${month} ${year}`;
  }
  return String(bulanStr).toUpperCase();
}

export function formatRupiah(val) {
  if (val === '' || val === null || val === undefined || isNaN(val) || Number(val) === 0) return '-';
  return 'Rp ' + Number(val).toLocaleString('id-ID');
}

export function formatDateForDb(rawDate) {
  if (!rawDate) return todayIso();
  const s = rawDate.toString().trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const indoMonths = {
    JANUARI: '01', JAN: '01',
    FEBRUARI: '02', FEB: '02',
    MARET: '03', MAR: '03',
    APRIL: '04', APR: '04',
    MEI: '05',
    JUNI: '06', JUN: '06',
    JULI: '07', JUL: '07',
    AGUSTUS: '08', AGT: '08', AUG: '08',
    SEPTEMBER: '09', SEP: '09',
    OKTOBER: '10', OKT: '10', OCT: '10',
    NOVEMBER: '11', NOV: '11',
    DESEMBER: '12', DES: '12', DEC: '12',
  };
  const parts = s.split(/[\s\-/\\]+/);
  if (parts.length >= 3) {
    const d = parts[0].padStart(2, '0');
    let m = parts[1].toUpperCase();
    let y = parts[2];
    if (indoMonths[m]) m = indoMonths[m];
    else if (!isNaN(m)) m = m.padStart(2, '0');
    if (y.length === 2) y = '20' + y;
    return `${y}-${m}-${d}`;
  }
  const dObj = new Date(s);
  if (!isNaN(dObj.getTime())) return dObj.toISOString().split('T')[0];
  return s;
}

export function downloadXls(filename, htmlBody) {
  const uri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(htmlBody);
  const a = document.createElement('a');
  a.href = uri;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadCsv(filename, csvString) {
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function printHtmlPdf(title, style, bodyHtml, width = 1000) {
  const win = window.open('', '', `height=700,width=${width}`);
  if (!win) return;
  win.document.write(`<html><head><title>${title}</title><style>${style}</style></head><body>${bodyHtml}</body></html>`);
  win.document.close();
  win.document.focus();
  setTimeout(() => {
    win.print();
    win.close();
  }, 500);
}
