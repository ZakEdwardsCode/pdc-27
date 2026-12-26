import { useId } from 'react';
import type { Equipment, NationCode } from '../types';
import { BOARD_ORDER } from '../game/rules';

// ---------------------------------------------------------------------------
// Brand mark
// ---------------------------------------------------------------------------

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 44 44">
        <circle cx="22" cy="22" r="20" fill="#0a101c" stroke="currentColor" strokeWidth="2" />
        <circle cx="22" cy="22" r="13.5" fill="none" stroke="#f1efe6" strokeWidth="3.5" strokeDasharray="5.2 3" opacity="0.8" />
        <circle cx="22" cy="22" r="5.2" fill="#e03236" />
        <circle cx="22" cy="22" r="2" fill="#f1efe6" />
        <path d="M22 22 L35 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M33 8 L40 4 L38 11 L43 14 L34 14 Z" fill="currentColor" />
      </svg>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Nation flags
// ---------------------------------------------------------------------------

export function NationBadge({ nation, showCode = true, className = '' }: { nation: NationCode; showCode?: boolean; className?: string }) {
  const flag = (() => {
    switch (nation) {
      case 'ENG':
        return (
          <>
            <rect width="30" height="20" fill="#f4f4f2" />
            <rect x="12.5" width="5" height="20" fill="#d22630" />
            <rect y="7.5" width="30" height="5" fill="#d22630" />
          </>
        );
      case 'NED':
        return (
          <>
            <rect width="30" height="6.7" fill="#ae1c28" />
            <rect y="6.7" width="30" height="6.6" fill="#f5f5f2" />
            <rect y="13.3" width="30" height="6.7" fill="#21468b" />
          </>
        );
      case 'WAL':
        return (
          <>
            <rect width="30" height="10" fill="#f5f5f2" />
            <rect y="10" width="30" height="10" fill="#00ab39" />
            <path d="M8 13 C10 8 15 7 19 10 C22 8 25 10 24 13 C26 15 23 17 20 16 C16 18 11 17 8 13 Z" fill="#d22630" />
            <path d="M11 12 L22 10" stroke="#f5f5f2" strokeWidth="1" opacity="0.6" />
          </>
        );
      case 'SCO':
        return (
          <>
            <rect width="30" height="20" fill="#005eb8" />
            <path d="M0 0 L30 20 M30 0 L0 20" stroke="#f5f5f2" strokeWidth="3.4" />
          </>
        );
      case 'NIR':
        return (
          <>
            <rect width="30" height="20" fill="#f4f4f2" />
            <rect x="12.5" width="5" height="20" fill="#d22630" />
            <rect y="7.5" width="30" height="5" fill="#d22630" />
            <polygon points="15,4 16.2,7 19.3,7 16.8,8.8 17.7,11.8 15,10 12.3,11.8 13.2,8.8 10.7,7 13.8,7" fill="#f2c230" />
          </>
        );
      case 'GER':
      default:
        return (
          <>
            <rect width="30" height="6.7" fill="#151515" />
            <rect y="6.7" width="30" height="6.6" fill="#dd2f2f" />
            <rect y="13.3" width="30" height="6.7" fill="#ffce00" />
          </>
        );
    }
  })();
  return (
    <span className={`nation-badge ${className}`}>
      <svg viewBox="0 0 30 20" aria-hidden="true">{flag}</svg>
      {showCode && <span>{nation}</span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Large stylised dartboard for the home hero
// ---------------------------------------------------------------------------

function polar(c: number, r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [c + r * Math.cos(a), c + r * Math.sin(a)];
}

function sectorPath(c: number, r1: number, r2: number, a0: number, a1: number): string {
  const [x1, y1] = polar(c, r2, a0);
  const [x2, y2] = polar(c, r2, a1);
  const [x3, y3] = polar(c, r1, a1);
  const [x4, y4] = polar(c, r1, a0);
  return `M ${x1} ${y1} A ${r2} ${r2} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${r1} ${r1} 0 0 0 ${x4} ${y4} Z`;
}

export function HeroBoard({ className = '' }: { className?: string }) {
  const C = 240;
  const R = 228;
  const sectors = Array.from({ length: 20 }, (_, i) => i);
  const dartColours = ['#d6ff3f', '#5fe3ff', '#ff5b6b'];
  return (
    <svg viewBox="0 0 480 480" className={`hero-board-svg ${className}`} role="img" aria-label="Dartboard with three darts in the treble 20">
      <defs>
        <radialGradient id="hb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0.55" stopColor="#d6ff3f" stopOpacity="0.34" />
          <stop offset="0.8" stopColor="#5fe3ff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#5fe3ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hb-rim" cx="32%" cy="24%" r="85%">
          <stop offset="0" stopColor="#3a4555" />
          <stop offset="0.45" stopColor="#10161f" />
          <stop offset="1" stopColor="#03060b" />
        </radialGradient>
        <radialGradient id="hb-face" cx="38%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
        </radialGradient>
        <pattern id="hb-sisal" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.7" fill="#000" opacity="0.14" />
          <circle cx="5" cy="4.5" r="0.6" fill="#fff" opacity="0.08" />
        </pattern>
        <filter id="hb-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#000" floodOpacity="0.65" />
        </filter>
        <filter id="hb-dartglow" x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.7" />
        </filter>
        <clipPath id="hb-clip">
          <circle cx={C} cy={C} r={R - 4} />
        </clipPath>
      </defs>

      <circle cx={C} cy={C} r="238" fill="url(#hb-glow)" />
      <g filter="url(#hb-shadow)">
        <circle cx={C} cy={C} r={R} fill="url(#hb-rim)" />
        <circle cx={C} cy={C} r={R - 5} fill="#06090f" stroke="#f0f2f5" strokeOpacity="0.22" strokeWidth="2" />
        <circle cx={C} cy={C} r={R - 14} fill="#0a0e15" stroke="#f0f2f5" strokeOpacity="0.14" strokeWidth="3" />
      </g>

      <g clipPath="url(#hb-clip)">
        {sectors.map((i) => {
          const a0 = i * 18 - 9;
          const a1 = i * 18 + 9;
          const even = i % 2 === 0;
          return (
            <g key={i}>
              <path d={sectorPath(C, 16.1, 100, a0, a1)} fill={even ? '#e8d6ad' : '#15181c'} />
              <path d={sectorPath(C, 108, 164, a0, a1)} fill={even ? '#e8d6ad' : '#15181c'} />
              <path d={sectorPath(C, 100, 108, a0, a1)} fill={even ? '#d92f35' : '#179c55'} />
              <path d={sectorPath(C, 164, 172, a0, a1)} fill={even ? '#d92f35' : '#179c55'} />
            </g>
          );
        })}
        <circle cx={C} cy={C} r={172} fill="url(#hb-sisal)" />
        <circle cx={C} cy={C} r={R - 8} fill="url(#hb-face)" />
      </g>

      {/* Spider / wires */}
      <g fill="none" stroke="#dfe3e8" strokeLinecap="round">
        {[6.4, 16.1, 100, 108, 164, 172, 184].map((r, i) => (
          <circle key={r} cx={C} cy={C} r={r} strokeWidth={i < 2 ? 1.5 : 2.2} opacity={i < 2 ? 0.85 : 0.95} />
        ))}
        {sectors.map((i) => {
          const deg = i * 18 - 9;
          const [x1, y1] = polar(C, 16.1, deg);
          const [x2, y2] = polar(C, 172, deg);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="2" opacity="0.9" />;
        })}
        {sectors.map((i) => {
          const [x, y] = polar(C, 172, i * 18 - 9);
          return <circle key={`n${i}`} cx={x} cy={y} r="2.4" fill="#eef1f5" stroke="none" />;
        })}
      </g>
      <circle cx={C} cy={C} r={16.1} fill="#179c55" stroke="#dfe3e8" strokeWidth="2" />
      <circle cx={C} cy={C} r={6.4} fill="#d92f35" stroke="#dfe3e8" strokeWidth="1.6" />

      {/* Numbers */}
      {BOARD_ORDER.map((n, i) => {
        const [x, y] = polar(C, 201, i * 18);
        return (
          <text
            key={n}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif"
            fontWeight="800"
            fontSize="29"
            fill="#f3efe3"
            style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,.55)', strokeWidth: 3 }}
          >
            {n}
          </text>
        );
      })}

      {/* Three darts in the treble 20 */}
      <g filter="url(#hb-dartglow)">
        {[
          { x: C - 10, y: C - 104, r: -21, c: dartColours[0] },
          { x: C + 8, y: C - 104, r: 12, c: dartColours[1] },
          { x: C - 1, y: C - 107, r: -3, c: dartColours[2] },
        ].map((d, i) => (
          <g key={i} transform={`translate(${d.x} ${d.y}) rotate(${d.r})`}>
            <polygon points="0,0 -2.2,6 2.2,6" fill="#f1f4f8" />
            <rect x="-3.8" y="-46" width="7.6" height="44" rx="3" fill="#c8ced8" />
            {[0, 1, 2, 3, 4].map((k) => (
              <line key={k} x1="-3.8" y1={-39 + k * 7} x2="3.8" y2={-39 + k * 7} stroke="#68717f" strokeWidth="1.6" />
            ))}
            <rect x="-2.6" y="-80" width="5.2" height="36" rx="2" fill="#2a2f38" />
            <polygon points="0,-78 -15,-116 0,-106 15,-116" fill={d.c} />
            <polygon points="0,-78 -10,-106 0,-100 10,-106" fill="#ffffff" opacity="0.3" />
            <line x1="0" y1="-80" x2="0" y2="-96" stroke="#ffffff" strokeWidth="1.4" opacity="0.65" />
          </g>
        ))}
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Dart preview for Customize / Dart Lab
// ---------------------------------------------------------------------------

export function DartPreview({ equipment, className = '' }: { equipment: Equipment; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const { barrel, shaft, flight, colPrimary, colSecondary, colShaft } = equipment;
  const ringCount = barrel === 'grip' ? 8 : barrel === 'heavy' ? 4 : barrel === 'iceman' ? 3 : 6;
  const ringStart = barrel === 'heavy' ? 172 : 158;
  const ringStep = barrel === 'heavy' ? 26 : barrel === 'grip' ? 14 : 18;
  const ringWidth = barrel === 'grip' ? 10 : 12;

  // Polygon point lists (x,y pairs) for the flight panels.
  const flightTop = flight === 'slim'
    ? '448,104 448,56 612,40 598,104'
    : flight === 'kite'
      ? '448,104 448,38 600,14 590,104'
      : '448,104 448,48 606,24 590,104';
  const flightBottom = flight === 'slim'
    ? '448,116 448,164 612,180 598,116'
    : flight === 'kite'
      ? '448,116 448,182 600,206 590,116'
      : '448,116 448,172 606,196 590,116';
  const flightTopAccent = flight === 'slim'
    ? '460,100 460,64 596,48 584,100'
    : flight === 'kite'
      ? '460,100 460,48 586,28 578,100'
      : '460,100 460,56 592,34 578,100';
  const flightBottomAccent = flight === 'slim'
    ? '460,120 460,156 596,172 584,120'
    : flight === 'kite'
      ? '460,120 460,172 586,192 578,120'
      : '460,120 460,164 592,186 578,120';

  return (
    <svg viewBox="0 0 640 220" className={`dart-preview-svg ${className}`} role="img" aria-label="Preview of your custom dart">
      <defs>
        <linearGradient id={`dp-barrel-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfcfe" />
          <stop offset="0.28" stopColor="#aeb6c2" />
          <stop offset="0.55" stopColor="#f4f6f9" />
          <stop offset="0.82" stopColor="#727b88" />
          <stop offset="1" stopColor="#d9dee6" />
        </linearGradient>
        <linearGradient id={`dp-tip-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#a9b2c0" />
          <stop offset="1" stopColor="#505965" />
        </linearGradient>
        <linearGradient id={`dp-shaft-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.4" stopColor={colShaft} />
          <stop offset="1" stopColor="#000000" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`dp-top-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colPrimary} />
          <stop offset="1" stopColor={colSecondary} />
        </linearGradient>
        <linearGradient id={`dp-bot-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colSecondary} />
          <stop offset="1" stopColor={colPrimary} />
        </linearGradient>
        <filter id={`dp-glow-${uid}`} x="-20%" y="-50%" width="140%" height="200%">
          <feDropShadow dx="0" dy="16" stdDeviation="10" floodColor="#000" floodOpacity="0.55" />
          <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor={colPrimary} floodOpacity="0.35" />
        </filter>
      </defs>

      <g opacity="0.35" stroke="#7b899f" strokeWidth="1" fill="none">
        <line x1="22" y1="110" x2="622" y2="110" strokeDasharray="3 7" />
        <circle cx="320" cy="110" r="92" />
        <circle cx="320" cy="110" r="62" />
      </g>

      <g filter={`url(#dp-glow-${uid})`}>
        {/* Tip */}
        <polygon points="18,110 120,102 120,118" fill={`url(#dp-tip-${uid})`} />
        <line x1="30" y1="109.6" x2="112" y2="104.6" stroke="#ffffff" strokeWidth="1.4" opacity="0.75" />
        {barrel === 'grip' && (
          <g stroke="#5e6774" strokeWidth="1.1" opacity="0.85">
            {[36, 48, 60, 72, 84, 96].map((x) => (
              <line key={x} x1={x} y1="104" x2={x + 2} y2="117" />
            ))}
          </g>
        )}

        {/* Barrel */}
        <path d="M 112 101 L 152 86 L 302 91 L 334 102 L 334 118 L 302 129 L 152 134 L 112 119 Z" fill={`url(#dp-barrel-${uid})`} />
        <rect x="124" y="86" width="11" height="48" rx="3" fill={colPrimary} />
        <rect x="124" y="86" width="4" height="48" rx="2" fill="#ffffff" opacity="0.35" />
        {Array.from({ length: ringCount }, (_, i) => {
          const x = ringStart + i * ringStep;
          if (x + ringWidth > 324) return null;
          return (
            <g key={i}>
              <rect x={x} y="90" width={ringWidth} height="40" rx="3" fill="#2a3039" opacity={barrel === 'heavy' ? 0.32 : 0.22} />
              <rect x={x} y="91" width={Math.max(2.5, ringWidth * 0.28)} height="38" rx="1.5" fill="#ffffff" opacity="0.32" />
              <rect x={x + ringWidth - 2.5} y="92" width="4" height="36" rx="1.5" fill="#1b2028" opacity="0.55" />
            </g>
          );
        })}
        <path d="M 152 90 L 302 95" stroke="#ffffff" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
        <text x="270" y="115" textAnchor="middle" fontFamily="'Barlow Condensed', sans-serif" fontWeight="800" fontSize="15" fill="#1a1f27" opacity="0.72" letterSpacing="1.5">AP27</text>

        {/* Shaft */}
        <path d="M 332 102 L 452 104 L 452 116 L 332 118 Z" fill={`url(#dp-shaft-${uid})`} />
        <rect x="344" y="101" width="5" height="18" fill="#0a0c10" opacity="0.65" />
        <rect x="430" y="102" width="5" height="16" fill="#0a0c10" opacity="0.65" />
        <path d="M 338 105 L 446 107" stroke="#ffffff" strokeWidth="1.8" opacity="0.5" />

        {/* Flight */}
        <g>
          <polygon points={flightTop} fill={`url(#dp-top-${uid})`} />
          <polygon points={flightBottom} fill={`url(#dp-bot-${uid})`} />
          <polygon points={flightTopAccent} fill="#0b0e14" opacity="0.5" />
          <polygon points={flightBottomAccent} fill="#0b0e14" opacity="0.42" />
          <polygon points="451,104 566,34 548,104" fill="#ffffff" opacity="0.15" />
          <polygon points="451,116 566,186 548,116" fill="#ffffff" opacity="0.1" />
          <path d={`M 454 104 L 590 34 L 579 104 Z`} fill={colSecondary} opacity="0.8" />
          <path d={`M 454 116 L 590 186 L 579 116 Z`} fill={colPrimary} opacity="0.8" />
          <path d="M 462 100 L 578 44 M 462 120 L 578 176" stroke="#ffffff" strokeWidth="2.2" opacity="0.4" />
          <polygon points="448,104 490,104 474,86" fill="#0a0d13" />
          <polygon points="448,116 490,116 474,134" fill="#0a0d13" />
          <rect x="444" y="102" width="12" height="16" rx="2" fill="#111620" />
        </g>
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Trophy
// ---------------------------------------------------------------------------

export function TrophyGraphic({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 220 260" className={`trophy-svg ${className}`} role="img" aria-label="Championship trophy">
      <defs>
        <linearGradient id={`tg-metal-${uid}`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor="#6e7787" />
          <stop offset="0.2" stopColor="#f4f7fb" />
          <stop offset="0.42" stopColor="#9ba5b5" />
          <stop offset="0.62" stopColor="#ffffff" />
          <stop offset="0.8" stopColor="#7b8596" />
          <stop offset="1" stopColor="#dce3ed" />
        </linearGradient>
        <linearGradient id={`tg-gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset="0.45" stopColor="#e8b53a" />
          <stop offset="1" stopColor="#8b5a0d" />
        </linearGradient>
        <radialGradient id={`tg-glow-${uid}`} cx="50%" cy="42%" r="55%">
          <stop offset="0" stopColor="#d6ff3f" stopOpacity="0.35" />
          <stop offset="1" stopColor="#d6ff3f" stopOpacity="0" />
        </radialGradient>
        <filter id={`tg-shadow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>
      <circle cx="110" cy="112" r="108" fill={`url(#tg-glow-${uid})`} />
      <g filter={`url(#tg-shadow-${uid})`}>
        <path d="M52 54 C22 46 16 94 58 112" fill="none" stroke={`url(#tg-metal-${uid})`} strokeWidth="10" strokeLinecap="round" />
        <path d="M168 54 C198 46 204 94 162 112" fill="none" stroke={`url(#tg-metal-${uid})`} strokeWidth="10" strokeLinecap="round" />
        <path d="M64 26 L156 26 C160 34 168 64 160 94 C152 124 132 142 110 146 C88 142 68 124 60 94 C52 64 60 34 64 26 Z" fill={`url(#tg-metal-${uid})`} />
        <path d="M64 26 L156 26 L154 38 L66 38 Z" fill={`url(#tg-gold-${uid})`} />
        <path d="M72 32 C72 72 84 112 106 136" fill="none" stroke="#fff" strokeWidth="6" opacity="0.5" strokeLinecap="round" />
        <path d="M138 38 C140 76 130 114 112 138" fill="none" stroke="#2b3340" strokeWidth="5" opacity="0.24" strokeLinecap="round" />
        <circle cx="110" cy="84" r="23" fill={`url(#tg-gold-${uid})`} stroke="#5e3c09" strokeWidth="2" />
        <circle cx="110" cy="84" r="16" fill="none" stroke="#7a5210" strokeWidth="2" strokeDasharray="3 3" />
        <circle cx="110" cy="84" r="6" fill="#7a5210" opacity="0.65" />
        <path d="M96 152 L124 152 L121 186 L99 186 Z" fill={`url(#tg-metal-${uid})`} />
        <ellipse cx="110" cy="190" rx="34" ry="8" fill={`url(#tg-gold-${uid})`} />
        <path d="M82 196 L138 196 L148 230 L72 230 Z" fill="#10151f" />
        <path d="M82 196 L138 196 L140 206 L80 206 Z" fill={`url(#tg-gold-${uid})`} />
        <rect x="58" y="230" width="104" height="18" rx="5" fill="#0b0f17" stroke="#d6ff3f" strokeOpacity="0.5" />
        <rect x="76" y="236" width="68" height="5" rx="2.5" fill="#d6ff3f" opacity="0.8" />
        <path d="M48 22 L50 34 L62 36 L50 38 L48 50 L46 38 L34 36 L46 34 Z" fill="#fff2b0" opacity="0.95" />
        <path d="M172 82 L173.5 90 L181.5 91.5 L173.5 93 L172 101 L170.5 93 L162.5 91.5 L170.5 90 Z" fill="#fff2b0" opacity="0.85" />
      </g>
    </svg>
  );
}

export function Confetti({ count = 46 }: { count?: number }) {
  const colours = ['#d6ff3f', '#5fe3ff', '#ff5b6b', '#ffc552', '#ffffff', '#a78bfa'];
  const pieces = Array.from({ length: count }, (_, i) => ({
    left: (i * 37.7) % 100,
    delay: ((i * 13) % 20) / 10,
    duration: 2.2 + ((i * 7) % 16) / 10,
    colour: colours[i % colours.length],
    rotate: (i * 47) % 360,
    width: 6 + (i % 3) * 3,
    height: 10 + (i % 4) * 4,
  }));
  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            background: p.colour,
            width: p.width,
            height: p.height,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotate}deg)`,
            borderRadius: i % 4 === 0 ? '50%' : '1px',
          }}
        />
      ))}
    </div>
  );
}
