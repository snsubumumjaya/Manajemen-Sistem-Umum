import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { MODULES } from './constants/modules';
import ExpoBackground from './components/layout/ExpoBackground';
import LoginScreen from './components/layout/LoginScreen';
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import DashboardTab from './components/tabs/DashboardTab';
import GenericModuleTab from './components/tabs/GenericModuleTab';
import ManageUsersTab from './components/tabs/ManageUsersTab';
import DatabaseTab from './components/tabs/DatabaseTab';
import DataUserTab from './components/tabs/DataUserTab';
import InventarisTab from './components/tabs/InventarisTab';
import ArmadaTab from './components/tabs/ArmadaTab';
import AparTab from './components/tabs/AparTab';
import LaporanPenangananTab from './components/tabs/LaporanPenangananTab';
import LaporanPenangananLuarTab from './components/tabs/LaporanPenangananLuarTab';
import PembelianTab from './components/tabs/PembelianTab';
import BackupDataTab from './components/tabs/BackupDataTab';
import MaintanceTab from './components/tabs/MaintanceTab';
import AirTab from './components/tabs/AirTab';
import GpsTab from './components/tabs/GpsTab';
import OrbitTab from './components/tabs/OrbitTab';
import UpsTab from './components/tabs/UpsTab';
import SparepartTab from './components/tabs/SparepartTab';

function MainView() {
  const {
    isLoggedIn,
    accessReady,
    activeTab,
    laporanSubTab,
    errorMsg,
    setErrorMsg,
  } = useApp();

  const renderTab = () => {
    if (activeTab === 'dashboard') return <DashboardTab />;
    if (MODULES[activeTab]) return <GenericModuleTab />;
    if (activeTab === 'manage_users') return <ManageUsersTab />;
    if (activeTab === 'database') return <DatabaseTab />;
    if (activeTab === 'user') return <DataUserTab />;
    if (activeTab === 'inventaris') return <InventarisTab />;
    if (activeTab === 'armada') return <ArmadaTab />;
    if (activeTab === 'apar') return <AparTab />;
    if (activeTab === 'laporan') {
      switch (laporanSubTab) {
        case 'penanganan': return <LaporanPenangananTab />;
        case 'penangananLuar': return <LaporanPenangananLuarTab />;
        case 'pembelian': return <PembelianTab />;
        case 'backup': return <BackupDataTab />;
        case 'maintance': return <MaintanceTab />;
        case 'air': return <AirTab />;
        case 'gps': return <GpsTab />;
        case 'orbit': return <OrbitTab />;
        case 'ups': return <UpsTab />;
        case 'sparepart': return <SparepartTab />;
        default: return <LaporanPenangananTab />;
      }
    }
    return <DashboardTab />;
  };

  return (
    <>
      <ExpoBackground />

      {!isLoggedIn && <LoginScreen />}

      {isLoggedIn && !accessReady && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#eef4f2]">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
            <p className="text-[11px] font-bold tracking-[0.22em] text-zinc-500 uppercase">Loading&hellip;</p>
          </div>
        </div>
      )}

      {isLoggedIn && accessReady && (
        <div className="relative z-10 flex h-screen overflow-hidden">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <Navbar />
            <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
              {errorMsg && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center justify-between">
                  <span>{errorMsg.toUpperCase()}</span>
                  <button onClick={() => setErrorMsg('')} className="font-bold cursor-pointer">
                    &times;
                  </button>
                </div>
              )}
              {renderTab()}
            </main>
          </div>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainView />
    </AppProvider>
  );
}
