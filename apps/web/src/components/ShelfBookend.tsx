import React from 'react';

export interface BookendOption {
  id: string;
  label: string;
  saga: string;
  baseColor: string;
  accentColor: string;
}

export const BOOKEND_OPTIONS: BookendOption[] = [
  { id: 'none', label: 'Sem aparador', saga: 'Estante clássica', baseColor: '#4A3F52', accentColor: '#B5AEC2' },
  { id: 'wizard', label: 'Mundo Bruxo', saga: 'Harry Potter', baseColor: '#3B1E2E', accentColor: '#F5C451' },
  { id: 'dune', label: 'Arrakis', saga: 'Duna', baseColor: '#8B5A2B', accentColor: '#FFD17D' },
  { id: 'mistborn', label: 'Scadrial', saga: 'Mistborn', baseColor: '#253142', accentColor: '#90B8DC' },
  { id: 'fourth_wing', label: 'Basgiath', saga: 'Quarta Asa', baseColor: '#1E1A24', accentColor: '#E5B24C' },
  { id: 'lotr', label: 'Terra-Média', saga: 'Senhor dos Anéis', baseColor: '#26382E', accentColor: '#E8C56E' },
  { id: 'westeros', label: 'Westeros', saga: 'Gelo e Fogo', baseColor: '#312E38', accentColor: '#E06D53' },
  { id: 'acotar', label: 'Prythian', saga: 'ACOTAR', baseColor: '#1F2442', accentColor: '#D6E2FF' },
  { id: 'percy', label: 'Olimpo', saga: 'Percy Jackson', baseColor: '#1C3B4D', accentColor: '#6DD5FA' },
  { id: 'mariposa', label: 'Abajur', saga: 'Mariposa', baseColor: '#2D213B', accentColor: '#FFCA6B' },
  { id: 'cat', label: 'Gatinho', saga: 'Aconchego', baseColor: '#3E2F2A', accentColor: '#F2A93B' },
];

