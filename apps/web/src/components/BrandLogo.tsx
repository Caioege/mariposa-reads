import React from 'react';

interface BrandMarkProps {
  size?: number;
  variant?: 'dark' | 'light';
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 34, variant = 'dark' }) => {
  const bodyColor = variant === 'dark' ? '#F4EDE2' : '#1F1A16';
  const wingTop = variant === 'dark' ? '#F2BE6C' : '#D48A20';
  const wingBottom = variant === 'dark' ? '#D1654A' : '#B24930';
  const lowerTop = variant === 'dark' ? '#9C7DB8' : '#6E4F8E';
  const lowerBottom = variant === 'dark' ? '#6B4E87' : '#4E3668';
  const dropColor = variant === 'dark' ? '#F2BE6C' : '#B86F19';
  const idSuffix = variant === 'dark' ? 'd' : 'l';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`halo-${idSuffix}`} cx="50%" cy="22%" r="36%">
          <stop offset="0%" stopColor={dropColor} stopOpacity={variant === 'dark' ? 0.5 : 0.32} />
          <stop offset="100%" stopColor={dropColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`wing-${idSuffix}`} x1="16" y1="30" x2="104" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={wingTop} />
          <stop offset="100%" stopColor={wingBottom} />
        </linearGradient>
        <linearGradient id={`lower-${idSuffix}`} x1="60" y1="68" x2="60" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={lowerTop} />
          <stop offset="100%" stopColor={lowerBottom} />
        </linearGradient>
      </defs>
      <circle cx="60" cy="24" r="34" fill={`url(#halo-${idSuffix})`} />
      <path d="M58 67C47 69 32 76 34 89C35 97 46 99 54 90C57 86 58 76 58 67Z" fill={`url(#lower-${idSuffix})`} opacity="0.94" />
      <path d="M62 67C73 69 88 76 86 89C85 97 74 99 66 90C63 86 62 76 62 67Z" fill={`url(#lower-${idSuffix})`} opacity="0.94" />
      <path d="M57 52C48 39 30 33 17 38C13 40 13 46 16 55C20 67 28 74 42 71C49 69.5 54 64 57 58V52Z" fill={`url(#wing-${idSuffix})`} />
      <path d="M63 52C72 39 90 33 103 38C107 40 107 46 104 55C100 67 92 74 78 71C71 69.5 66 64 63 58V52Z" fill={`url(#wing-${idSuffix})`} />
      <path d="M53 51C45 43 32 40 22 43" stroke="#FFF6E5" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M67 51C75 43 88 40 98 43" stroke="#FFF6E5" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="33" cy="52" r="2.4" fill="#FFF7E8" fillOpacity="0.78" />
      <circle cx="87" cy="52" r="2.4" fill="#FFF7E8" fillOpacity="0.78" />
      <rect x="57.2" y="45" width="5.6" height="44" rx="2.8" fill={bodyColor} />
      <circle cx="60" cy="43" r="3.6" fill={bodyColor} />
      <path d="M58 41C55 33 50 28 46 26" stroke={bodyColor} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M62 41C65 33 70 28 74 26" stroke={bodyColor} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M60 15C60 15 65.5 21.6 65.5 25.5C65.5 28.5376 63.0376 31 60 31C56.9624 31 54.5 28.5376 54.5 25.5C54.5 21.6 60 15 60 15Z" fill={dropColor} />
      <circle cx="60" cy="25.5" r="2.2" fill="#FFFDF8" />
    </svg>
  );
};

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark', compact = false }) => {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: compact ? 8 : 10 }}>
      <BrandMark size={compact ? 30 : 38} variant={variant} />
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span
          className="serif"
          style={{
            fontSize: compact ? 20 : 24,
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: variant === 'dark' ? '#F4EDE2' : '#1F1A16',
          }}
        >
          mariposa
        </span>
        {!compact && (
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: variant === 'dark' ? '#B7ACA0' : '#5E544B',
              marginTop: 3,
            }}
          >
            Só mais um capítulo
          </span>
        )}
      </div>
    </div>
  );
};
