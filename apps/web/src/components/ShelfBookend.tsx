import React from 'react';

export interface BookendOption {
  id: string;
  label: string;
  saga: string;
  baseColor: string;
  accentColor: string;
}

export const BOOKEND_OPTIONS: BookendOption[] = [
  { id: 'none', label: 'Nenhum', saga: 'Estante limpa', baseColor: '#4A3F52', accentColor: '#B5AEC2' },
  { id: 'lotr', label: 'Terra-Média', saga: 'Senhor dos Anéis', baseColor: '#1E2A23', accentColor: '#DFC072' },
  { id: 'dune', label: 'Arrakis', saga: 'Duna', baseColor: '#4A301D', accentColor: '#E8B872' },
  { id: 'mariposa', label: 'Abajur', saga: 'Mariposa', baseColor: '#291E35', accentColor: '#F5B84B' },
  { id: 'wizard', label: 'Mundo Bruxo', saga: 'Harry Potter', baseColor: '#2F1926', accentColor: '#ECC154' },
  { id: 'mistborn', label: 'Scadrial', saga: 'Mistborn', baseColor: '#1B2533', accentColor: '#9AC0E2' },
  { id: 'fourth_wing', label: 'Basgiath', saga: 'Quarta Asa', baseColor: '#17141C', accentColor: '#E5B24C' },
  { id: 'westeros', label: 'Westeros', saga: 'Gelo e Fogo', baseColor: '#25222B', accentColor: '#D8755C' },
  { id: 'acotar', label: 'Prythian', saga: 'ACOTAR', baseColor: '#181D36', accentColor: '#CFE0FF' },
  { id: 'percy', label: 'Olimpo', saga: 'Percy Jackson', baseColor: '#173140', accentColor: '#7BD3F6' },
  { id: 'cat', label: 'Gatinho', saga: 'Aconchego', baseColor: '#2E231F', accentColor: '#F2A93B' },
];

export const WOOD_OPTIONS: { id: 'walnut' | 'oak' | 'espresso'; label: string; swatch: string }[] = [
  { id: 'walnut', label: 'Nogueira', swatch: 'linear-gradient(135deg, #544033, #2B2019)' },
  { id: 'oak', label: 'Carvalho', swatch: 'linear-gradient(135deg, #D2B48C, #9B7752)' },
  { id: 'espresso', label: 'Espresso', swatch: 'linear-gradient(135deg, #322C38, #16131B)' },
];

export function getBookendOption(id?: string): BookendOption {
  return BOOKEND_OPTIONS.find((b) => b.id === (id || 'none')) ?? BOOKEND_OPTIONS[0];
}

/**
 * Geometria unificada de aparador REAL em "L" (viewBox 0 0 58 134):
 * - Base horizontal metálica (y=127..134) apoiada 100% na tábua, com a aba interna
 *   (x=42..58) entrando por baixo do primeiro/último livro.
 * - Parede vertical do L (x=42..48, y=14..134) encostada diretamente na lombada.
 * - Escultura vazada / alto-relevo soldada na parede vertical E na base horizontal.
 * O lado direito é espelhado com scaleX(-1), garantindo contato exato nos dois extremos.
 */