function renderBookendArt(theme: string): React.ReactNode {
  switch (theme) {
    case 'wizard':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Base em degrau + placa de latão */}
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#2A1622" />
          <rect x="5" y="99" width="26" height="3" rx="1.5" fill="#F5C451" opacity="0.7" />
          {/* Grimórios empilhados */}
          <rect x="6" y="80" width="24" height="16" rx="2" fill="#5A2433" />
          <rect x="8" y="84" width="20" height="2" rx="1" fill="#F5C451" opacity="0.65" />
          {/* Coruja estilizada */}
          <ellipse cx="18" cy="64" rx="10" ry="15" fill="#F3ECE0" />
          <ellipse cx="18" cy="68" rx="6.5" ry="9.5" fill="#DED4C5" />
          <circle cx="14.5" cy="56" r="3" fill="#231820" />
          <circle cx="21.5" cy="56" r="3" fill="#231820" />
          <circle cx="14.5" cy="56" r="1.3" fill="#F5C451" />
          <circle cx="21.5" cy="56" r="1.3" fill="#F5C451" />
          <path d="M16.5 59L18 62L19.5 59Z" fill="#D98A1C" />
          {/* Orelhinhas */}
          <path d="M10 52L13 46L16 51Z" fill="#F3ECE0" />
          <path d="M26 52L23 46L20 51Z" fill="#F3ECE0" />
          {/* Raio dourado + varinha */}
          <path d="M19 14L13 28H18L15 41L24 25H18.5L22 14H19Z" fill="#F5C451" />
          <line x1="29" y1="80" x2="29" y2="28" stroke="#9B6E41" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="29" cy="27" r="3.2" fill="#FFE6A3" opacity="0.9" />
        </svg>
      );

    case 'dune':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Luas gêmeas de Arrakis */}
          <circle cx="22" cy="18" r="10" fill="#FFD17D" opacity="0.9" />
          <circle cx="10" cy="28" r="4.5" fill="#E8A95E" opacity="0.72" />
          {/* Arco do verme da areia (Shai-Hulud) */}
          <path
            d="M4 96C4 62 12 40 24 38C31 37 33 48 31 59C29 67 25 69 22 63C20 59 19 52 16 54C11 58 10 74 10 96Z"
            fill="#6E4423"
          />
          <path d="M22 40C29 39 31 48 29 56" stroke="#FFD17D" strokeWidth="1.4" fill="none" opacity="0.55" />
          {/* Anéis */}
          <path d="M6 86H13M6 76H14M8 66H16" stroke="#B67E45" strokeWidth="1.4" opacity="0.7" />
          {/* Bocarra radial */}
          <ellipse cx="26" cy="49" rx="4.5" ry="7" fill="#23140A" />
          <path d="M24 44L26 48L28 44M24 54L26 50L28 54" stroke="#F6E6CE" strokeWidth="1" />
          {/* Dunas na base */}
          <path d="M0 98Q12 88 24 94T36 92V108H0Z" fill="#C48544" />
          <path d="M0 101Q16 95 36 101V108H0Z" fill="#8B5A2B" />
        </svg>
      );

    case 'mistborn':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Névoa prateada */}
          <ellipse cx="18" cy="36" rx="16" ry="18" fill="#90B8DC" opacity="0.16" />
          {/* Torres góticas / pináculos de Luthadel */}
          <path d="M6 96V42L10 22L14 42V96Z" fill="#1C2430" />
          <path d="M14 96V50L20 14L26 50V96Z" fill="#2D3C50" />
          <path d="M24 96V58L28 40L32 58V96Z" fill="#18202A" />
          {/* Janelas iluminadas */}
          <rect x="19" y="42" width="2" height="6" rx="1" fill="#90B8DC" opacity="0.85" />
          <rect x="19" y="54" width="2" height="6" rx="1" fill="#90B8DC" opacity="0.65" />
          <rect x="9" y="48" width="1.8" height="5" rx="0.9" fill="#90B8DC" opacity="0.6" />
          {/* Glifo alomântico (aço) */}
          <circle cx="18" cy="74" r="7" fill="none" stroke="#B6D3EE" strokeWidth="1.6" />
          <path d="M18 65V83M13 70L18 79L23 70" stroke="#B6D3EE" strokeWidth="1.3" fill="none" />
          {/* Pedestal */}
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#141B24" />
          <rect x="5" y="99" width="26" height="2" rx="1" fill="#90B8DC" opacity="0.65" />
        </svg>
      );

    case 'fourth_wing':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Raio dourado ao fundo */}
          <path d="M22 6L13 24H20L14 42L27 21H19.5L26 6H22Z" fill="#FFD166" opacity="0.85" />
          {/* Dragão obsidiana com asas abertas */}
          <path
            d="M4 34C10 38 15 44 17 53L18 53C20 44 25 38 32 34C30 48 26 57 20 62L22 86L18 96L14 86L16 62C10 57 6 48 4 34Z"
            fill="#141118"
            stroke="#E5B24C"
            strokeWidth="1.2"
          />
          {/* Cabeça e chifres */}
          <path d="M18 42L14 49L18 54L22 49Z" fill="#1E1926" stroke="#E5B24C" strokeWidth="1" />
          <path d="M15 45L11 38M21 45L25 38" stroke="#E5B24C" strokeWidth="1.4" strokeLinecap="round" />
          {/* Olhos de fogo dourado */}
          <circle cx="16.4" cy="49" r="1.2" fill="#FFD166" />
          <circle cx="19.6" cy="49" r="1.2" fill="#FFD166" />
          {/* Escamas douradas no peito */}
          <path d="M16 64H20M15.5 70H20.5M16 76H20" stroke="#E5B24C" strokeWidth="1.2" opacity="0.8" />
          {/* Base Basgiath */}
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#0F0C13" />
          <rect x="4" y="99" width="28" height="2.4" rx="1.2" fill="#E5B24C" opacity="0.8" />
        </svg>
      );

    case 'lotr':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Arco élfico */}
          <path d="M5 96V48C5 26 11 16 18 12C25 16 31 26 31 48V96Z" fill="#1D2D24" stroke="#E8C56E" strokeWidth="1.4" />
          {/* O Um Anel acima */}
          <circle cx="18" cy="28" r="6.5" fill="none" stroke="#FFD670" strokeWidth="2.4" />
          {/* Árvore Branca de Gondor */}
          <path d="M18 92V56" stroke="#F4EFE6" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M18 68C13 65 10 60 9 53M18 68C23 65 26 60 27 53M18 60C14 56 13 50 14 44M18 60C22 56 23 50 22 44"
            stroke="#F4EFE6"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="11" cy="51" r="1.4" fill="#F4EFE6" />
          <circle cx="25" cy="51" r="1.4" fill="#F4EFE6" />
          <circle cx="18" cy="41" r="1.7" fill="#FFD670" />
          {/* Base em pedra verde */}
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#16221C" />
          <rect x="5" y="99" width="26" height="2.2" rx="1" fill="#E8C56E" opacity="0.7" />
        </svg>
      );

    case 'westeros':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Chama rubi no topo */}
          <path d="M18 8C18 8 25 18 25 25C25 29.5 21.8 33 18 33C14.2 33 11 29.5 11 25C11 18 18 8 18 8Z" fill="#E06D53" opacity="0.88" />
          {/* Espada vertical de ferro forjado */}
          <rect x="16.5" y="24" width="3" height="62" rx="1" fill="#C4C9D4" />
          <rect x="10" y="42" width="16" height="3.2" rx="1.5" fill="#7D7A8A" />
          <circle cx="18" cy="24" r="2.6" fill="#E06D53" />
          {/* Escudo */}
          <path d="M7 52H29V74C29 86 18 93 18 93C18 93 7 86 7 74V52Z" fill="#2A2733" stroke="#9EA4B0" strokeWidth="1.4" />
          {/* Silhueta geométrica de lobo */}
          <path d="M12 60L15 56L18 60L21 56L24 60L23 74L18 82L13 74Z" fill="#D5D9E0" opacity="0.9" />
          <circle cx="15.5" cy="67" r="1.1" fill="#2A2733" />
          <circle cx="20.5" cy="67" r="1.1" fill="#2A2733" />
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#1E1C24" />
        </svg>
      );

    case 'acotar':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Lua crescente prateada */}
          <path d="M23 14A9 9 0 1 0 26 29A7.2 7.2 0 1 1 23 14Z" fill="#DCE6FF" />
          {/* As 3 estrelas de Velaris */}
          <circle cx="18" cy="40" r="1.9" fill="#FFFFFF" />
          <circle cx="10" cy="48" r="1.5" fill="#D6E2FF" />
          <circle cx="26" cy="48" r="1.5" fill="#D6E2FF" />
          {/* Montanha noturna (Ramiel) */}
          <path d="M2 96L18 48L34 96Z" fill="#1C2342" stroke="#9FB6F0" strokeWidth="1.3" />
          <path d="M10 96L18 70L26 96Z" fill="#2D3661" opacity="0.9" />
          <path d="M18 48L24 66L19 63L18 70L14 63L11 67Z" fill="#D6E2FF" opacity="0.4" />
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#141933" />
          <rect x="5" y="99" width="26" height="2" rx="1" fill="#D6E2FF" opacity="0.7" />
        </svg>
      );

    case 'percy':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Tridente dourado */}
          <path d="M18 14V92" stroke="#FFD670" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M9 22V44C9 50 13 54 18 54C23 54 27 50 27 44V22" stroke="#FFD670" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M9 18L7 25H11Z" fill="#FFD670" />
          <path d="M18 10L15.5 18H20.5Z" fill="#FFD670" />
          <path d="M27 18L25 25H29Z" fill="#FFD670" />
          {/* Ondas do mar */}
          <path d="M2 74Q9 66 18 74T34 74V96H2Z" fill="#1C6E8C" />
          <path d="M2 84Q10 78 18 84T34 84V96H2Z" fill="#6DD5FA" opacity="0.55" />
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#123040" />
        </svg>
      );

    case 'mariposa':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Halo do abajur */}
          <circle cx="18" cy="24" r="16" fill="#FFCA6B" opacity="0.22" />
          {/* Mariposa pousada no topo */}
          <ellipse cx="12" cy="18" rx="6" ry="4" transform="rotate(-18 12 18)" fill="#F2A93B" />
          <ellipse cx="24" cy="18" rx="6" ry="4" transform="rotate(18 24 18)" fill="#F2A93B" />
          <ellipse cx="14" cy="24" rx="3.4" ry="4.5" transform="rotate(14 14 24)" fill="#9B7EDE" />
          <ellipse cx="22" cy="24" rx="3.4" ry="4.5" transform="rotate(-14 22 24)" fill="#9B7EDE" />
          <rect x="16.8" y="14" width="2.4" height="14" rx="1.2" fill="#F5EFE6" />
          {/* Abajur clássico */}
          <path d="M11 40H25L29 60H7L11 40Z" fill="#F2A93B" stroke="#FFE2A1" strokeWidth="1.2" />
          <ellipse cx="18" cy="60" rx="11" ry="2.2" fill="#FFF3D1" opacity="0.7" />
          <rect x="16.2" y="62" width="3.6" height="30" rx="1.5" fill="#7D5BA6" />
          <rect x="9" y="90" width="18" height="6" rx="2" fill="#5A4278" />
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#231930" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 36 108" className="bookend-svg" aria-hidden="true">
          {/* Gatinho aconchegado sobre livro */}
          <path d="M11 44L13 30L17 38H21L25 30L27 44Z" fill="#241C1A" />
          <ellipse cx="19" cy="54" rx="10" ry="13" fill="#241C1A" />
          <ellipse cx="19" cy="75" rx="12" ry="14" fill="#2B221F" />
          <circle cx="15" cy="50" r="2.2" fill="#F2A93B" />
          <circle cx="23" cy="50" r="2.2" fill="#F2A93B" />
          <circle cx="15" cy="50" r="1" fill="#181210" />
          <circle cx="23" cy="50" r="1" fill="#181210" />
          {/* Rabo enrolado */}
          <path d="M29 82C34 80 34 68 28 65" stroke="#241C1A" strokeWidth="4.2" fill="none" strokeLinecap="round" />
          {/* Coleira dourada */}
          <path d="M12 62Q19 66 26 62" stroke="#F2A93B" strokeWidth="2" fill="none" />
          {/* Livro base */}
          <rect x="3" y="88" width="30" height="8" rx="1.5" fill="#7D4E38" />
          <rect x="2" y="96" width="32" height="12" rx="2" fill="#2A1F1B" />
        </svg>
      );

    default:
      return null;
  }
}

interface ShelfBookendProps {
  theme: string;
  side: 'left' | 'right';
}

export const ShelfBookend: React.FC<ShelfBookendProps> = ({ theme, side }) => {
  if (!theme || theme === 'none') return null;
  const art = renderBookendArt(theme);
  if (!art) return null;

  return (
    <div
      className={`shelf-bookend ${side === 'right' ? 'right' : 'left'}`}
      aria-hidden="true"
      title={BOOKEND_OPTIONS.find((b) => b.id === theme)?.saga}
    >
      {art}
    </div>
  );
};

interface BookendPreviewProps {
  theme: string;
}

export const BookendPreview: React.FC<BookendPreviewProps> = ({ theme }) => {
  if (theme === 'none') {
    return (
      <span className="bookend-preview-empty" aria-hidden="true">
        —
      </span>
    );
  }
  return <span className="bookend-preview-wrap">{renderBookendArt(theme)}</span>;
};
