import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { db } from '../firebase/db';
import {
  MODULES,
  GROUPS,
  LAPORAN_MENU_KEYS,
  ALL_ACCESS_KEYS,
} from '../constants/modules';
import {
  installSecurityGuards,
  sha256Hex,
  defaultMonthRange,
  currentMonthIso,
} from '../utils/helpers';

const AppContext = createContext(null);

function loadGuards() {
  try {
    return JSON.parse(localStorage.getItem('monodash_lock') || '{}') || {};
  } catch (e) {
    return {};
  }
}

function saveGuards(g) {
  try {
    localStorage.setItem('monodash_lock', JSON.stringify(g));
  } catch (e) {}
}

export function mapRoleKey(role) {
  const r = (role || '').toUpperCase();
  if (r === 'ADMIN') return 'ADMIN';
  if (r === 'KADIV' || r === 'MANAJEMEN') return 'MANAJEMEN';
  return 'OPERATOR';
}

export function isEntryRole(role) {
  return ['IT', 'HRD', 'OPS', 'OPERATOR'].includes((role || '').toUpperCase());
}

export function AppProvider({ children }) {
  useEffect(() => {
    installSecurityGuards();
  }, []);

  // Auth & Session
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('monodash_logged') === 'true');
  const [currentUser, setCurrentUser] = useState(() => localStorage.getItem('monodash_user') || 'ADMIN');
  const [currentUserRole, setCurrentUserRole] = useState(() => localStorage.getItem('monodash_role') || 'ADMIN');
  const [currentUserRoleLabel, setCurrentUserRoleLabel] = useState(
    () => localStorage.getItem('monodash_role_label') || localStorage.getItem('monodash_role') || 'ADMIN'
  );

  // Splash readiness
  const [accessReady, setAccessReady] = useState(false);
  const roleLoadedRef = useRef(false);
  const sysUsersLoadedRef = useRef(false);

  const markAccessReady = useCallback(() => {
    if (roleLoadedRef.current && sysUsersLoadedRef.current) {
      setAccessReady(true);
    }
  }, []);

  // UI Navigation
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeTab, setActiveTabState] = useState('dashboard');
  const [laporanSubTab, setLaporanSubTabState] = useState('penanganan');
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [laporanMenuOpen, setLaporanMenuOpen] = useState(false);
  const [maintanceMenuOpen, setMaintanceMenuOpen] = useState(false);
  const [hrdMenuOpen, setHrdMenuOpen] = useState(false);
  const [inventarisMenuOpen, setInventarisMenuOpen] = useState(false);
  const [atkMenuOpen, setAtkMenuOpen] = useState(false);
  const [armadaMenuOpen, setArmadaMenuOpen] = useState(false);
  const [armadaStokOpen, setArmadaStokOpen] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [activeCountOverride, setActiveCountOverride] = useState(null);
  const [searchTriggerNonce, setSearchTriggerNonce] = useState(0);

  // Shared cross-tab filter state
  const [filterOperator, setFilterOperator] = useState('ALL');
  const [backupView, setBackupView] = useState('list');
  const [filterDateRange] = useState(() => defaultMonthRange());
  const [filterOrbitBulanDefault] = useState(() => currentMonthIso());

  // Firestore data states
  const [users, setUsers] = useState({});
  const [inventaris, setInventaris] = useState({});
  const [penanganans, setPenanganans] = useState({});
  const [laporanPenanganans, setLaporanPenanganans] = useState({});
  const [laporanPenangananLuar, setLaporanPenangananLuar] = useState({});
  const [pembelianData, setPembelianData] = useState({});
  const [backupUsers, setBackupUsers] = useState({});
  const [backupDetail, setBackupDetail] = useState({});
  const [airData, setAirData] = useState({});
  const [armadaData, setArmadaData] = useState({});
  const [aparData, setAparData] = useState({});
  const [orbitData, setOrbitData] = useState({});
  const [upsData, setUpsData] = useState({});
  const [maintanceData, setMaintanceData] = useState({});
  const [sparepartData, setSparepartData] = useState({});
  const [gpsData, setGpsData] = useState({});
  const [systemUsers, setSystemUsers] = useState({
    admin_default: { username: 'ADMIN', password: 'ADMIN123', role: 'ADMIN', status: 'AKTIF' },
  });
  const [roleAccess, setRoleAccess] = useState({});
  const [moduleData, setModuleData] = useState({});

  // Login brute-force guards
  const [loginGuards, setLoginGuards] = useState(() => loadGuards());

  const handleLogout = useCallback(() => {
    setIsLoggedIn(false);
    localStorage.removeItem('monodash_logged');
    localStorage.removeItem('monodash_user');
    localStorage.removeItem('monodash_role');
    localStorage.removeItem('monodash_role_label');
    setCurrentUserRoleLabel('ADMIN');
  }, []);

  const isCreatorActive = useCallback(
    (createdBy) => {
      const cb = (createdBy || '').trim().toUpperCase();
      if (!cb || cb === '-') return true;
      let found = null;
      for (const k of Object.keys(systemUsers || {})) {
        const su = systemUsers[k];
        if ((su?.username || '').trim().toUpperCase() === cb) {
          found = su;
          break;
        }
      }
      if (!found) return false;
      return (found.status || 'AKTIF').toUpperCase() === 'AKTIF';
    },
    [systemUsers]
  );

  const isCurrentUserActive = useMemo(() => isCreatorActive(currentUser), [isCreatorActive, currentUser]);

  const canManage = useCallback(() => {
    if (!isCurrentUserActive) {
      alert('AKUN ANDA NON-AKTIF ATAU SUDAH DIHAPUS! ANDA TIDAK DAPAT MENGELOLA DATA.');
      handleLogout();
      return false;
    }
    if ((currentUserRole || '').toUpperCase() === 'MANAJEMEN') {
      alert('ROLE MANAJEMEN HANYA DAPAT MELIHAT DATA.');
      return false;
    }
    return true;
  }, [isCurrentUserActive, currentUserRole, handleLogout]);

  const ensureActiveSession = useCallback(() => {
    if (!isLoggedIn) return;
    if (!isCreatorActive(currentUser)) {
      alert('AKUN ANDA TELAH DINONAKTIFKAN ATAU DIHAPUS OLEH ADMINISTRATOR. SESI ANDA DIAKHIRI.');
      handleLogout();
    }
  }, [isLoggedIn, isCreatorActive, currentUser, handleLogout]);

  useEffect(() => {
    const timer = setTimeout(() => ensureActiveSession(), 150);
    return () => clearTimeout(timer);
  }, [systemUsers, ensureActiveSession]);

  // Session expiry (12h max, 30m idle)
  useEffect(() => {
    try {
      const t = parseInt(localStorage.getItem('monodash_login_at') || '0', 10);
      if (isLoggedIn && t && Date.now() - t > 12 * 3600 * 1000) {
        alert('SESI BERAKHIR (MAKSIMAL 12 JAM). SILAKAN LOGIN KEMBALI.');
        handleLogout();
        return;
      }
    } catch (e) {}

    const bump = () => {
      try {
        if (isLoggedIn) localStorage.setItem('monodash_last_active', String(Date.now()));
      } catch (e) {}
    };
    ['click', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
    const id = setInterval(() => {
      try {
        const last = parseInt(localStorage.getItem('monodash_last_active') || '0', 10);
        if (isLoggedIn && last && Date.now() - last > 30 * 60 * 1000) {
          alert('SESI BERAKHIR OTOMATIS KARENA TIDAK ADA AKTIVITAS SELAMA 30 MENIT.');
          handleLogout();
        }
      } catch (e) {}
    }, 60000);
    bump();

    return () => {
      ['click', 'keydown', 'touchstart'].forEach((ev) => window.removeEventListener(ev, bump));
      clearInterval(id);
    };
  }, [isLoggedIn, handleLogout]);

  // Subscribe to all Firestore collections
  useEffect(() => {
    const safetyTimer = setTimeout(() => setAccessReady(true), 6000);
    const unsubs = [];

    const bind = (node, setter, label) => {
      const unsub = db.ref(node).on(
        'value',
        (snap) => { setter(snap.val() || {}); },
        (err) => { setErrorMsg(`GAGAL MEMUAT ${label}: ${err.message}`); }
      );
      unsubs.push(unsub);
    };

    bind('users', setUsers, 'DATA USER');
    bind('inventaris', setInventaris, 'DATA INVENTARIS');
    bind('penanganans', setPenanganans, 'DATA PENANGANAN');
    bind('laporanPenanganans', setLaporanPenanganans, 'LAPORAN PENANGANAN');
    bind('laporanPenangananLuar', setLaporanPenangananLuar, 'LAPORAN PENANGANAN DILUAR JAM KERJA');
    bind('pembelianData', setPembelianData, 'DATA PEMBELIAN INVENTARIS');
    bind('backupUsers', setBackupUsers, 'DATA USER BACKUP');
    bind('backupDetail', setBackupDetail, 'DATA BACKUP');
    bind('airData', setAirData, 'DATA AIR');
    bind('armadaData', setArmadaData, 'DATA ARMADA');
    bind('aparData', setAparData, 'DATA APAR');
    bind('orbitData', setOrbitData, 'DATA ORBIT');
    bind('upsData', setUpsData, 'DATA UPS');
    bind('sparepartData', setSparepartData, 'DATA SPAREPART');
    bind('maintanceData', setMaintanceData, 'DATA MAINTANCE');
    bind('gpsData', setGpsData, 'DATA GPS');

    db.ref('systemUsers').once('value', (snap) => {
      if (!snap.val()) {
        db.ref('systemUsers').set({
          admin_default: { username: 'ADMIN', password: 'ADMIN123', role: 'ADMIN', status: 'AKTIF' },
        });
      }
    });

    unsubs.push(
      db.ref('systemUsers').on('value', (snap) => {
        sysUsersLoadedRef.current = true;
        markAccessReady();
        const val = snap.val();
        if (val) {
          setSystemUsers(val);
          const fixes = {};
          for (const k of Object.keys(val)) {
            const acc = val[k] || {};
            if (Array.isArray(acc.laporanAccess)) {
              const missing = LAPORAN_MENU_KEYS.filter((m) => !acc.laporanAccess.includes(m));
              if (missing.length > 0) {
                fixes['systemUsers/' + k + '/laporanAccess'] = [...new Set([...acc.laporanAccess, ...missing])];
              }
            }
          }
          if (Object.keys(fixes).length > 0) {
            db.ref().update(fixes).catch(() => {});
          }
        }
      })
    );

    unsubs.push(
      db.ref('roleAccess').on(
        'value',
        (snap) => {
          roleLoadedRef.current = true;
          setRoleAccess(snap.val() || {});
          markAccessReady();
        },
        (err) => {
          roleLoadedRef.current = true;
          markAccessReady();
          setErrorMsg('GAGAL MEMUAT HAK AKSES ROLE: ' + err.message);
        }
      )
    );

    Object.keys(MODULES).forEach((k) => {
      const col = MODULES[k].collection;
      unsubs.push(
        db.ref(col).on(
          'value',
          (snap) => {
            setModuleData((prev) => ({ ...prev, [k]: snap.val() || {} }));
          },
          (err) => {
            setErrorMsg('GAGAL MEMUAT ' + MODULES[k].title + ': ' + err.message);
          }
        )
      );
    });

    return () => {
      clearTimeout(safetyTimer);
      unsubs.forEach((u) => { if (typeof u === 'function') u(); });
    };
  }, [markAccessReady]);

  // Role & Menu access helpers
  const mySystemUser = useCallback(() => {
    const u = (currentUser || '').toUpperCase();
    for (const k of Object.keys(systemUsers || {})) {
      if (((systemUsers[k] || {}).username || '').toUpperCase() === u) return systemUsers[k];
    }
    return null;
  }, [currentUser, systemUsers]);

  const accessList = useCallback(
    (role) => {
      const cfg = (roleAccess || {})[role];
      if (!cfg || !Array.isArray(cfg.menus)) return ALL_ACCESS_KEYS.slice();
      return cfg.menus;
    },
    [roleAccess]
  );

  const canAccessMenu = useCallback(
    (key) => {
      if (!key || key === 'dashboard') return true;
      if ((currentUserRole || '').toUpperCase() === 'ADMIN') return true;
      const role = (currentUserRoleLabel || '').toUpperCase();
      if (!role || role === 'ADMIN') return true;
      if (!accessList(role).includes(key)) return false;
      if (LAPORAN_MENU_KEYS.includes(key)) {
        const me = mySystemUser();
        if (me && Array.isArray(me.laporanAccess) && !me.laporanAccess.includes(key)) return false;
      }
      return true;
    },
    [currentUserRole, currentUserRoleLabel, accessList, mySystemUser]
  );

  const canAccessAny = useCallback(
    (keys) => (keys || []).some((k) => canAccessMenu(k)),
    [canAccessMenu]
  );

  const hasLaporanAccess = useCallback(
    (subName) => {
      const role = (currentUserRole || '').toUpperCase();
      if (role === 'ADMIN') return true;
      if (!canAccessMenu(subName)) return false;
      const me = mySystemUser();
      if (me && Array.isArray(me.laporanAccess)) return me.laporanAccess.includes(subName);
      return true;
    },
    [currentUserRole, canAccessMenu, mySystemUser]
  );

  const syncMenuGroupsForTab = useCallback((tab) => {
    if (['user', 'inventaris', 'armada', 'apar'].includes(tab)) {
      setMaintanceMenuOpen(true);
      setDataMenuOpen(true);
      setLaporanMenuOpen(false);
    } else if (tab === 'laporan') {
      setMaintanceMenuOpen(true);
      setLaporanMenuOpen(true);
      setDataMenuOpen(false);
    }
    if (GROUPS.hrd.includes(tab)) setHrdMenuOpen(true);
    if (GROUPS.inventarisBaru.includes(tab)) setInventarisMenuOpen(true);
    if (GROUPS.atk.includes(tab)) setAtkMenuOpen(true);
    if (GROUPS.armadaBaru.includes(tab)) {
      setArmadaMenuOpen(true);
      setArmadaStokOpen(true);
    }
    if (tab === 'cctv' || tab === 'inv_history') setLaporanMenuOpen(true);
  }, []);

  const setActiveTab = useCallback(
    (tab, subTab = null) => {
      const nextSub = subTab !== null ? subTab : laporanSubTab;
      if (isLoggedIn) {
        if (tab === 'manage_users' && (currentUserRole || '').toUpperCase() !== 'ADMIN') {
          setActiveTabState('dashboard');
          return;
        }
        const checkKey = tab === 'laporan' ? nextSub : tab;
        if (checkKey && ALL_ACCESS_KEYS.includes(checkKey) && !canAccessMenu(checkKey)) {
          alert('AKSES DITOLAK: ROLE ' + (currentUserRoleLabel || '') + ' TIDAK DIIZINKAN MEMBUKA MENU INI.');
          setActiveTabState('dashboard');
          return;
        }
      }
      if (subTab !== null) setLaporanSubTabState(subTab);
      setActiveTabState(tab);
      syncMenuGroupsForTab(tab);
      setActiveCountOverride(null);
    },
    [isLoggedIn, currentUserRole, currentUserRoleLabel, laporanSubTab, canAccessMenu, syncMenuGroupsForTab]
  );

  const setLaporanSubTab = useCallback(
    (subTab) => {
      setActiveTab('laporan', subTab);
    },
    [setActiveTab]
  );

  // Global search helpers
  const globalQuery = useMemo(() => (globalSearch || '').trim().toUpperCase(), [globalSearch]);

  const matchGlobal = useCallback(
    (item, fields) => {
      if (!globalQuery) return true;
      if (!item) return false;
      return fields.some((f) => {
        const v = item[f];
        return v !== null && v !== undefined && String(v).toUpperCase().includes(globalQuery);
      });
    },
    [globalQuery]
  );

  const onGlobalSearch = useCallback((val) => {
    setGlobalSearch(val);
    setSearchTriggerNonce((n) => n + 1);
  }, []);

  const globalSearchPlaceholder = useMemo(() => {
    if (MODULES[activeTab]) return 'CARI ' + MODULES[activeTab].title + '...';
    const map = {
      dashboard: 'CARI DATA SISTEM...',
      manage_users: 'CARI AKUN PENGGUNA...',
      user: 'CARI DATA USER...',
      inventaris: 'CARI DATA INVENTARIS...',
      armada: 'CARI DATA ARMADA...',
      apar: 'CARI DATA APAR...',
      database: 'CARI KOLEKSI DATABASE...',
    };
    if (activeTab === 'laporan') {
      const lap = {
        penanganan: 'CARI LAPORAN PENANGANAN...',
        penangananLuar: 'CARI PENANGANAN DILUAR JAM KERJA...',
        pembelian: 'CARI PEMBELIAN INVENTARIS...',
        backup: 'CARI BACKUP DATA...',
        maintance: 'CARI MAINTANCE KOMPUTER...',
        air: 'CARI DATA PENGGUNAAN AIR...',
        gps: 'CARI LAPORAN GPS...',
        orbit: 'CARI KUOTA MODEM...',
        ups: 'CARI DATA UPS...',
        sparepart: 'CARI SPAREPART KOMPUTER...',
      };
      return lap[laporanSubTab] || 'CARI DATA LAPORAN...';
    }
    return map[activeTab] || 'CARI DATA SISTEM...';
  }, [activeTab, laporanSubTab]);

  // Brute-force / Login helpers
  const isLoginLocked = useCallback(
    (u) => {
      const g = loginGuards[(u || '').toUpperCase()];
      return !!(g && g.lockUntil && g.lockUntil > Date.now());
    },
    [loginGuards]
  );

  const failCount = useCallback(
    (u) => (loginGuards[(u || '').toUpperCase()] || {}).fails || 0,
    [loginGuards]
  );

  const lockRemaining = useCallback(
    (u) => {
      const g = loginGuards[(u || '').toUpperCase()] || {};
      const ms = Math.max(0, (g.lockUntil || 0) - Date.now());
      const m = Math.floor(ms / 60000);
      const s = Math.ceil((ms % 60000) / 1000);
      return (m > 0 ? m + ' MENIT ' : '') + s + ' DETIK';
    },
    [loginGuards]
  );

  const loginCaptchaRequired = useCallback(
    (u) => {
      const g = loginGuards[(u || '').toUpperCase()];
      return !!(g && g.needCaptcha && !isLoginLocked(u));
    },
    [loginGuards, isLoginLocked]
  );

  const recordLoginFail = useCallback((u) => {
    const key = (u || '').toUpperCase();
    setLoginGuards((prev) => {
      const next = { ...prev };
      const g = { ...(next[key] || { fails: 0, lockUntil: 0, needCaptcha: false }) };
      g.fails += 1;
      if (g.fails >= 3) g.needCaptcha = true;
      if (g.fails >= 5) {
        const delays = [30000, 120000, 300000, 600000, 900000];
        g.lockUntil = Date.now() + delays[Math.min(g.fails - 5, 4)];
      }
      next[key] = g;
      saveGuards(next);
      return next;
    });
  }, []);

  const clearLoginFail = useCallback((u) => {
    const key = (u || '').toUpperCase();
    setLoginGuards((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      saveGuards(next);
      return next;
    });
  }, []);

  const verifyPassword = useCallback(async (p, usr) => {
    try {
      if (usr.pwdSalt && usr.password) {
        const h = await sha256Hex(usr.pwdSalt + '|' + p);
        return h === usr.password;
      }
    } catch (e) {}
    return (usr.password || '').toUpperCase() === p;
  }, []);

  const upgradePassword = useCallback((key, p) => {
    try {
      const salt = [...crypto.getRandomValues(new Uint8Array(16))]
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      sha256Hex(salt + '|' + p)
        .then((h) => {
          db.ref('systemUsers/' + key).update({ password: h, pwdSalt: salt, updatedAt: Date.now() }).catch(() => {});
        })
        .catch(() => {});
    } catch (e) {}
  }, []);

  const completeLogin = useCallback(
    (username, actualRole) => {
      const key = mapRoleKey(actualRole);
      setIsLoggedIn(true);
      setCurrentUser(username);
      setCurrentUserRole(key);
      setCurrentUserRoleLabel(actualRole);
      localStorage.setItem('monodash_logged', 'true');
      localStorage.setItem('monodash_user', username);
      localStorage.setItem('monodash_role', key);
      localStorage.setItem('monodash_role_label', actualRole);
      try {
        localStorage.setItem('monodash_login_at', String(Date.now()));
        localStorage.setItem('monodash_last_active', String(Date.now()));
      } catch (e) {}
      clearLoginFail(username);
    },
    [clearLoginFail]
  );

  // Shared domain helpers
  const getUniqueDivisions = useCallback(
    (query = '') => {
      const divs = new Set();
      Object.values(users).forEach((u) => {
        if (u.divisi && u.divisi !== '-') divs.add(u.divisi.toUpperCase());
      });
      const q = (query || '').toUpperCase();
      return Array.from(divs).filter((d) => d.includes(q));
    },
    [users]
  );

  const getRegisteredOperators = useCallback(() => {
    const ops = new Set();
    Object.values(systemUsers).forEach((u) => {
      if (u.username && isEntryRole(u.role) && (u.status || 'AKTIF').toUpperCase() === 'AKTIF') {
        ops.add(u.username.toUpperCase());
      }
    });
    Object.values(laporanPenanganans).forEach((l) => {
      if (l.createdBy && isCreatorActive(l.createdBy)) {
        const matchSys = Object.values(systemUsers).find(
          (su) => (su.username || '').toUpperCase() === (l.createdBy || '').toUpperCase()
        );
        if (!matchSys || isEntryRole(matchSys.role)) {
          ops.add(l.createdBy.toUpperCase());
        }
      }
    });
    return Array.from(ops);
  }, [systemUsers, laporanPenanganans, isCreatorActive]);

  const getNamaUserByKode = useCallback(
    (kode) => {
      const k = (kode || '').trim().toUpperCase();
      if (!k) return '';
      let nama = '';
      Object.values(users).forEach((u) => {
        if ((u.kode || '').trim().toUpperCase() === k) {
          nama = (u.namaUser || '').toUpperCase();
        }
      });
      return nama && nama !== '-' ? nama : '';
    },
    [users]
  );

  const getUniqueUserCodes = useCallback(
    (query = '') => {
      let list = [];
      Object.values(users).forEach((u) => {
        if (u.kode && u.kode !== '-') {
          list.push({
            kode: (u.kode || '').toUpperCase(),
            divisi: (u.divisi || '-').toUpperCase(),
            namaUser: (u.namaUser || '-').toUpperCase(),
          });
        }
      });
      const q = (query || '').trim().toUpperCase();
      if (q) list = list.filter((i) => i.kode.includes(q));
      return list;
    },
    [users]
  );

  const getUniqueInventarisDymoList = useCallback(
    (query = '') => {
      const list = [];
      Object.values(inventaris).forEach((inv) => {
        if (inv.noDymo && inv.noDymo !== '-') {
          list.push({
            noDymo: (inv.noDymo || '').toUpperCase(),
            user: (inv.user || '-').toUpperCase(),
            divisi: (inv.lokasi || '-').toUpperCase(),
          });
        }
      });
      const q = (query || '').trim().toUpperCase();
      return q ? list.filter((i) => i.noDymo.includes(q)) : list;
    },
    [inventaris]
  );

  const getUniqueArmadaDivisions = useCallback(
    (query = '') => {
      const divs = new Set();
      Object.values(armadaData).forEach((item) => {
        if (item.divisi) divs.add(item.divisi.toUpperCase());
      });
      const q = (query || '').toUpperCase();
      return Array.from(divs).filter((d) => d.includes(q));
    },
    [armadaData]
  );

  const deleteAllData = useCallback(
    (node, label) => {
      if (currentUserRole !== 'ADMIN') {
        alert('HANYA ADMIN YANG DAPAT MENGHAPUS SELURUH DATA!');
        return;
      }
      if (!window.confirm(`PERINGATAN: ANDA AKAN MENGHAPUS SELURUH ${label}?\n\nTINDAKAN INI TIDAK DAPAT DIBATALKAN.`)) return;
      if (!window.confirm('APAKAH ANDA BENAR-BENAR YAKIN?\n\nSEMUA DATA PADA TABEL INI AKAN HILANG PERMANEN.')) return;
      const pass = window.prompt('UNTUK KONFIRMASI TERAKHIR, KETIK "HAPUS SEMUA" DI BAWAH INI:');
      if (pass !== 'HAPUS SEMUA') {
        alert('KONFIRMASI GAGAL. DATA AMAN.');
        return;
      }
      db.ref(node)
        .remove()
        .then(() => alert(`BERHASIL: SELURUH ${label} TELAH DIHAPUS.`))
        .catch((err) => alert('ERROR: ' + err.message));
    },
    [currentUserRole]
  );

  const value = {
    isLoggedIn,
    currentUser,
    currentUserRole,
    currentUserRoleLabel,
    accessReady,
    sidebarOpen,
    setSidebarOpen,
    mobileMenu,
    setMobileMenu,
    activeTab,
    setActiveTab,
    laporanSubTab,
    setLaporanSubTab,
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
    errorMsg,
    setErrorMsg,
    globalSearch,
    globalQuery,
    matchGlobal,
    onGlobalSearch,
    globalSearchPlaceholder,
    activeTableCount: activeCountOverride,
    setActiveTableCount: setActiveCountOverride,
    searchTriggerNonce,
    filterOperator,
    setFilterOperator,
    backupView,
    setBackupView,
    filterDateRange,
    filterOrbitBulanDefault,

    // Collections
    users,
    inventaris,
    penanganans,
    laporanPenanganans,
    laporanPenangananLuar,
    pembelianData,
    backupUsers,
    backupDetail,
    airData,
    armadaData,
    aparData,
    orbitData,
    upsData,
    maintanceData,
    sparepartData,
    gpsData,
    systemUsers,
    setSystemUsers,
    roleAccess,
    setRoleAccess,
    moduleData,

    // Auth & Permissions
    isCreatorActive,
    isCurrentUserActive,
    canManage,
    ensureActiveSession,
    handleLogout,
    completeLogin,
    isLoginLocked,
    failCount,
    lockRemaining,
    loginCaptchaRequired,
    recordLoginFail,
    verifyPassword,
    upgradePassword,
    mySystemUser,
    accessList,
    canAccessMenu,
    canAccessAny,
    hasLaporanAccess,

    // Shared helpers
    getUniqueDivisions,
    getRegisteredOperators,
    getNamaUserByKode,
    getUniqueUserCodes,
    getUniqueInventarisDymoList,
    getUniqueArmadaDivisions,
    deleteAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
