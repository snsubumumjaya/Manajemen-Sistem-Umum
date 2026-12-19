import React from 'react';
import {
  PanelLeft,
  LayoutDashboard,
  UserCog,
  Wrench,
  Database,
  FileText,
  UsersRound,
  Package,
  ClipboardList,
  Truck,
  Boxes,
  DatabaseBackup,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

function SidebarContent({ isMobile = false }) {
  const {
    sidebarOpen,
    setSidebarOpen,
    setMobileMenu,
    activeTab,
    setActiveTab,
    laporanSubTab,
    setLaporanSubTab,
    setBackupView,
    currentUserRole,
    dataMenuOpen,
    setDataMenuOpen,
    laporanMenuOpen,
    setLaporanMenuOpen,
    maintanceMenuOpen,
    setMaintanceMenuOpen,
    hrdMenuOpen,
    setHrdMenuOpen,
    inventarisMenuOpen,
    setInventarisMenuOpen,
    atkMenuOpen,
    setAtkMenuOpen,
    armadaMenuOpen,
    setArmadaMenuOpen,
    armadaStokOpen,
    setArmadaStokOpen,
    canAccessMenu,
    canAccessAny,
    hasLaporanAccess,
  } = useApp();

  const closeMenusOnNav = () => {
    setDataMenuOpen(false);
    setLaporanMenuOpen(false);
    setMaintanceMenuOpen(false);
    if (isMobile) setMobileMenu(false);
  };

  const navTo = (tab) => {
    setActiveTab(tab);
    if (isMobile) setMobileMenu(false);
  };

  const navToLaporan = (sub) => {
    if (sub === 'backup') setBackupView('list');
    setLaporanSubTab(sub);
    if (isMobile) setMobileMenu(false);
  };

  const openPanel = isMobile || sidebarOpen;

  const laporanItems = [
    { key: 'penanganan', label: 'PENANGANAN' },
    { key: 'penangananLuar', label: 'PENANGANAN DILUAR JAM KERJA' },
    { key: 'pembelian', label: 'PEMBELIAN INVENTARIS' },
    { key: 'backup', label: 'BACKUP DATA' },
    { key: 'maintance', label: 'MAINTANCE KOMPUTER' },
    { key: 'air', label: 'AIR' },
    { key: 'gps', label: 'GPS' },
    { key: 'orbit', label: 'KUOTA MODEM' },
    { key: 'ups', label: 'UPS' },
    { key: 'sparepart', label: 'SPAREPART KOMPUTER' },
  ];

  return (
    <>
      {!isMobile && (
        <div className="pointer-events-none absolute bottom-0 left-0 z-0 select-none" aria-hidden="true">
          <svg
            width={sidebarOpen ? 150 : 74}
            height={sidebarOpen ? 150 : 74}
            viewBox="0 0 120 120"
            fill="none"
            className="transition-all duration-300 -mb-6 -ml-5"
          >
            <defs>
              <linearGradient id="lapGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="100%" stopColor="#6ee7b7" />
              </linearGradient>
            </defs>
            <g opacity="0.34" stroke="url(#lapGrad)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <rect x="27" y="30" width="66" height="44" rx="5" />
              <rect x="35" y="38" width="50" height="28" rx="2.5" opacity="0.55" />
              <path d="M42 46h16M42 53h26M42 60h11" opacity="0.65" strokeWidth="2.6" />
              <path d="M17 82h86l-5.5 9a5 5 0 0 1-4.3 2.4H26.8a5 5 0 0 1-4.3-2.4L17 82z" />
              <path d="M52 86.5h16" strokeWidth="2.6" opacity="0.7" />
            </g>
          </svg>
        </div>
      )}

      {/* Header */}
      <div className="relative z-10 h-16 flex items-center justify-between px-6 border-b border-zinc-100">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 shadow-xs p-1">
            <img src="https://cdn-icons-png.flaticon.com/512/18631/18631482.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          {openPanel && (
            <span className="font-bold text-[13px] leading-none tracking-tight text-zinc-900 whitespace-nowrap">
              SISTEM DIV UMUM
            </span>
          )}
        </div>
        {isMobile ? (
          <button onClick={() => setMobileMenu(false)} className="text-zinc-400 hover:text-zinc-900 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-zinc-400 hover:text-zinc-900 p-1 rounded-md hover:bg-zinc-100 transition cursor-pointer">
            <PanelLeft className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="relative z-10 flex-1 py-6 px-4 space-y-4 overflow-y-auto">
        <div>
          {openPanel && <p className="px-3 text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">MENU UTAMA</p>}

          <div className="space-y-1 mb-2">
            <a
              onClick={() => { setActiveTab('dashboard'); closeMenusOnNav(); }}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                activeTab === 'dashboard' ? 'bg-zinc-100 text-zinc-900 font-medium' : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <LayoutDashboard className="w-5 h-5 shrink-0" />
              {openPanel && <span className="text-sm font-semibold">DASHBOARD</span>}
            </a>
          </div>

          {currentUserRole === 'ADMIN' && (
            <div className="space-y-1 mb-2">
              <a
                onClick={() => { setActiveTab('manage_users'); closeMenusOnNav(); }}
                className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                  activeTab === 'manage_users' ? 'bg-zinc-100 text-zinc-900 font-medium' : 'text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <UserCog className="w-5 h-5 shrink-0" />
                {openPanel && <span className="text-sm font-semibold">USER</span>}
              </a>
            </div>
          )}

          {/* MAINTANCE */}
          <div className="space-y-1">
            <div
              onClick={() => {
                const next = !maintanceMenuOpen;
                setMaintanceMenuOpen(next);
                if (!next) {
                  setDataMenuOpen(false);
                  setLaporanMenuOpen(false);
                }
              }}
              className={`flex items-center px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                ['user', 'inventaris', 'armada', 'apar', 'laporan'].includes(activeTab)
                  ? 'bg-zinc-100 text-zinc-900 font-medium'
                  : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Wrench className="w-5 h-5 shrink-0" />
                {openPanel && <span className="text-sm font-semibold">MAINTANCE</span>}
              </div>
            </div>

            {openPanel && maintanceMenuOpen && (
              <div className="maint-panel mt-1.5 space-y-0.5">
                {/* DATA */}
                <div>
                  <div
                    onClick={() => {
                      const next = !dataMenuOpen;
                      setDataMenuOpen(next);
                      if (next) setLaporanMenuOpen(false);
                    }}
                    className={`maint-parent flex items-center cursor-pointer group ${
                      dataMenuOpen || ['user', 'inventaris', 'armada', 'apar'].includes(activeTab) ? 'maint-open' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Database className="w-4 h-4 shrink-0" />
                      <span className="text-[13px] font-semibold">DATA</span>
                    </div>
                  </div>
                  {dataMenuOpen && (
                    <div className="maint-children">
                      {currentUserRole !== 'MANAJEMEN' && canAccessMenu('user') && (
                        <a onClick={() => navTo('user')} className={activeTab === 'user' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                          <span>USER</span>
                        </a>
                      )}
                      {canAccessMenu('inventaris') && (
                        <a onClick={() => navTo('inventaris')} className={activeTab === 'inventaris' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                          <span>INVENTARIS</span>
                        </a>
                      )}
                      {canAccessMenu('armada') && (
                        <a onClick={() => navTo('armada')} className={activeTab === 'armada' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                          <span>ARMADA</span>
                        </a>
                      )}
                      {canAccessMenu('apar') && (
                        <a onClick={() => navTo('apar')} className={activeTab === 'apar' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                          <span>APAR</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* LAPORAN */}
                <div className="space-y-1 mt-2">
                  <div
                    onClick={() => {
                      const next = !laporanMenuOpen;
                      setLaporanMenuOpen(next);
                      if (next) setDataMenuOpen(false);
                    }}
                    className={`maint-parent flex items-center cursor-pointer group ${
                      laporanMenuOpen || activeTab === 'laporan' ? 'maint-open' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="text-[13px] font-semibold">LAPORAN</span>
                    </div>
                  </div>
                  {laporanMenuOpen && (
                    <div className="maint-children">
                      {laporanItems.map((it) =>
                        hasLaporanAccess(it.key) ? (
                          <a
                            key={it.key}
                            onClick={() => navToLaporan(it.key)}
                            className={activeTab === 'laporan' && laporanSubTab === it.key ? 'bg-zinc-50' : ''}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                            <span>{it.label}</span>
                          </a>
                        ) : null
                      )}
                      {hasLaporanAccess('cctv') && (
                        <a onClick={() => navTo('cctv')} className={activeTab === 'cctv' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                          <span>HISTORY CCTV</span>
                        </a>
                      )}
                      {hasLaporanAccess('inv_history') && (
                        <a onClick={() => navTo('inv_history')} className={activeTab === 'inv_history' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                          <span>HISTORY INVENTARIS</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* HRD */}
        {canAccessAny(['hrd_biodata', 'hrd_absensi', 'hrd_cuti', 'hrd_surat']) && (
          <div className="space-y-1 mt-2">
            <div
              onClick={() => setHrdMenuOpen(!hrdMenuOpen)}
              className={`flex items-center px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                ['hrd_biodata', 'hrd_absensi', 'hrd_cuti', 'hrd_surat'].includes(activeTab)
                  ? 'bg-zinc-100 text-zinc-900 font-medium'
                  : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <UsersRound className="w-5 h-5 shrink-0" />
                {openPanel && <span className="text-sm font-semibold">HRD</span>}
              </div>
            </div>
            {openPanel && hrdMenuOpen && (
              <div className="maint-panel mt-1.5">
                <div className="maint-children" style={{ marginLeft: 0, borderLeft: 'none', paddingLeft: 0 }}>
                  {canAccessMenu('hrd_biodata') && (
                    <a onClick={() => navTo('hrd_biodata')} className={activeTab === 'hrd_biodata' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>BIODATA KARYAWAN</span>
                    </a>
                  )}
                  {canAccessMenu('hrd_absensi') && (
                    <a onClick={() => navTo('hrd_absensi')} className={activeTab === 'hrd_absensi' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>ABSENSI</span>
                    </a>
                  )}
                  {canAccessMenu('hrd_cuti') && (
                    <a onClick={() => navTo('hrd_cuti')} className={activeTab === 'hrd_cuti' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>CUTI</span>
                    </a>
                  )}
                  {canAccessMenu('hrd_surat') && (
                    <a onClick={() => navTo('hrd_surat')} className={activeTab === 'hrd_surat' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>SURAT PENTING</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* INVENTARIS */}
        {canAccessMenu('inv_data') && (
          <div className="space-y-1 mt-2">
            <div
              onClick={() => setInventarisMenuOpen(!inventarisMenuOpen)}
              className={`flex items-center px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                activeTab === 'inv_data' ? 'bg-zinc-100 text-zinc-900 font-medium' : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Package className="w-5 h-5 shrink-0" />
                {openPanel && <span className="text-sm font-semibold">INVENTARIS</span>}
              </div>
            </div>
            {openPanel && inventarisMenuOpen && (
              <div className="maint-panel mt-1.5">
                <div className="maint-children" style={{ marginLeft: 0, borderLeft: 'none', paddingLeft: 0 }}>
                  <a onClick={() => navTo('inv_data')} className={activeTab === 'inv_data' ? 'bg-zinc-50' : ''}>
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>DATA INVENTARIS</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ATK */}
        {canAccessAny(['atk_keluar_masuk', 'atk_pembelian', 'atk_pemakaian', 'atk_stok']) && (
          <div className="space-y-1 mt-2">
            <div
              onClick={() => setAtkMenuOpen(!atkMenuOpen)}
              className={`flex items-center px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                ['atk_keluar_masuk', 'atk_pembelian', 'atk_pemakaian', 'atk_stok'].includes(activeTab)
                  ? 'bg-zinc-100 text-zinc-900 font-medium'
                  : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <ClipboardList className="w-5 h-5 shrink-0" />
                {openPanel && <span className="text-sm font-semibold">ALAT TULIS KANTOR</span>}
              </div>
            </div>
            {openPanel && atkMenuOpen && (
              <div className="maint-panel mt-1.5">
                <div className="maint-children" style={{ marginLeft: 0, borderLeft: 'none', paddingLeft: 0 }}>
                  {canAccessMenu('atk_keluar_masuk') && (
                    <a onClick={() => navTo('atk_keluar_masuk')} className={activeTab === 'atk_keluar_masuk' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>ATK KELUAR MASUK</span>
                    </a>
                  )}
                  {canAccessMenu('atk_pembelian') && (
                    <a onClick={() => navTo('atk_pembelian')} className={activeTab === 'atk_pembelian' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>PEMBELIAN</span>
                    </a>
                  )}
                  {canAccessMenu('atk_pemakaian') && (
                    <a onClick={() => navTo('atk_pemakaian')} className={activeTab === 'atk_pemakaian' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>PEMAKAIAN</span>
                    </a>
                  )}
                  {canAccessMenu('atk_stok') && (
                    <a onClick={() => navTo('atk_stok')} className={activeTab === 'atk_stok' ? 'bg-zinc-50' : ''}>
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>STOK</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ARMADA STOK BARANG */}
        {canAccessAny(['armada_stok_minyakrem', 'armada_stok_oli', 'armada_stok_filteroli', 'armada_stok_filtersolar']) && (
          <div className="space-y-1 mt-2">
            <div
              onClick={() => setArmadaMenuOpen(!armadaMenuOpen)}
              className={`flex items-center px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                ['armada_stok_minyakrem', 'armada_stok_oli', 'armada_stok_filteroli', 'armada_stok_filtersolar'].includes(activeTab)
                  ? 'bg-zinc-100 text-zinc-900 font-medium'
                  : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Truck className="w-5 h-5 shrink-0" />
                {openPanel && <span className="text-sm font-semibold">ARMADA</span>}
              </div>
            </div>
            {openPanel && armadaMenuOpen && (
              <div className="maint-panel mt-1.5 space-y-0.5">
                <div>
                  <div
                    onClick={() => setArmadaStokOpen(!armadaStokOpen)}
                    className={`maint-parent flex items-center cursor-pointer group ${armadaStokOpen ? 'maint-open' : ''}`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Boxes className="w-4 h-4 shrink-0" />
                      <span className="text-[13px] font-semibold">STOK BARANG</span>
                    </div>
                  </div>
                  {armadaStokOpen && (
                    <div className="maint-children">
                      {canAccessMenu('armada_stok_minyakrem') && (
                        <a onClick={() => navTo('armada_stok_minyakrem')} className={activeTab === 'armada_stok_minyakrem' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>MINYAK REM</span>
                        </a>
                      )}
                      {canAccessMenu('armada_stok_oli') && (
                        <a onClick={() => navTo('armada_stok_oli')} className={activeTab === 'armada_stok_oli' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>OLI</span>
                        </a>
                      )}
                      {canAccessMenu('armada_stok_filteroli') && (
                        <a onClick={() => navTo('armada_stok_filteroli')} className={activeTab === 'armada_stok_filteroli' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>FILTER OLI</span>
                        </a>
                      )}
                      {canAccessMenu('armada_stok_filtersolar') && (
                        <a onClick={() => navTo('armada_stok_filtersolar')} className={activeTab === 'armada_stok_filtersolar' ? 'bg-zinc-50' : ''}>
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" /><span>FILTER SOLAR</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* DATABASE (pinned at bottom) */}
      {canAccessMenu('database') && (
        <div
          className="relative z-10 shrink-0 mt-auto border-t border-emerald-900/15 px-4 py-4"
          style={{
            background:
              'linear-gradient(172deg, rgba(221, 252, 233, .92) 0%, rgba(199, 244, 216, .85) 55%, rgba(184, 240, 205, .80) 100%)',
          }}
        >
          {openPanel && <p className="px-3 text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">SISTEM</p>}
          <div className="space-y-1">
            <a
              onClick={() => { setActiveTab('database'); closeMenusOnNav(); }}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition cursor-pointer group ${
                activeTab === 'database' ? 'bg-zinc-100 text-zinc-900 font-medium' : 'text-zinc-600 hover:bg-zinc-50'
              } ${openPanel ? '' : 'justify-center'}`}
            >
              <DatabaseBackup className="w-5 h-5 shrink-0" />
              {openPanel && <span className="text-sm font-semibold">DATABASE</span>}
              {openPanel && (
                <span className="ml-auto text-[9px] font-extrabold tracking-widest bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                  BARU
                </span>
              )}
            </a>
            {openPanel && (
              <p className="px-3 pt-1 text-[10px] leading-relaxed text-zinc-400/80 font-medium">
                BACKUP &amp; RESTORE SELURUH DATA FIREBASE.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function Sidebar() {
  const { sidebarOpen, mobileMenu, setMobileMenu } = useApp();

  return (
    <>
      <aside
        id="sideNav"
        className={`${sidebarOpen ? 'w-64' : 'w-20'} hidden md:flex flex-col relative overflow-hidden transition-all duration-300 z-30`}
      >
        <SidebarContent isMobile={false} />
      </aside>

      {mobileMenu && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div onClick={() => setMobileMenu(false)} className="fixed inset-0 bg-zinc-900/50 backdrop-blur-xs" />
          <div id="mobileNav" className="relative w-72 h-full shadow-2xl flex flex-col z-10">
            <SidebarContent isMobile={true} />
          </div>
        </div>
      )}
    </>
  );
}
