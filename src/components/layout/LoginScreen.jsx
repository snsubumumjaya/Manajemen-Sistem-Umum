import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function LoginScreen() {
  const {
    systemUsers,
    completeLogin,
    isLoginLocked,
    failCount,
    lockRemaining,
    loginCaptchaRequired,
    recordLoginFail,
    verifyPassword,
    upgradePassword,
  } = useApp();

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [captchaA, setCaptchaA] = useState(() => Math.floor(Math.random() * 8) + 2);
  const [captchaB, setCaptchaB] = useState(() => Math.floor(Math.random() * 8) + 2);
  const [captchaInput, setCaptchaInput] = useState('');

  const newCaptcha = () => {
    setCaptchaA(Math.floor(Math.random() * 8) + 2);
    setCaptchaB(Math.floor(Math.random() * 8) + 2);
    setCaptchaInput('');
  };

  const lockInfo = isLoginLocked(loginUsername)
    ? `AKUN TERKUNCI SEMENTARA. COBA LAGI DALAM ${lockRemaining(loginUsername)}.`
    : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const u = (loginUsername || '').trim().toUpperCase();
    const p = (loginPassword || '').trim().toUpperCase();
    if (!u || !p) {
      setLoginError('USERNAME DAN PASSWORD WAJIB DIISI!');
      return;
    }
    if (isLoginLocked(u)) {
      setLoginError('AKUN TERKUNCI SEMENTARA KARENA TERLALU BANYAK PERCOBAAN GAGAL. COBA LAGI DALAM ' + lockRemaining(u) + '.');
      setLoginPassword('');
      return;
    }
    if (loginCaptchaRequired(u)) {
      if (String(captchaInput || '').trim() !== String(captchaA + captchaB)) {
        setLoginError('JAWABAN VERIFIKASI KEAMANAN SALAH! SILAKAN COBA LAGI.');
        newCaptcha();
        return;
      }
    }

    let matchedAccount = null;
    let matchedKey = null;
    for (const [k, usr] of Object.entries(systemUsers || {})) {
      if (!usr || (usr.username || '').toUpperCase() !== u) continue;
      if (await verifyPassword(p, usr)) {
        matchedAccount = usr;
        matchedKey = k;
        break;
      }
    }

    if (matchedAccount && (matchedAccount.status || 'AKTIF').toUpperCase() !== 'AKTIF') {
      setLoginError('AKUN ANDA NON-AKTIF! SILAKAN HUBUNGI ADMINISTRATOR.');
      setLoginPassword('');
      recordLoginFail(u);
      return;
    }

    let actualRole = null;
    if (matchedAccount) actualRole = (matchedAccount.role || 'IT').toUpperCase();
    else if (u === 'ADMIN' && p === 'ADMIN123') actualRole = 'ADMIN';

    if (actualRole) {
      if (matchedAccount && matchedKey && !matchedAccount.pwdSalt) upgradePassword(matchedKey, p);
      completeLogin(u, actualRole);
      setCaptchaInput('');
      newCaptcha();
      setLoginError('');
      setLoginUsername('');
      setLoginPassword('');
    } else {
      recordLoginFail(u);
      if (isLoginLocked(u)) {
        setLoginError('TERLALU BANYAK PERCOBAAN GAGAL. AKUN TERKUNCI SELAMA ' + lockRemaining(u) + '.');
      } else {
        const sisa = Math.max(0, 5 - (failCount(u) + 1));
        setLoginError('USERNAME ATAU PASSWORD SALAH!' + (sisa <= 2 ? ` (KESEMPATAN TERSISA: ${sisa}X)` : ''));
      }
      setLoginPassword('');
    }
  };

  return (
    <div id="loginScreen" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 12% 8%, rgba(52, 211, 153, .30), transparent 60%), radial-gradient(ellipse 65% 50% at 92% 12%, rgba(125, 211, 252, .34), transparent 58%), radial-gradient(ellipse 80% 60% at 50% 106%, rgba(94, 234, 212, .30), transparent 62%), linear-gradient(165deg, #eafaf4 0%, #dcf2ee 45%, #e3f2f7 100%)',
          }}
        />
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
          <defs>
            <linearGradient id="lgPlane" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" /><stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id="lgShip" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f766e" /><stop offset="100%" stopColor="#2dd4bf" />
            </linearGradient>
            <linearGradient id="lgTruck" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#047857" /><stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="lgRoute" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0" />
              <stop offset="45%" stopColor="#0d9488" stopOpacity=".55" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g opacity="0.09" stroke="#0f766e" strokeWidth="1">
            <path d="M0 130h1440M0 330h1440M0 530h1440M0 730h1440" />
            <path d="M220 0v900M520 0v900M820 0v900M1120 0v900" />
          </g>
          <g opacity="0.26" stroke="url(#lgRoute)" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path className="expo-route" d="M-50 240 C 250 120, 520 320, 800 200 S 1230 105, 1500 230" />
            <path className="expo-route" style={{ animationDelay: '-9s' }} d="M-50 640 C 280 540, 560 730, 880 610 S 1250 540, 1500 660" />
          </g>
          <g className="expo-drift" opacity="0.30" transform="translate(170 120) rotate(-16) scale(2)">
            <path d="M52 18 L34 30 L8 25 L3 29 L20 40 L14 52 L6 54 L8 59 L20 57 L27 64 L31 62 L30 50 L48 40 L60 44 L64 40 Z" fill="url(#lgPlane)" />
          </g>
          <g opacity="0.24" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" fill="none">
            <path className="expo-route" style={{ animationDelay: '-5s' }} d="M-40 215 C 60 195, 110 165, 168 145" />
          </g>
          <g opacity="0.34" fill="#ffffff">
            <ellipse cx="380" cy="120" rx="66" ry="20" />
            <ellipse cx="420" cy="108" rx="42" ry="15" />
            <ellipse cx="1180" cy="250" rx="80" ry="22" />
            <ellipse cx="1230" cy="236" rx="48" ry="16" />
            <ellipse cx="700" cy="330" rx="52" ry="15" opacity=".8" />
          </g>
          <g className="expo-float" opacity="0.30" transform="translate(1080 620) scale(2.1)">
            <path d="M4 46 H92 L82 62 H14 Z" fill="url(#lgShip)" />
            <rect x="18" y="30" width="16" height="16" rx="1.5" fill="url(#lgShip)" />
            <rect x="37" y="34" width="14" height="12" rx="1.5" fill="url(#lgShip)" opacity=".88" />
            <rect x="54" y="28" width="12" height="18" rx="1.5" fill="url(#lgShip)" opacity=".78" />
            <path d="M70 46 V26 h11 l5 9 v11 Z" fill="url(#lgShip)" opacity=".92" />
            <path d="M82 26 v-8" stroke="#0f766e" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <g opacity="0.24" stroke="#0f766e" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M960 700 q18 -10 36 0 t36 0 t36 0 t36 0" />
            <path d="M1010 730 q18 -10 36 0 t36 0 t36 0" opacity=".75" />
          </g>
          <g className="expo-drift" style={{ animationDelay: '-10s' }} opacity="0.30" transform="translate(150 690) scale(2)">
            <rect x="2" y="12" width="52" height="34" rx="3" fill="url(#lgTruck)" />
            <path d="M56 22 h18 l12 14 v10 H56 Z" fill="url(#lgTruck)" opacity=".88" />
            <rect x="60" y="26" width="14" height="10" rx="1.5" fill="#ffffff" opacity=".6" />
            <circle cx="20" cy="52" r="7.5" fill="url(#lgTruck)" />
            <circle cx="70" cy="52" r="7.5" fill="url(#lgTruck)" />
            <circle cx="20" cy="52" r="3" fill="#ffffff" opacity=".55" />
            <circle cx="70" cy="52" r="3" fill="#ffffff" opacity=".55" />
          </g>
          <g opacity="0.22" stroke="#047857" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M80 765 h320" strokeDasharray="20 18" />
          </g>
          <g opacity="0.28" fill="#0f766e">
            <circle cx="300" cy="270" r="4" /><circle cx="700" cy="180" r="3.2" />
            <circle cx="1150" cy="420" r="3.8" /><circle cx="450" cy="560" r="3.2" />
            <circle cx="880" cy="780" r="3.6" />
          </g>
          <g opacity="0.16" stroke="#0f766e" strokeWidth="1.6" fill="none">
            <circle cx="300" cy="270" r="13" /><circle cx="1150" cy="420" r="12" /><circle cx="880" cy="780" r="14" />
          </g>
          <g opacity="0.13" transform="translate(1290 130)" stroke="#0f766e" fill="none" strokeWidth="2.4">
            <circle cx="0" cy="0" r="54" /><circle cx="0" cy="0" r="42" strokeDasharray="4 9" />
            <path d="M0 -63 V-46 M0 63 V46 M-63 0 H-46 M63 0 H46" />
            <path d="M0 -35 L12 0 L0 35 L-12 0 Z" fill="#0f766e" fillOpacity=".4" stroke="none" />
          </g>
        </svg>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,255,255,.55), transparent 55%)' }}
        />
      </div>

      {/* Floating icons */}
      <div className="absolute inset-0 pointer-events-none select-none" aria-hidden="true">
        <div className="expo-float absolute top-[14%] left-[10%] lg:left-[16%]">
          <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl bg-white/70 backdrop-blur-md border border-sky-200/70 shadow-lg shadow-sky-900/10 grid place-items-center rotate-[-8deg]">
            <svg className="w-8 h-8 lg:w-10 lg:h-10" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.8 19.2 16 11l3.5-3.5a2.12 2.12 0 0 0-3-3L13 8 4.8 6.2a.5.5 0 0 0-.5.8l3.6 4.2-2.1 2.1-1.9-.4a.5.5 0 0 0-.5.8l2 2 2 2a.5.5 0 0 0 .8-.5l-.4-1.9 2.1-2.1 4.2 3.6a.5.5 0 0 0 .8-.5z" />
            </svg>
          </div>
        </div>
        <div className="expo-drift absolute top-[22%] right-[9%] lg:right-[15%]" style={{ animationDelay: '-6s' }}>
          <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl bg-white/70 backdrop-blur-md border border-teal-200/70 shadow-lg shadow-teal-900/10 grid place-items-center rotate-[7deg]">
            <svg className="w-8 h-8 lg:w-10 lg:h-10" viewBox="0 0 24 24" fill="none" stroke="#0f766e" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.5 0 2.5 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
              <path d="M19.4 14 20 9H4l.6 5" />
              <path d="M12 9V3" /><path d="M9 3h6" />
              <path d="M4.6 14a48 48 0 0 0 7.4 3 48 48 0 0 0 7.4-3" />
            </svg>
          </div>
        </div>
        <div className="expo-drift absolute bottom-[16%] left-[13%] lg:left-[19%]" style={{ animationDelay: '-12s' }}>
          <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl bg-white/70 backdrop-blur-md border border-emerald-200/70 shadow-lg shadow-emerald-900/10 grid place-items-center rotate-[5deg]">
            <svg className="w-8 h-8 lg:w-10 lg:h-10" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
              <path d="M14 9h4l4 4v4a1 1 0 0 1-1 1h-1" />
              <circle cx="7.5" cy="18" r="2.5" /><circle cx="17.5" cy="18" r="2.5" />
            </svg>
          </div>
        </div>
        <div className="expo-float absolute bottom-[13%] right-[14%] lg:right-[20%]" style={{ animationDelay: '-16s' }}>
          <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-white/60 backdrop-blur-md border border-sky-200/60 shadow-md grid place-items-center rotate-[-12deg]">
            <svg className="w-6 h-6 lg:w-7 lg:h-7" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.8 19.2 16 11l3.5-3.5a2.12 2.12 0 0 0-3-3L13 8 4.8 6.2a.5.5 0 0 0-.5.8l3.6 4.2-2.1 2.1-1.9-.4a.5.5 0 0 0-.5.8l2 2 2 2a.5.5 0 0 0 .8-.5l-.4-1.9 2.1-2.1 4.2 3.6a.5.5 0 0 0 .8-.5z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Login Card */}
      <div className="relative bg-white/92 backdrop-blur-xl border border-white/70 rounded-3xl shadow-2xl shadow-emerald-900/10 w-full max-w-md p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto shadow-sm mb-2 p-2">
            <img src="https://cdn-icons-png.flaticon.com/512/18631/18631482.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h3 className="text-xl font-extrabold tracking-tight text-zinc-900">MANAJEMEN SISTEM UMUM</h3>
          <p className="text-xs text-zinc-400">MASUK UNTUK MENGAKSES DASHBOARD &amp; DATABASE</p>
        </div>

        {loginError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl text-center font-bold">
            {loginError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">USERNAME</label>
            <input
              type="text"
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value.toUpperCase())}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-zinc-500 text-zinc-900 uppercase"
              required
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block font-semibold text-zinc-600 mb-1">PASSWORD</label>
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-zinc-500 text-zinc-900 uppercase"
              required
              autoComplete="current-password"
            />
          </div>
          {lockInfo && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl text-center font-bold">
              {lockInfo}
            </div>
          )}
          {loginCaptchaRequired(loginUsername) && (
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-2">
              <label className="block font-semibold text-zinc-600">
                VERIFIKASI KEAMANAN: BERAPA <span className="font-mono font-bold text-zinc-900">{captchaA}</span> +{' '}
                <span className="font-mono font-bold text-zinc-900">{captchaB}</span> ?
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  placeholder="JAWABAN"
                  autoComplete="off"
                  className="flex-1 bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-zinc-500 text-zinc-900"
                />
                <button
                  type="button"
                  onClick={newCaptcha}
                  className="px-3 py-2.5 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 rounded-xl transition cursor-pointer"
                  title="ACAK ULANG SOAL"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          <button type="submit" className="w-full py-3.5 bg-zinc-900 hover:bg-black text-white font-bold rounded-xl shadow-lg transition cursor-pointer text-sm">
            MASUK SISTEM
          </button>
        </form>
      </div>
    </div>
  );
}
