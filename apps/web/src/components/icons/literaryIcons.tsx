import React from 'react';
import { IconSvg, hasSolidFill, toneOpacity, type MariposaIconProps } from './IconBase';

/** Nicho de leitura com telhado em arco e janela iluminada por abajur */
export const Home: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M5 10.6C5 6.8 8.2 3.8 12 3.8C15.8 3.8 19 6.8 19 10.6V18.2C19 19.3 18.1 20.2 17 20.2H7C5.9 20.2 5 19.3 5 18.2V10.6Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M3.2 11.4C5.4 7.3 8.4 4.1 12 3.5C15.6 4.1 18.6 7.3 20.8 11.4" />
      <path d="M10.2 20.2V14.8C10.2 13.7 11 12.9 12 12.9C13 12.9 13.8 13.7 13.8 14.8V20.2" />
      <circle
        cx="12"
        cy="8.9"
        r="1.45"
        fill="currentColor"
        fillOpacity={active ? 0.9 : 0.35}
        strokeWidth={1.25}
      />
    </IconSvg>
  );
};

/** Chama em gota do abajur Mariposa com halo interno (ecoando o logo-mark) */
export const Flame: React.FC<MariposaIconProps> = ({ active, duotone = true, fill, ...props }) => {
  const solid = hasSolidFill(fill);
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 2.9C12 2.9 18 9.2 18 14.1C18 17.7 15.3 20.6 12 20.6C8.7 20.6 6 17.7 6 14.1C6 9.2 12 2.9 12 2.9Z"
        fill={solid ? fill : 'currentColor'}
        fillOpacity={solid ? 1 : t}
      />
      <path
        d="M12 9.4C12 9.4 14.6 12.2 14.6 14.4C14.6 15.9 13.4 17.1 12 17.1C10.6 17.1 9.4 15.9 9.4 14.4C9.4 12.2 12 9.4 12 9.4Z"
        fill="currentColor"
        fillOpacity={active || solid ? 0.45 : 0.22}
        strokeWidth={1.3}
      />
      <circle cx="12" cy="14.5" r="0.9" fill="currentColor" fillOpacity={0.9} stroke="none" />
    </IconSvg>
  );
};

/** Estante de madeira real com livros em pé e um volume inclinado */
export const Library: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="4" y="5" width="3.7" height="12.5" rx="1" fill="currentColor" fillOpacity={t} />
      <rect
        x="9.1"
        y="3.8"
        width="4"
        height="13.7"
        rx="1"
        fill="currentColor"
        fillOpacity={active ? t + 0.12 : t * 0.75}
      />
      <path
        d="M14.8 6.4L18.1 5.6L20.3 16.9L17 17.5L14.8 6.4Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M5.2 8.2H6.5" strokeWidth={1.25} />
      <path d="M10.4 7.2H11.8" strokeWidth={1.25} />
      <path d="M10.4 14.2H11.8" strokeWidth={1.25} />
      <path d="M2.6 19.6H21.4" strokeWidth={2} />
      <path d="M4.2 19.6V20.6" strokeWidth={1.4} />
      <path d="M19.8 19.6V20.6" strokeWidth={1.4} />
    </IconSvg>
  );
};

/** Lupa de leitura em latão com brilho na lente e cabo afunilado */
export const Search: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="10.6" cy="10.6" r="6.7" fill="currentColor" fillOpacity={t} />
      <path d="M8.1 8.4C8.9 7.3 10.1 6.8 11.4 6.9" strokeWidth={1.35} opacity={0.78} />
      <path d="M15.6 15.6L20.4 20.4" strokeWidth={2.15} />
      <path d="M15 15L16.3 16.3" strokeWidth={2.6} opacity={0.45} />
    </IconSvg>
  );
};