function LBracketFrame({
  uid,
  metalDark,
  metalMid,
  accent,
  plateHeight = 14,
}: {
  uid: string;
  metalDark: string;
  metalMid: string;
  accent: string;
  plateHeight?: number;
}) {
  return (
    <>
      <defs>
        <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={metalMid} />
          <stop offset="55%" stopColor={metalDark} />
          <stop offset="100%" stopColor="#09070C" />
        </linearGradient>
        <linearGradient id={`foot-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={metalMid} />
          <stop offset="100%" stopColor={metalDark} />
        </linearGradient>
      </defs>

      {/* Sombra de apoio imediata sob o L */}
      <ellipse cx="28" cy="133.5" rx="26" ry="1.4" fill="rgba(0,0,0,0.45)" />

      {/* Aba interna do L (desliza sob a base do livro) */}
      <path d="M44 128H57.5V133H44Z" fill={`url(#foot-${uid})`} />
      <rect x="44" y="128" width="13.5" height="1" fill={accent} opacity="0.45" />

      {/* Cantoneira / reforço estrutural interno no ângulo reto do L */}
      <path d="M36 128L43 116V128Z" fill={metalDark} />
      <path d="M38.5 128L42.5 120.5V128Z" fill={accent} opacity="0.32" />

      {/* Base horizontal externa do aparador */}
      <rect x="2" y="127" width="46" height="6.5" rx="1.4" fill={`url(#foot-${uid})`} />
      <rect x="3" y="127.6" width="44" height="1.1" rx="0.5" fill={accent} opacity="0.62" />

      {/* Rebates / pinos de latão na base */}
      <circle cx="8" cy="130.6" r="1.05" fill={accent} opacity="0.72" />
      <circle cx="38" cy="130.6" r="1.05" fill={accent} opacity="0.72" />

      {/* Parede vertical em L (encosta na lombada do livro) */}
      <rect
        x="42"
        y={plateHeight}
        width="6"
        height={133.5 - plateHeight}
        rx="1.2"
        fill={`url(#wall-${uid})`}
      />
      <rect
        x="42.4"
        y={plateHeight + 1}
        width="1.1"
        height={126 - plateHeight}
        fill={accent}
        opacity="0.55"
      />
      {/* Chanfro superior */}
      <rect x="41.5" y={plateHeight} width="7" height="2" rx="1" fill={accent} opacity="0.7" />
    </>
  );
}

function renderBookendArt(theme: string, uidSuffix = 's'): React.ReactNode {
  const uid = `${theme}-${uidSuffix}`;
  switch (theme) {
    case 'lotr':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#141F19" metalMid="#293E33" accent="#DFC072" plateHeight={14} />
          {/* Arco élfico fundido preso à parede vertical e à base */}
          <path
            d="M6 127V62C6 34 22 22 42 22V127Z"
            fill="#1B2A22"
            stroke="#DFC072"
            strokeWidth="1.6"
          />
          <path
            d="M11 127V64C11 40 24 29 42 29"
            fill="none"
            stroke="#DFC072"
            strokeWidth="0.9"
            opacity="0.45"
          />
          {/* Um Anel engastado no arco */}
          <circle cx="25" cy="48" r="8" fill="none" stroke="#E9CA76" strokeWidth="2.4" />
          <circle cx="25" cy="48" r="5.8" fill="none" stroke="#9C7B35" strokeWidth="0.7" />
          {/* Árvore Branca de Gondor emergindo da base */}
          <path d="M25 127V72" stroke="#EDE6D8" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M25 94C19 90 15 84 14 76M25 94C31 90 35 84 36 76M25 84C20 80 18 74 19 67M25 84C30 80 32 74 31 67"
            stroke="#EDE6D8"
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="14" cy="74" r="1.4" fill="#EDE6D8" />
          <circle cx="36" cy="74" r="1.4" fill="#EDE6D8" />
          <circle cx="25" cy="64" r="1.8" fill="#E9CA76" />
          {/* Placa basal */}
          <path d="M12 127L16 119H34L38 127Z" fill="#131C17" stroke="#DFC072" strokeWidth="0.9" />
        </svg>
      );

    case 'dune':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#2C1B10" metalMid="#593A23" accent="#E8B872" plateHeight={18} />
          {/* Placa solar de Arrakis em bronze */}
          <path d="M7 127V76C7 44 21 26 42 26V127Z" fill="#3C2516" stroke="#D9A35C" strokeWidth="1.4" />
          {/* Luas gêmeas gravadas */}
          <circle cx="25" cy="48" r="10.5" fill="#E8B872" opacity="0.88" />
          <circle cx="25" cy="48" r="8.2" fill="#C98E44" opacity="0.55" />
          <circle cx="15" cy="62" r="4" fill="#D49A52" opacity="0.72" />
          {/* Verme da areia esculpido nascendo da base e apoiado na parede */}
          <path
            d="M11 127C11 94 19 72 32 68C38 66 42 74 42 84V127Z"
            fill="#6A4224"
            stroke="#E8B872"
            strokeWidth="1"
          />
          <path d="M13 114H42M14 103H42M17 92H42M21 81H40" stroke="#C58845" strokeWidth="1.1" opacity="0.6" />
          <ellipse cx="32" cy="76" rx="4.5" ry="6.2" fill="#1C1008" stroke="#E8B872" strokeWidth="0.9" />
          <path d="M29.5 72L32 75.5L34.5 72M29.5 80L32 76.5L34.5 80" stroke="#F4E3C8" strokeWidth="0.9" />
          {/* Dunas fundidas na base */}
          <path d="M4 127Q18 112 31 120T42 118V127Z" fill="#9E6A38" />
        </svg>
      );

    case 'mariposa':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#1B1324" metalMid="#352647" accent="#F5B84B" plateHeight={14} />
          {/* Moldura art nouveau presa ao L */}
          <path d="M8 127V58C8 36 22 22 42 22V127Z" fill="#21182C" stroke="#D9A348" strokeWidth="1.4" />
          {/* Brilho quente interno do abajur */}
          <circle cx="25" cy="54" r="14" fill="#F5B84B" opacity="0.16" />
          {/* Haste do abajur soldada na base */}
          <rect x="23" y="74" width="4" height="47" rx="1" fill="#A982D4" />
          <path d="M15 127L19 119H31L35 127Z" fill="#6F5196" stroke="#F5B84B" strokeWidth="0.9" />
          {/* Cúpula em latão escovado */}
          <path d="M17 55H33L38 74H12L17 55Z" fill="#F2A93B" stroke="#FFE09C" strokeWidth="1.2" />
          <line x1="16" y1="68" x2="34" y2="68" stroke="#FFF2CC" strokeWidth="1" opacity="0.55" />
          {/* Mariposa repousando sobre a haste/cúpula */}
          <ellipse cx="19" cy="40" rx="6.2" ry="3.8" transform="rotate(-22 19 40)" fill="#F2A93B" />
          <ellipse cx="31" cy="40" rx="6.2" ry="3.8" transform="rotate(22 31 40)" fill="#F2A93B" />
          <ellipse cx="21" cy="46" rx="3.4" ry="4.4" transform="rotate(14 21 46)" fill="#9B7EDE" />
          <ellipse cx="29" cy="46" rx="3.4" ry="4.4" transform="rotate(-14 29 46)" fill="#9B7EDE" />
          <rect x="23.9" y="36" width="2.2" height="14" rx="1.1" fill="#F5EFE6" />
        </svg>
      );

    case 'wizard':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#21101A" metalMid="#3E2031" accent="#ECC154" plateHeight={14} />
          {/* Arco gótico */}
          <path d="M7 127V56C7 32 23 20 42 20V127Z" fill="#2A1522" stroke="#ECC154" strokeWidth="1.5" />
          {/* Pilha de grimórios na base */}
          <rect x="11" y="114" width="29" height="13" rx="1.5" fill="#5A2334" stroke="#ECC154" strokeWidth="0.9" />
          <rect x="13" y="119" width="25" height="2" rx="1" fill="#ECC154" opacity="0.65" />
          <rect x="14" y="102" width="26" height="12" rx="1.5" fill="#3B2B4B" stroke="#ECC154" strokeWidth="0.8" />
          {/* Coruja pousada nos livros */}
          <ellipse cx="25" cy="86" rx="10" ry="16" fill="#ECE4D6" />
          <ellipse cx="25" cy="91" rx="6.2" ry="9" fill="#D5CBB9" />
          <circle cx="21.5" cy="77" r="2.8" fill="#20141B" />
          <circle cx="28.5" cy="77" r="2.8" fill="#20141B" />
          <circle cx="21.5" cy="77" r="1.2" fill="#ECC154" />
          <circle cx="28.5" cy="77" r="1.2" fill="#ECC154" />
          <path d="M23.5 80L25 83L26.5 80Z" fill="#D28922" />
          <path d="M17.5 72L20 66L23 71Z" fill="#ECE4D6" />
          <path d="M32.5 72L30 66L27 71Z" fill="#ECE4D6" />
          {/* Raio em latão e varinha presa à parede */}
          <path d="M26 32L20 46H25L22 60L31 43H25.5L29 32H26Z" fill="#ECC154" />
          <line x1="38" y1="102" x2="38" y2="34" stroke="#9B6E41" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="38" cy="33" r="2.6" fill="#FFE6A3" />
        </svg>
      );

    case 'mistborn':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#111822" metalMid="#263448" accent="#9AC0E2" plateHeight={14} />
          {/* Pináculos de Luthadel erguidos da base */}
          <path d="M7 127V62L13 38L19 62V127Z" fill="#1B2533" stroke="#7FA7CC" strokeWidth="1" />
          <path d="M17 127V58L26 20L35 58V127Z" fill="#253447" stroke="#9AC0E2" strokeWidth="1.2" />
          <path d="M31 127V66L38 42L42 66V127Z" fill="#161E2B" />
          {/* Janelas acesas */}
          <rect x="25" y="54" width="2.2" height="7" rx="1" fill="#A6CEF0" opacity="0.85" />
          <rect x="25" y="67" width="2.2" height="7" rx="1" fill="#A6CEF0" opacity="0.65" />
          <rect x="12" y="66" width="1.8" height="6" rx="0.9" fill="#A6CEF0" opacity="0.6" />
          {/* Glifo alomântico de aço */}
          <circle cx="26" cy="96" r="8.5" fill="#121A26" stroke="#A6CEF0" strokeWidth="1.5" />
          <path d="M26 85.5V106.5M20 92L26 102L32 92" stroke="#A6CEF0" strokeWidth="1.3" fill="none" />
          {/* Nervura basal */}
          <rect x="5" y="121" width="37" height="6" fill="#131B26" />
        </svg>
      );

    case 'fourth_wing':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#0F0C13" metalMid="#26202E" accent="#E5B24C" plateHeight={14} />
          {/* Placa obsidiana de Basgiath */}
          <path d="M7 127V48L24 22L42 36V127Z" fill="#17141E" stroke="#E5B24C" strokeWidth="1.4" />
          {/* Raio dourado */}
          <path d="M24 30L16 50H22.5L17.5 68L31 46H23.5L29 30H24Z" fill="#F4C55B" opacity="0.85" />
          {/* Dragão obsidiana apoiado na base */}
          <path
            d="M11 66C16 70 21 75 24 83H26C29 75 34 70 39 66C37 82 32 91 27 97L30 127H20L23 97C18 91 13 82 11 66Z"
            fill="#120F17"
            stroke="#E5B24C"
            strokeWidth="1.2"
          />
          <path d="M25 71L20.5 78L25 83L29.5 78Z" fill="#1F1A28" stroke="#E5B24C" strokeWidth="1" />
          <path d="M21 73L16 66M29 73L34 66" stroke="#E5B24C" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="23.2" cy="78" r="1.2" fill="#FFD166" />
          <circle cx="26.8" cy="78" r="1.2" fill="#FFD166" />
          <path d="M23 101H27M22 108H28M21.5 115H28.5" stroke="#E5B24C" strokeWidth="1.1" opacity="0.75" />
        </svg>
      );

    case 'westeros':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#1B1920" metalMid="#35313E" accent="#D8755C" plateHeight={14} />
          {/* Escudo brasão forjado */}
          <path
            d="M8 127V44L25 22L42 44V127Z"
            fill="#24212B"
            stroke="#9FA5B2"
            strokeWidth="1.5"
          />
          {/* Espada vertical */}
          <rect x="23.2" y="34" width="3.6" height="86" rx="1" fill="#C4C9D4" />
          <rect x="15" y="56" width="20" height="3.6" rx="1.5" fill="#7D7A8A" />
          <circle cx="25" cy="33" r="3" fill="#D8755C" />
          {/* Lobo heráldico */}
          <path
            d="M12 72H38V96C38 110 25 119 25 119C25 119 12 110 12 96V72Z"
            fill="#1D1A23"
            stroke="#D8755C"
            strokeWidth="1.2"
          />
          <path d="M17 82L21 77L25 82L29 77L33 82L31 99L25 108L19 99Z" fill="#D7DBE2" />
          <circle cx="22" cy="91" r="1.2" fill="#1D1A23" />
          <circle cx="28" cy="91" r="1.2" fill="#1D1A23" />
        </svg>
      );

    case 'acotar':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#11162B" metalMid="#26305A" accent="#CFE0FF" plateHeight={14} />
          {/* Arco da Corte Noturna */}
          <path d="M7 127V62C7 34 22 20 42 20V127Z" fill="#171E3A" stroke="#A7BCEF" strokeWidth="1.4" />
          {/* Lua crescente e 3 estrelas */}
          <path d="M29 34A9 9 0 1 0 32 49A7.2 7.2 0 1 1 29 34Z" fill="#DCE6FF" />
          <circle cx="25" cy="61" r="1.8" fill="#FFFFFF" />
          <circle cx="16" cy="69" r="1.4" fill="#CFE0FF" />
          <circle cx="34" cy="69" r="1.4" fill="#CFE0FF" />
          {/* Montanha Ramiel apoiada na base */}
          <path d="M7 127L25 74L42 127Z" fill="#232D54" stroke="#A7BCEF" strokeWidth="1.1" />
          <path d="M15 127L25 97L35 127Z" fill="#324073" />
          <path d="M25 74L30 90L25 87L20 90Z" fill="#E3ECFF" opacity="0.45" />
        </svg>
      );

    case 'percy':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#102530" metalMid="#21495E" accent="#7BD3F6" plateHeight={14} />
          {/* Moldura oceânica */}
          <path d="M7 127V62C7 35 23 22 42 22V127Z" fill="#153242" stroke="#7BD3F6" strokeWidth="1.4" />
          {/* Tridente de bronze celestial */}
          <path d="M25 30V120" stroke="#E9C268" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M15 44V64C15 71 19 75 25 75C31 75 35 71 35 64V44"
            stroke="#E9C268"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M15 39L12.5 47H17.5Z" fill="#E9C268" />
          <path d="M25 26L22 35H28Z" fill="#E9C268" />
          <path d="M35 39L32.5 47H37.5Z" fill="#E9C268" />
          {/* Ondas na base */}
          <path d="M7 100Q16 92 25 100T42 100V127H7Z" fill="#1D6F8F" />
          <path d="M7 112Q16 105 25 112T42 112V127H7Z" fill="#7BD3F6" opacity="0.52" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 58 134" className="bookend-svg" aria-hidden="true">
          <LBracketFrame uid={uid} metalDark="#1F1714" metalMid="#3D2E28" accent="#F2A93B" plateHeight={18} />
          {/* Almofada / livro base apoiado na base do L */}
          <rect x="8" y="114" width="34" height="13" rx="2" fill="#6F4432" stroke="#D9A358" strokeWidth="0.9" />
          <line x1="12" y1="120.5" x2="38" y2="120.5" stroke="#F2A93B" strokeWidth="1.2" opacity="0.6" />
          {/* Gatinho encostado confortavelmente na parede do L */}
          <path d="M18 66L20 51L25 59H30L35 51L37 66Z" fill="#231C1A" stroke="#F2A93B" strokeWidth="0.9" />
          <ellipse cx="27.5" cy="76" rx="11" ry="12.5" fill="#231C1A" stroke="#463732" strokeWidth="0.8" />
          <ellipse cx="29" cy="100" rx="12.5" ry="15" fill="#2A211E" stroke="#463732" strokeWidth="0.8" />
          {/* Olhos de âmbar */}
          <circle cx="23.5" cy="73" r="2.2" fill="#F2A93B" />
          <circle cx="31.5" cy="73" r="2.2" fill="#F2A93B" />
          <circle cx="23.5" cy="73" r="0.9" fill="#171210" />
          <circle cx="31.5" cy="73" r="0.9" fill="#171210" />
          {/* Coleira com pingente */}
          <path d="M19 86Q27.5 91 36 86" stroke="#F2A93B" strokeWidth="2.1" fill="none" />
          <circle cx="27.5" cy="91" r="2" fill="#FFCA6B" />
          {/* Rabo enrolando na base */}
          <path d="M18 111C9 111 8 98 14 94" stroke="#231C1A" strokeWidth="4.4" fill="none" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
}

interface ShelfBookendProps {
  theme: string;
  side: 'left' | 'right';
  shelfKey?: string;
}

export const ShelfBookend: React.FC<ShelfBookendProps> = ({ theme, side, shelfKey = 's' }) => {
  if (!theme || theme === 'none') return null;
  const art = renderBookendArt(theme, `${shelfKey}-${side}`);
  if (!art) return null;

  return (
    <div
      className={`shelf-bookend ${side === 'right' ? 'right' : 'left'}`}
      aria-hidden="true"
      title={`Aparador: ${getBookendOption(theme).saga}`}
    >
      {art}
    </div>
  );
};

interface BookendPreviewProps {
  theme: string;
}

export const BookendPreview: React.FC<BookendPreviewProps> = ({ theme }) => {
  if (!theme || theme === 'none') {
    return (
      <span className="bookend-preview-empty" aria-hidden="true">
        —
      </span>
    );
  }
  return <span className="bookend-preview-wrap">{renderBookendArt(theme, `pv-${theme}`)}</span>;
};
