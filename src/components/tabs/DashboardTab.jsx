import React, { useEffect } from 'react';
import { ShieldCheck, UserRound, CalendarDays, Users, Package, Truck, Flame } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTodayId } from '../../utils/helpers';

export default function DashboardTab() {
  const {
    currentUser,
    currentUserRoleLabel,
    users,
    inventaris,
    armadaData,
    aparData,
    setActiveTab,
    setActiveTableCount,
  } = useApp();

  useEffect(() => {
    setActiveTableCount(null);
  }, [setActiveTableCount]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/70 bg-gradient-to-br from-emerald-950 via-[#07362c] to-teal-900 px-6 py-8 md:py-10 shadow-lg shadow-emerald-950/30">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08] text-emerald-300" aria-hidden="true">
          <svg className="absolute -top-10 -left-10 w-64 h-64" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l2.4 6.9L21 11l-6.6 2.1L12 20l-2.4-6.9L3 11l6.6-2.1L12 2z" />
          </svg>
          <svg className="absolute -bottom-16 -right-8 w-80 h-80" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="11" />
          </svg>
          <svg className="absolute top-1/2 right-1/4 w-32 h-32" viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="4" width="16" height="16" rx="3" />
          </svg>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" aria-hidden="true" />
        <div className="relative text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-300/20 backdrop-blur-sm">
            <span className="relative flex w-1.5 h-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-emerald-300" />
            </span>
            <span className="text-[10px] font-semibold tracking-[0.2em] text-emerald-200/80">DASHBOARD UTAMA</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-[0.02em] leading-snug">
            <span className="text-emerald-100/70 font-light">SELAMAT DATANG DI </span>
            <span className="bg-gradient-to-r from-emerald-100 via-lime-100 to-teal-200 bg-clip-text text-transparent font-extrabold">
              SUPPORT UMUM
            </span>
          </h1>
          <div className="flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-emerald-500/50" />
            <span className="w-1 h-1 rounded-full bg-emerald-400/70" />
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-emerald-500/50" />
          </div>
          <p className="text-[11px] text-emerald-100/50 max-w-md mx-auto leading-relaxed tracking-[0.15em]">
            SUPPORT EVERYTHING FOR BETTER WORK.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-emerald-300/15 text-[10px] font-semibold text-emerald-100/70">
              <ShieldCheck className="w-3 h-3 text-emerald-300" />
              <span>{currentUserRoleLabel || 'ADMIN'}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-emerald-300/15 text-[10px] font-semibold text-emerald-100/70">
              <UserRound className="w-3 h-3 text-teal-300" />
              <span>{currentUser}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-emerald-300/15 text-[10px] font-semibold text-emerald-100/70">
              <CalendarDays className="w-3 h-3 text-lime-300" />
              <span className="font-mono">{getTodayId()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setActiveTab('user')}
          className="group relative bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs text-left transition-all hover:-translate-y-1 hover:shadow-md hover:border-zinc-300 cursor-pointer overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 rounded-bl-[40px] group-hover:bg-zinc-100 transition-colors" aria-hidden="true" />
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5 text-white" />
            </div>
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">TOTAL USER</p>
            <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{Object.keys(users).length}</p>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('inventaris')}
          className="group relative bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs text-left transition-all hover:-translate-y-1 hover:shadow-md hover:border-zinc-300 cursor-pointer overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 rounded-bl-[40px] group-hover:bg-zinc-100 transition-colors" aria-hidden="true" />
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Package className="w-5 h-5 text-white" />
            </div>
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">TOTAL INVENTARIS</p>
            <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{Object.keys(inventaris).length}</p>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('armada')}
          className="group relative bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs text-left transition-all hover:-translate-y-1 hover:shadow-md hover:border-zinc-300 cursor-pointer overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 rounded-bl-[40px] group-hover:bg-zinc-100 transition-colors" aria-hidden="true" />
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">TOTAL ARMADA</p>
            <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{Object.keys(armadaData).length}</p>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('apar')}
          className="group relative bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs text-left transition-all hover:-translate-y-1 hover:shadow-md hover:border-zinc-300 cursor-pointer overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-50 rounded-bl-[40px] group-hover:bg-zinc-100 transition-colors" aria-hidden="true" />
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">TOTAL APAR</p>
            <p className="text-2xl font-extrabold text-zinc-900 mt-0.5">{Object.keys(aparData).length}</p>
          </div>
        </button>
      </div>
    </div>
  );
}