/** Marcadores editoriais deslizando em trilhos finos */
export const SlidersHorizontal: React.FC<MariposaIconProps> = ({
  active,
  duotone = true,
  ...props
}) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path d="M3.5 6.8H7.2" />
      <path d="M12.2 6.8H20.5" />
      <rect x="7.4" y="4.8" width="4.6" height="4" rx="1.6" fill="currentColor" fillOpacity={t} />
      <path d="M3.5 12H12.4" />
      <path d="M17.4 12H20.5" />
      <rect
        x="12.6"
        y="10"
        width="4.6"
        height="4"
        rx="1.6"
        fill="currentColor"
        fillOpacity={active ? t + 0.14 : t}
      />
      <path d="M3.5 17.2H5.6" />
      <path d="M10.6 17.2H20.5" />
      <rect x="5.8" y="15.2" width="4.6" height="4" rx="1.6" fill="currentColor" fillOpacity={t} />
    </IconSvg>
  );
};

/** Livro aberto com páginas arqueadas lembrando asas de mariposa + fita */
export const BookOpen: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 6.8C9.8 4.9 6.5 4.4 3.2 5.3V17.8C6.5 16.9 9.8 17.3 12 19.2C14.2 17.3 17.5 16.9 20.8 17.8V5.3C17.5 4.4 14.2 4.9 12 6.8Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M12 6.8V19.2" />
      <path d="M6.2 9.4C7.6 9.1 9 9.3 10.1 9.9" strokeWidth={1.25} opacity={0.7} />
      <path d="M17.8 9.4C16.4 9.1 15 9.3 13.9 9.9" strokeWidth={1.25} opacity={0.7} />
      <path d="M12 6.8V11.6L13.3 10.5L14.6 11.6V6.2" strokeWidth={1.35} />
    </IconSvg>
  );
};

/** Volume capa dura com fita de cetim pendente na base */
export const BookMarked: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M5.2 4.8C5.2 3.8 6 3 7 3H17.6C18.4 3 19 3.6 19 4.4V17.8H7C6 17.8 5.2 18.6 5.2 19.6V4.8Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M5.2 19.6C5.2 20.6 6 21.2 7 21.2H19V17.8" />
      <path d="M8.5 3V17.8" strokeWidth={1.25} opacity={0.65} />
      <path
        d="M12 3V10.8L13.9 9.3L15.8 10.8V3"
        fill="currentColor"
        fillOpacity={active ? 0.55 : 0.32}
      />
    </IconSvg>
  );
};

/** Livro costurado com sinal + delicado no canto superior direito */
export const BookPlus: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12.5 3.6H6.6C5.4 3.6 4.5 4.5 4.5 5.7V18.8C4.5 19.9 5.4 20.8 6.6 20.8H17.8V11.8"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M4.5 18.2C4.5 17.2 5.4 16.5 6.6 16.5H17.8" />
      <path d="M8 3.6V16.4" strokeWidth={1.25} opacity={0.6} />
      <path d="M17.8 3.6V9.2" strokeWidth={1.85} />
      <path d="M15 6.4H20.6" strokeWidth={1.85} />
    </IconSvg>
  );
};

/** Estrela celestial editorial de 5 pontas (simétrica para recorte de meia-estrela) */
export const Star: React.FC<MariposaIconProps> = ({ active, duotone = true, fill, ...props }) => {
  const solid = hasSolidFill(fill);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 2.9L14.55 8.55L20.7 9.15L16.05 13.25L17.45 19.3L12 16.1L6.55 19.3L7.95 13.25L3.3 9.15L9.45 8.55L12 2.9Z"
        fill={solid ? fill : 'currentColor'}
        fillOpacity={solid ? 1 : active ? 0.25 : 0.08}
      />
    </IconSvg>
  );
};

