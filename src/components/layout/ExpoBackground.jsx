import React from 'react';

export default function ExpoBackground() {
  return (
    <div id="expoBg" aria-hidden="true">
      <svg className="w-full h-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <linearGradient id="exAir" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" /><stop offset="100%" stopColor="#7dd3fc" />
          </linearGradient>
          <linearGradient id="exSea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0d9488" /><stop offset="100%" stopColor="#5eead4" />
          </linearGradient>
          <linearGradient id="exLand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#047857" /><stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <linearGradient id="exLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
            <stop offset="50%" stopColor="#10b981" stopOpacity=".85" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g opacity="0.16" stroke="url(#exLine)" strokeWidth="2" fill="none" strokeLinecap="round">
          <path className="expo-route" d="M-40 250 C 260 130, 520 330, 800 205 S 1240 110, 1500 235" />
          <path className="expo-route" style={{ animationDelay: '-8s' }} d="M-40 520 C 300 430, 560 620, 880 500 S 1260 430, 1500 545" />
          <path className="expo-route" style={{ animationDelay: '-15s' }} d="M-40 760 C 280 690, 600 830, 900 730 S 1250 690, 1500 780" />
        </g>
        <g opacity="0.05" stroke="#0f766e" strokeWidth="1">
          <path d="M0 150h1440M0 350h1440M0 550h1440M0 750h1440" />
          <path d="M240 0v900M560 0v900M880 0v900M1200 0v900" />
        </g>
        <g className="expo-drift" opacity="0.15" transform="translate(1085 95) rotate(-18) scale(1.5)">
          <path d="M52 18 L34 30 L8 25 L3 29 L20 40 L14 52 L6 54 L8 59 L20 57 L27 64 L31 62 L30 50 L48 40 L60 44 L64 40 Z" fill="url(#exAir)" />
        </g>
        <g opacity="0.12" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path className="expo-route" style={{ animationDelay: '-4s' }} d="M760 200 C 880 178, 990 150, 1080 128" />
        </g>
        <g className="expo-float" opacity="0.15" transform="translate(95 505) scale(1.55)">
          <path d="M4 46 H92 L82 62 H14 Z" fill="url(#exSea)" />
          <rect x="18" y="30" width="16" height="16" rx="1.5" fill="url(#exSea)" />
          <rect x="37" y="34" width="14" height="12" rx="1.5" fill="url(#exSea)" opacity=".85" />
          <rect x="54" y="28" width="12" height="18" rx="1.5" fill="url(#exSea)" opacity=".7" />
          <path d="M70 46 V26 h11 l5 9 v11 Z" fill="url(#exSea)" opacity=".9" />
          <path d="M82 26 v-7" stroke="#0d9488" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <g opacity="0.13" stroke="#0d9488" strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M60 610 q16 -9 32 0 t32 0 t32 0 t32 0" />
          <path d="M92 634 q16 -9 32 0 t32 0 t32 0" opacity=".7" />
        </g>
        <g className="expo-drift" style={{ animationDelay: '-9s' }} opacity="0.15" transform="translate(1010 690) scale(1.5)">
          <rect x="2" y="12" width="52" height="34" rx="3" fill="url(#exLand)" />
          <path d="M56 22 h18 l12 14 v10 H56 Z" fill="url(#exLand)" opacity=".85" />
          <rect x="60" y="26" width="14" height="10" rx="1.5" fill="#e4f0ee" opacity=".55" />
          <circle cx="20" cy="52" r="7.5" fill="url(#exLand)" />
          <circle cx="70" cy="52" r="7.5" fill="url(#exLand)" />
          <circle cx="20" cy="52" r="3" fill="#e4f0ee" opacity=".5" />
          <circle cx="70" cy="52" r="3" fill="#e4f0ee" opacity=".5" />
        </g>
        <g opacity="0.12" stroke="#047857" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M930 762 h330" strokeDasharray="18 16" />
        </g>
        <g opacity="0.16" fill="#0f766e">
          <circle cx="300" cy="200" r="3.5" /><circle cx="640" cy="330" r="2.8" />
          <circle cx="1180" cy="430" r="3.2" /><circle cx="420" cy="720" r="2.8" />
          <circle cx="820" cy="640" r="3.4" />
        </g>
        <g opacity="0.10" stroke="#0f766e" strokeWidth="1.4" fill="none">
          <circle cx="300" cy="200" r="11" /><circle cx="1180" cy="430" r="10" /><circle cx="820" cy="640" r="12" />
        </g>
        <g opacity="0.07" transform="translate(150 175)" stroke="#0f766e" fill="none" strokeWidth="2">
          <circle cx="0" cy="0" r="52" /><circle cx="0" cy="0" r="40" strokeDasharray="4 8" />
          <path d="M0 -60 V-44 M0 60 V44 M-60 0 H-44 M60 0 H44" />
          <path d="M0 -34 L11 0 L0 34 L-11 0 Z" fill="#0f766e" fillOpacity=".35" stroke="none" />
        </g>
      </svg>
    </div>
  );
}
