import React, { useEffect, useRef, useState } from 'react';
import { Download, ChevronDown, FileSpreadsheet, FileText, FileCode } from 'lucide-react';

export default function ExportDropdown({ onExport }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center justify-center px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-medium rounded-xl transition cursor-pointer"
      >
        <Download className="w-4 h-4 mr-2" />
        EXPORT <ChevronDown className="w-3.5 h-3.5 ml-1.5" />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-36 bg-white border border-zinc-200 rounded-xl shadow-xl py-1 z-50 text-xs font-medium">
          <div
            onClick={() => { onExport('xls'); setOpen(false); }}
            className="px-4 py-2 hover:bg-zinc-100 cursor-pointer flex items-center space-x-2"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>EXPORT .XLS</span>
          </div>
          <div
            onClick={() => { onExport('csv'); setOpen(false); }}
            className="px-4 py-2 hover:bg-zinc-100 cursor-pointer flex items-center space-x-2"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>EXPORT .CSV</span>
          </div>
          <div
            onClick={() => { onExport('pdf'); setOpen(false); }}
            className="px-4 py-2 hover:bg-zinc-100 cursor-pointer flex items-center space-x-2"
          >
            <FileCode className="w-3.5 h-3.5 text-rose-600" />
            <span>EXPORT .PDF</span>
          </div>
        </div>
      )}
    </div>
  );
}