/** Constelação poética de estrela de 4 pontas + poeira luminosa da mariposa */
export const Sparkles: React.FC<MariposaIconProps> = ({ active, duotone = true, fill, ...props }) => {
  const solid = hasSolidFill(fill);
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M11 3.4C11.4 7.6 13.4 9.6 17.6 10C13.4 10.4 11.4 12.4 11 16.6C10.6 12.4 8.6 10.4 4.4 10C8.6 9.6 10.6 7.6 11 3.4Z"
        fill={solid ? fill : 'currentColor'}
        fillOpacity={solid ? 1 : t + 0.08}
      />
      <path
        d="M18.3 14.3C18.5 16.1 19.4 17 21.2 17.2C19.4 17.4 18.5 18.3 18.3 20.1C18.1 18.3 17.2 17.4 15.4 17.2C17.2 17 18.1 16.1 18.3 14.3Z"
        fill="currentColor"
        fillOpacity={0.28}
        strokeWidth={1.35}
      />
      <circle cx="5.4" cy="18.2" r="0.95" fill="currentColor" stroke="none" opacity={0.8} />
      <circle cx="19" cy="4.8" r="0.8" fill="currentColor" stroke="none" opacity={0.65} />
    </IconSvg>
  );
};

/** Aspas tipográficas serifadas orgânicas (inspiradas em Fraunces) */
export const Quote: React.FC<MariposaIconProps> = ({ active, duotone = true, fill, ...props }) => {
  const solid = hasSolidFill(fill);
  const t = active ? 0.36 : duotone ? 0.24 : 0;
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M9.6 6.2C6.1 7.1 4.1 9.8 4.1 13.7C4.1 16.2 5.7 17.8 7.7 17.8C9.5 17.8 10.9 16.4 10.9 14.7C10.9 12.9 9.6 11.7 7.9 11.7C7.4 11.7 7 11.8 6.7 11.9C7 9.9 8.1 8.5 10.2 7.6L9.6 6.2Z"
        fill={solid ? fill : 'currentColor'}
        fillOpacity={solid ? 1 : t}
      />
      <path
        d="M19.1 6.2C15.6 7.1 13.6 9.8 13.6 13.7C13.6 16.2 15.2 17.8 17.2 17.8C19 17.8 20.4 16.4 20.4 14.7C20.4 12.9 19.1 11.7 17.4 11.7C16.9 11.7 16.5 11.8 16.2 11.9C16.5 9.9 17.6 8.5 19.7 7.6L19.1 6.2Z"
        fill={solid ? fill : 'currentColor'}
        fillOpacity={solid ? 1 : t}
      />
    </IconSvg>
  );
};

/** Coração editorial levemente alongado */
export const Heart: React.FC<MariposaIconProps> = ({ active, duotone = true, fill, ...props }) => {
  const solid = hasSolidFill(fill);
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 20.4C12 20.4 4.1 15 4.1 9.1C4.1 6.3 6.2 4.3 8.8 4.3C10.3 4.3 11.4 5.1 12 6.3C12.6 5.1 13.7 4.3 15.2 4.3C17.8 4.3 19.9 6.3 19.9 9.1C19.9 15 12 20.4 12 20.4Z"
        fill={solid ? fill : 'currentColor'}
        fillOpacity={solid ? 1 : t}
      />
    </IconSvg>
  );
};

/** Duas páginas / corações entrelaçados ("Ler a Dois") */
export const HeartHandshake: React.FC<MariposaIconProps> = ({
  active,
  duotone = true,
  ...props
}) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M9.6 18.8C9.6 18.8 3.6 14.9 3.6 10.2C3.6 7.9 5.3 6.2 7.5 6.2C8.9 6.2 10 6.9 10.6 8C11.2 6.9 12.3 6.2 13.6 6.2"
        fill="currentColor"
        fillOpacity={t}
      />
      <path
        d="M14.4 18.8C14.4 18.8 20.4 14.9 20.4 10.2C20.4 7.9 18.7 6.2 16.5 6.2C14.6 6.2 13.1 7.4 12 9.2C10.9 11 10.3 13 11.6 15.2C12.4 16.5 13.4 17.8 14.4 18.8Z"
        fill="currentColor"
        fillOpacity={active ? t + 0.14 : t + 0.06}
      />
      <circle cx="12" cy="4.2" r="0.9" fill="currentColor" stroke="none" opacity={0.8} />
    </IconSvg>
  );
};

