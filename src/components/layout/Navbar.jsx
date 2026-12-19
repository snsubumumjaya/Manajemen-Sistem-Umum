import React, { useEffect, useRef, useState } from 'react';
import { Menu, Search, X, ChevronDown, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Navbar() {
  const {
    setMobileMenu,
    globalSearch,
    onGlobalSearch,
    globalSearchPlaceholder,
    activeTableCount,
    currentUser,
    currentUserRoleLabel,
    handleLogout,
  } = useApp();

  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="h-16 bg-white/85 backdrop-blur-md border-b border-zinc-200 px-4 md:px-8 flex items-center justify-between z-20 shrink-0">
      <div className="flex items-center justify-center gap-4 flex-1">
        <button onClick={() => setMobileMenu(true)} className="md:hidden text-zinc-500 hover:text-zinc-900 cursor-pointer">
          <Menu className="w-6 h-6" />
        </button>

        <div className="relative w-full max-w-md group mx-auto">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-zinc-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => onGlobalSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onGlobalSearch('');
            }}
            placeholder={globalSearchPlaceholder}
            autoComplete="off"
            className="w-full bg-zinc-100 border border-transparent focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-24 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none transition uppercase shadow-xs"
          />
          {globalSearch && (
            <div className="absolute inset-y-0 right-0 flex items-center gap-1.5 pr-2">
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                {activeTableCount === null ? 'CARI...' : `${activeTableCount} HASIL`}
              </span>
              <button
                type="button"
                onClick={() => onGlobalSearch('')}
                className="w-6 h-6 grid place-items-center text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition cursor-pointer"
                title="HAPUS PENCARIAN"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center space-x-3 p-1.5 hover:bg-zinc-100 rounded-xl transition cursor-pointer"
          >
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
              alt="Avatar"
              className="w-8 h-8 rounded-full object-cover grayscale"
            />
            <span className="hidden lg:block text-sm font-medium text-zinc-700">{currentUser}</span>
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-zinc-200 rounded-2xl shadow-xl py-2 z-50">
              <div className="px-4 py-2 border-b border-zinc-100">
                <p className="text-xs font-semibold text-zinc-900">{currentUser}</p>
                <p className="text-[11px] text-zinc-400 truncate lowercase">{currentUserRoleLabel}@SUPPORT</p>
              </div>
              <div className="border-t border-zinc-100 py-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center space-x-2 px-4 py-2 text-sm text-rose-600 hover:bg-zinc-100 cursor-pointer font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>KELUAR</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
