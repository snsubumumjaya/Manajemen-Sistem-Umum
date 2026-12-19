import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function SearchableDropdown({
  label,
  value,
  onChange,
  options = [],
  placeholder = '',
  inputClassName = 'w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 pr-10 text-sm outline-none uppercase',
  renderOption,
  onSelectItem,
  required = false,
  showCheck = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="relative" ref={wrapperRef}>
      {label && <label className="block font-semibold text-zinc-600 mb-1">{label}</label>}
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value.toUpperCase());
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
          required={required}
          className={inputClassName}
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="absolute right-2.5 text-zinc-400 hover:text-zinc-700 cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && options.length > 0 && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl max-h-48 overflow-y-auto z-50 py-1">
          {options.map((opt, idx) => {
            const key = typeof opt === 'string' ? opt : opt.kode || opt.noDymo || idx;
            return (
              <div
                key={key}
                onClick={() => {
                  if (onSelectItem) {
                    onSelectItem(opt);
                  } else {
                    onChange(typeof opt === 'string' ? opt : opt.value || '');
                  }
                  setOpen(false);
                }}
                className="px-3 py-2 text-xs hover:bg-zinc-100 cursor-pointer uppercase font-medium flex items-center justify-between gap-2"
              >
                {renderOption ? renderOption(opt) : <span>{String(opt)}</span>}
                {showCheck && value === opt && <Check className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