/** Ampulheta de latão com areia duotone (Modo Abajur e sessões de leitura) */
export const Timer: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path d="M6.2 3.2H17.8" strokeWidth={1.9} />
      <path d="M6.2 20.8H17.8" strokeWidth={1.9} />
      <path
        d="M7.6 3.5V6.6C7.6 9.3 9.7 11.2 12 12C14.3 11.2 16.4 9.3 16.4 6.6V3.5"
        fill="currentColor"
        fillOpacity={t * 0.7}
      />
      <path
        d="M7.6 20.5V17.4C7.6 14.7 9.7 12.8 12 12C14.3 12.8 16.4 14.7 16.4 17.4V20.5"
        fill="currentColor"
        fillOpacity={t + 0.08}
      />
      <path d="M9.6 18.6H14.4" strokeWidth={1.4} opacity={0.8} />
      <circle cx="12" cy="14.9" r="0.7" fill="currentColor" stroke="none" opacity={0.85} />
    </IconSvg>
  );
};

/** Relógio de bolso vintage com aro superior */
export const Clock: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path d="M10 2.8H14" strokeWidth={1.85} />
      <path d="M12 2.8V5" />
      <circle cx="12" cy="13" r="7.8" fill="currentColor" fillOpacity={t} />
      <path d="M12 8.7V13L15.1 14.8" strokeWidth={1.8} />
      <circle cx="12" cy="13" r="0.9" fill="currentColor" stroke="none" />
      <path d="M17.2 6.8L18.6 5.4" strokeWidth={1.6} />
    </IconSvg>
  );
};

/** Lua crescente com pequena estrela de 4 pontas aninhada */
export const Moon: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M19.4 14.8A7.6 7.6 0 0 1 9.2 4.6A8.1 8.1 0 1 0 19.4 14.8Z"
        fill="currentColor"
        fillOpacity={t + 0.06}
      />
      <path
        d="M16.9 4.2C17.1 5.6 17.8 6.3 19.2 6.5C17.8 6.7 17.1 7.4 16.9 8.8C16.7 7.4 16 6.7 14.6 6.5C16 6.3 16.7 5.6 16.9 4.2Z"
        fill="currentColor"
        fillOpacity={0.6}
        strokeWidth={1.15}
      />
    </IconSvg>
  );
};

/** Sol celestial de gravura com raios alternados */
export const Sun: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="12" cy="12" r="4.6" fill="currentColor" fillOpacity={t + 0.1} />
      <path d="M12 2.4V4.8" />
      <path d="M12 19.2V21.6" />
      <path d="M2.4 12H4.8" />
      <path d="M19.2 12H21.6" />
      <path d="M5.6 5.6L7.2 7.2" strokeWidth={1.45} />
      <path d="M16.8 16.8L18.4 18.4" strokeWidth={1.45} />
      <path d="M18.4 5.6L16.8 7.2" strokeWidth={1.45} />
      <path d="M7.2 16.8L5.6 18.4" strokeWidth={1.45} />
    </IconSvg>
  );
};

/** Andares empilhados de prateleira */
export const Layers: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="4" y="4.2" width="16" height="4.2" rx="1.4" fill="currentColor" fillOpacity={t} />
      <path d="M3 9.4H21" strokeWidth={1.75} />
      <rect
        x="4"
        y="12.2"
        width="16"
        height="4.2"
        rx="1.4"
        fill="currentColor"
        fillOpacity={active ? t + 0.1 : t * 0.7}
      />
      <path d="M3 17.6H21" strokeWidth={1.75} />
      <path d="M8.2 5.4V7.2" strokeWidth={1.3} opacity={0.65} />
      <path d="M14.4 13.4V15.2" strokeWidth={1.3} opacity={0.65} />
    </IconSvg>
  );
};

