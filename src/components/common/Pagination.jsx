import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, ChevronLeft, ChevronRight } from 'lucide-react';

export function RowsPerPageDropdown({ value, onChange }) {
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
        className="flex items-center space-x-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
      >
        <span>VIEW: {value}</span>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-28 bg-white border border-zinc-200 rounded-xl shadow-lg py-1 z-50 text-xs font-medium">
          {[5, 10, 25, 50, 100].map((num) => (
            <div
              key={num}
              onClick={() => { onChange(num); setOpen(false); }}
              className="px-3 py-1.5 hover:bg-zinc-100 cursor-pointer flex items-center justify-between"
            >
              <span>{num} DATA</span>
              {value === num && <Check className="w-3.5 h-3.5 text-zinc-500" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PaginationBar({ currentPage, totalPages, totalCount, rowsPerPage, onPageChange }) {
  if (totalCount <= 0) return null;
  const start = (currentPage - 1) * rowsPerPage + 1;
  const end = Math.min(currentPage * rowsPerPage, totalCount);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 mt-4 border-t border-zinc-100 text-xs text-zinc-500">
      <div>
        MENAMPILKAN <span className="font-bold text-zinc-900">{start}</span> -{' '}
        <span className="font-bold text-zinc-900">{end}</span> DARI{' '}
        <span className="font-bold text-zinc-900">{totalCount}</span> DATA
      </div>
      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={() => currentPage > 1 && onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="w-8 h-8 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-2 font-bold text-zinc-900">{currentPage} / {totalPages || 1}</span>
        <button
          type="button"
          onClick={() => currentPage < totalPages && onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="w-8 h-8 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
