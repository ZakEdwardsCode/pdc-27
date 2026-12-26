import { useId } from 'react';
import type { Appearance, Player } from '../types';

interface AvatarProps {
  appearance: Appearance;
  accent?: string;
  className?: string;
  alt?: string;
}

/**
 * Original stylised vector portrait. Looks are loosely inspired by each player's
 * colours and features, but these are illustrations, not photographs or likenesses.
 */
export function Avatar({ appearance, accent = '#d6ff3f', className = '', alt = 'Player portrait' }: AvatarProps) {
  const uid = useId().replace(/:/g, '');
  const { skin, hair, hairStyle, beard, glasses, shirt, shirtTrim } = appearance;

  const hairCap = (() => {
    switch (hairStyle) {
      case 'bald':
        return (
          <>
            <path d="M73 108 C72 102 74 100 78 100 L80 122 C75 120 73 114 73 108 Z" fill={hair} opacity="0.85" />
            <path d="M167 108 C168 102 166 100 162 100 L160 122 C165 120 167 114 167 108 Z" fill={hair} opacity="0.85" />
          </>
        );
      case 'buzz':
        return (
          <>
            <path d="M73 106 C72 68 92 48 120 48 C148 48 168 68 167 106 C158 78 142 66 120 66 C98 66 82 78 73 106 Z" fill={hair} opacity="0.8" />
            <path d="M76 102 C82 76 96 62 120 60 C144 62 158 76 164 102" fill="none" stroke={hair} strokeWidth="8" strokeLinecap="round" opacity="0.32" />
          </>
        );
      case 'curly':
        return (
          <>
            <path d="M72 110 C68 68 90 44 120 44 C150 44 172 68 168 110 C158 80 144 68 120 68 C96 68 82 80 72 110 Z" fill={hair} />
            {[78, 91, 105, 120, 135, 149, 162].map((cx, i) => (
              <circle key={cx} cx={cx} cy={i === 0 || i === 6 ? 96 : i === 1 || i === 5 ? 76 : 63 - (i === 3 ? 8 : 0)} r={i === 0 || i === 6 ? 12 : 15} fill={hair} />
            ))}
            <circle cx="108" cy="54" r="12" fill={hair} />
            <circle cx="132" cy="55" r="13" fill={hair} />
          </>
        );
      case 'long':
        return (
          <>
            <path d="M68 104 C62 58 88 38 120 38 C152 38 178 58 172 104 L184 194 C168 200 156 184 158 138 L82 138 C84 184 72 200 56 194 Z" fill={hair} />
            <path d="M74 100 C78 68 96 52 120 52 C144 52 162 68 166 100 C156 80 140 70 120 70 C100 70 84 80 74 100 Z" fill={hair} />
            <path d="M150 74 C160 96 162 134 168 176" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.12" />
          </>
        );
      case 'quiff':
      default:
        return (
          <>
            <path d="M71 108 C66 70 84 44 112 40 C122 26 144 28 150 42 C164 52 174 74 168 108 C158 82 146 68 120 66 C98 66 82 82 71 108 Z" fill={hair} />
            <path d="M112 40 C120 34 132 36 140 46 C128 44 118 48 110 56 Z" fill="#ffffff" opacity="0.12" />
            <path d="M84 84 C92 66 106 58 122 58" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.12" />
          </>
        );
    }
  })();

  const beardShape = (() => {
    if (beard === 'none') return null;
    if (beard === 'goatee') {
      return (
        <>
          <path d="M101 157 C110 150 130 150 139 157 C134 164 126 167 120 167 C114 167 106 164 101 157 Z" fill={hair} opacity="0.9" />
          <path d="M111 163 C114 177 126 177 129 163 L126 185 C123 190 117 190 114 185 Z" fill={hair} opacity="0.92" />
        </>
      );
    }
    if (beard === 'full') {
      return (
        <>
          <path d="M78 120 C80 154 96 180 120 184 C144 180 160 154 162 120 C154 142 140 153 120 153 C100 153 86 142 78 120 Z" fill={hair} opacity="0.93" />
          <path d="M101 156 C110 149 130 149 139 156 C133 163 126 165 120 165 C114 165 107 163 101 156 Z" fill={hair} />
          <path d="M96 150 C104 158 112 162 120 162 C128 162 136 158 144 150" fill="none" stroke="#000" strokeWidth="1.5" opacity="0.16" />
        </>
      );
    }
    // stubble
    return (
      <>
        <path d="M81 128 C86 160 102 175 120 176 C138 175 154 160 159 128 C151 148 137 156 120 156 C103 156 89 148 81 128 Z" fill={hair} opacity="0.3" />
        <path d="M102 157 C110 152 130 152 138 157" fill="none" stroke={hair} strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
      </>
    );
  })();

  return (
    <svg
      viewBox="0 0 240 270"
      className={`avatar-svg ${className}`}
      role="img"
      aria-label={alt}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shirt} />
          <stop offset="0.55" stopColor="#101a2c" />
          <stop offset="1" stopColor="#060a12" />
        </linearGradient>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="30%" r="65%">
          <stop offset="0" stopColor={accent} stopOpacity="0.34" />
          <stop offset="0.6" stopColor={accent} stopOpacity="0.05" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`jersey-${uid}`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={shirt} />
          <stop offset="0.65" stopColor={shirt} />
          <stop offset="1" stopColor="#04070d" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id={`shade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <rect width="240" height="270" rx="0" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${uid})`}>
        <rect width="240" height="270" fill={`url(#bg-${uid})`} />
        <rect width="240" height="270" fill={`url(#glow-${uid})`} />
        <circle cx="120" cy="100" r="92" fill="none" stroke="#ffffff" strokeWidth="18" opacity="0.045" />
        <circle cx="120" cy="100" r="116" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.09" />
        <path d="M-30 250 L250 10 L250 58 L10 292 Z" fill={accent} opacity="0.11" />
        <path d="M-20 300 L270 58 L270 80 L0 310 Z" fill={accent} opacity="0.06" />
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={18 + i * 50} y1="0" x2={-22 + i * 50} y2="60" stroke="#fff" strokeWidth="1" opacity="0.08" />
        ))}

        {/* Shoulders and jersey */}
        <path d="M8 276 C14 224 52 198 96 188 L144 188 C188 198 226 224 232 276 Z" fill={`url(#jersey-${uid})`} />
        <path d="M14 276 C20 238 42 213 80 198 L96 194 L70 276 Z" fill={shirtTrim} opacity="0.95" />
        <path d="M226 276 C220 238 198 213 160 198 L144 194 L170 276 Z" fill={shirtTrim} opacity="0.95" />
        <path d="M82 199 L100 194 L78 276 L58 276 Z" fill="#000" opacity="0.2" />
        <path d="M158 199 L140 194 L162 276 L182 276 Z" fill="#000" opacity="0.2" />
        <path d="M96 188 L120 212 L144 188 L138 180 L102 180 Z" fill="#080b12" opacity="0.92" />
        <path d="M102 183 L120 206 L138 183" fill="none" stroke={shirtTrim} strokeWidth="4" strokeLinecap="round" />
        <path d="M120 212 L120 276" stroke="#000" strokeWidth="2" opacity="0.25" />
        <rect x="146" y="228" width="36" height="22" rx="3" fill="#ffffff" opacity="0.1" />
        <rect x="150" y="233" width="20" height="3" rx="1.5" fill={shirtTrim} opacity="0.85" />
        <rect x="150" y="240" width="28" height="3" rx="1.5" fill="#ffffff" opacity="0.45" />

        {/* Neck */}
        <path d="M103 150 L137 150 L141 188 C131 197 109 197 99 188 Z" fill={skin} />
        <path d="M103 154 C111 172 129 172 137 154 L137 150 L103 150 Z" fill="#000" opacity="0.2" />

        {/* Ears */}
        <ellipse cx="71" cy="116" rx="9" ry="15" fill={skin} />
        <ellipse cx="169" cy="116" rx="9" ry="15" fill={skin} />
        <path d="M68 112 C72 115 72 122 69 125" fill="none" stroke="#000" strokeWidth="2" opacity="0.18" />
        <path d="M172 112 C168 115 168 122 171 125" fill="none" stroke="#000" strokeWidth="2" opacity="0.18" />

        {/* Head */}
        <path d="M120 48 C90 48 72 72 72 106 C72 144 92 175 120 175 C148 175 168 144 168 106 C168 72 150 48 120 48 Z" fill={skin} />
        <path d="M120 48 C149 48 168 72 168 106 C168 143 149 174 122 175 C142 162 152 138 152 110 C152 82 138 60 120 48 Z" fill="#000" opacity="0.08" />
        <ellipse cx="106" cy="84" rx="20" ry="10" fill="#ffffff" opacity="0.11" />
        {hairStyle === 'long' && <path d="M72 100 C76 70 94 52 120 50 C146 52 164 70 168 100 C154 76 140 66 120 66 C100 66 86 76 72 100 Z" fill={hair} />}
        {hairCap}

        {/* Eyebrows */}
        <path d="M91 104 C98 99 108 99 114 103" fill="none" stroke={hair} strokeWidth="4.6" strokeLinecap="round" />
        <path d="M126 103 C132 99 142 99 149 104" fill="none" stroke={hair} strokeWidth="4.6" strokeLinecap="round" />

        {/* Eyes */}
        <ellipse cx="103" cy="116" rx="8.5" ry="5.2" fill="#fbfaf7" />
        <ellipse cx="137" cy="116" rx="8.5" ry="5.2" fill="#fbfaf7" />
        <circle cx="104" cy="116" r="3.7" fill="#3e2a1e" />
        <circle cx="136" cy="116" r="3.7" fill="#3e2a1e" />
        <circle cx="104" cy="116" r="1.9" fill="#0b0908" />
        <circle cx="136" cy="116" r="1.9" fill="#0b0908" />
        <circle cx="105.3" cy="114.7" r="1" fill="#fff" />
        <circle cx="137.3" cy="114.7" r="1" fill="#fff" />
        <path d="M94 112 C99 109 107 109 112 112" fill="none" stroke="#000" strokeWidth="1.3" opacity="0.2" />
        <path d="M128 112 C133 109 141 109 146 112" fill="none" stroke="#000" strokeWidth="1.3" opacity="0.2" />

        {glasses && (
          <g fill="none" stroke="#1b1d22" strokeWidth="3">
            <rect x="88" y="105" width="29" height="22" rx="7" fill="#ffffff" fillOpacity="0.12" />
            <rect x="123" y="105" width="29" height="22" rx="7" fill="#ffffff" fillOpacity="0.12" />
            <path d="M117 114 C119 112 121 112 123 114" />
            <path d="M88 112 L74 109 M152 112 L166 109" />
          </g>
        )}

        {/* Nose */}
        <path d="M120 116 C118 126 115 134 115 138 C118 142 123 142 126 139 C124 134 122 126 120 116 Z" fill="#000" opacity="0.1" />
        <path d="M114 139 C117 142 124 142 127 139" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" opacity="0.24" />

        {beardShape}

        {/* Mouth */}
        {beard !== 'full' && (
          <path d="M108 154 C114 159 127 159 133 153" fill="none" stroke="#6b2e2a" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
        )}
        {beard === 'full' && (
          <path d="M110 157 C115 161 126 161 131 156" fill="none" stroke="#f1d8c4" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
        )}

        <rect y="208" width="240" height="62" fill={`url(#shade-${uid})`} />
      </g>
    </svg>
  );
}

export function playerAvatarProps(player: Player): { appearance: Appearance; accent: string } {
  return { appearance: player.appearance, accent: player.accent };
}