/** Grade curada de 4 capas com destaque duotone */
export const LayoutGrid: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect
        x="3.8"
        y="3.8"
        width="6.8"
        height="7.4"
        rx="1.8"
        fill="currentColor"
        fillOpacity={t + 0.08}
      />
      <rect x="13.4" y="3.8" width="6.8" height="5.4" rx="1.8" fill="currentColor" fillOpacity={t * 0.6} />
      <rect x="3.8" y="13.8" width="6.8" height="6.4" rx="1.8" fill="currentColor" fillOpacity={t * 0.6} />
      <rect
        x="13.4"
        y="11.8"
        width="6.8"
        height="8.4"
        rx="1.8"
        fill="currentColor"
        fillOpacity={active ? t + 0.14 : t}
      />
    </IconSvg>
  );
};

/** Caixa/prateleira de arquivo com sinal + */
export const FolderPlus: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M3.2 7.4C3.2 6.2 4.2 5.2 5.4 5.2H9.3L11.2 7.2H18.6C19.8 7.2 20.8 8.2 20.8 9.4V17.4C20.8 18.6 19.8 19.6 18.6 19.6H5.4C4.2 19.6 3.2 18.6 3.2 17.4V7.4Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M12 10.9V16.1" strokeWidth={1.85} />
      <path d="M9.4 13.5H14.6" strokeWidth={1.85} />
    </IconSvg>
  );
};

/** Bússola/alvo editorial com flecha emplumada */
export const Target: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="11.4" cy="12.6" r="7.4" fill="currentColor" fillOpacity={t * 0.75} />
      <circle cx="11.4" cy="12.6" r="4" fill="currentColor" fillOpacity={t} />
      <circle cx="11.4" cy="12.6" r="1.2" fill="currentColor" stroke="none" />
      <path d="M12.6 11.4L20.1 3.9" strokeWidth={1.75} />
      <path d="M16.9 4.1L20.1 3.9L19.9 7.1" strokeWidth={1.6} />
    </IconSvg>
  );
};

/** Curva ascendente com estrela de 4 pontas no topo */
export const TrendingUp: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M3.4 18.2L9.2 12.6L13.1 15.2L19.2 8.2V19.2H3.4V18.2Z"
        fill="currentColor"
        fillOpacity={t}
        stroke="none"
      />
      <path d="M3.4 17.8L9.2 12.2L13.1 14.9L18.8 8.3" strokeWidth={1.85} />
      <path
        d="M19.3 3.6C19.5 5 20.1 5.6 21.5 5.8C20.1 6 19.5 6.6 19.3 8C19.1 6.6 18.5 6 17.1 5.8C18.5 5.6 19.1 5 19.3 3.6Z"
        fill="currentColor"
        fillOpacity={0.7}
        strokeWidth={1.15}
      />
    </IconSvg>
  );
};

/** Paleta de encadernador com poços de pigmento duotone */
export const Palette: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 3.4C7.2 3.4 3.4 7 3.4 11.6C3.4 16.2 7.2 19.9 11.8 19.9C13.2 19.9 14.2 18.9 14.2 17.7C14.2 16.8 13.7 16.1 13.7 15.4C13.7 14.3 14.6 13.5 15.7 13.5H17.6C19.4 13.5 20.6 12.3 20.6 10.6C20.6 6.4 16.8 3.4 12 3.4Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <circle cx="8" cy="10.2" r="1.15" fill="currentColor" stroke="none" opacity={0.85} />
      <circle cx="11.2" cy="7.2" r="1.15" fill="currentColor" stroke="none" opacity={0.85} />
      <circle cx="15.3" cy="8.1" r="1.15" fill="currentColor" stroke="none" opacity={0.85} />
      <circle cx="8.6" cy="14.5" r="1.15" fill="currentColor" stroke="none" opacity={0.65} />
    </IconSvg>
  );
};
