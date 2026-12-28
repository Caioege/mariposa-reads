import React from 'react';
import { IconSvg, toneOpacity, type MariposaIconProps } from './IconBase';

/** Balão de pergaminho com linhas de tinta */
export const MessageCircle: React.FC<MariposaIconProps> = ({
  active,
  duotone = true,
  ...props
}) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M5.6 5.2H18.4C19.8 5.2 20.8 6.2 20.8 7.6V14.4C20.8 15.8 19.8 16.8 18.4 16.8H10.2L5.6 20.2V16.8C4.2 16.8 3.2 15.8 3.2 14.4V7.6C3.2 6.2 4.2 5.2 5.6 5.2Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M7.6 9.6H16.4" strokeWidth={1.45} opacity={0.78} />
      <path d="M7.6 12.8H13.4" strokeWidth={1.45} opacity={0.78} />
    </IconSvg>
  );
};

/** Aviãozinho de papel dobrado com asa duotone */
export const Send: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M20.8 3.6L3.4 10.6L10.3 13.7L13.4 20.6L20.8 3.6Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M20.8 3.6L10.3 13.7" />
      <path d="M10.3 13.7L13.4 20.6L15.6 15.6" opacity={0.7} />
    </IconSvg>
  );
};

/** Cartão/story moldurado com seta de saída para cima */
export const Share2: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="4.5" y="9" width="15" height="11.2" rx="2.6" fill="currentColor" fillOpacity={t} />
      <path d="M12 14.2V3.4" strokeWidth={1.8} />
      <path d="M8.6 6.8L12 3.4L15.4 6.8" strokeWidth={1.8} />
    </IconSvg>
  );
};

/** Selo de advertência em losango/escudo de cera (Spoiler Shield) */
export const AlertTriangle: React.FC<MariposaIconProps> = ({
  active,
  duotone = true,
  ...props
}) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 2.9L20.6 12L12 21.1L3.4 12L12 2.9Z"
        fill="currentColor"
        fillOpacity={t + 0.05}
      />
      <path d="M12 7.8V12.8" strokeWidth={1.9} />
      <circle cx="12" cy="16.1" r="1" fill="currentColor" stroke="none" />
    </IconSvg>
  );
};

/** Olho amendoado editorial com íris duotone (Revelar spoiler) */
export const Eye: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M2.6 12.6C4.9 8.2 8.2 6 12 6C15.8 6 19.1 8.2 21.4 12.6C19.1 17 15.8 19.2 12 19.2C8.2 19.2 4.9 17 2.6 12.6Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <circle cx="12" cy="12.6" r="3" fill="currentColor" fillOpacity={0.32} />
      <circle cx="12" cy="12.6" r="1.15" fill="currentColor" stroke="none" />
      <path d="M7.6 5.2L6.8 3.8" strokeWidth={1.35} opacity={0.65} />
      <path d="M12 4.5V2.9" strokeWidth={1.35} opacity={0.65} />
      <path d="M16.4 5.2L17.2 3.8" strokeWidth={1.35} opacity={0.65} />
    </IconSvg>
  );
};

/** Fecho de diário antigo com fechadura */
export const Lock: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path d="M8.2 10.6V7.6C8.2 5.2 9.9 3.4 12 3.4C14.1 3.4 15.8 5.2 15.8 7.6V10.6" />
      <rect x="4.8" y="10.6" width="14.4" height="9.8" rx="2.6" fill="currentColor" fillOpacity={t} />
      <circle cx="12" cy="14.9" r="1.3" fill="currentColor" stroke="none" />
      <path d="M12 15.8V17.9" strokeWidth={1.6} />
    </IconSvg>
  );
};

/** Fecho de diário aberto */
export const Unlock: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path d="M8.2 10.6V7.5C8.2 5.1 9.9 3.4 12 3.4C13.7 3.4 15.1 4.5 15.6 6.2" />
      <rect x="4.8" y="10.6" width="14.4" height="9.8" rx="2.6" fill="currentColor" fillOpacity={t} />
      <circle cx="12" cy="14.9" r="1.3" fill="currentColor" stroke="none" />
      <path d="M12 15.8V17.9" strokeWidth={1.6} />
    </IconSvg>
  );
};

/** Diário de mesa com argolas e dia marcado */
export const Calendar: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="3.6" y="5.4" width="16.8" height="15" rx="2.4" fill="currentColor" fillOpacity={t} />
      <path d="M3.6 10H20.4" />
      <path d="M8.2 3.2V6.8" strokeWidth={1.85} />
      <path d="M15.8 3.2V6.8" strokeWidth={1.85} />
      <rect x="7.4" y="12.8" width="3.2" height="3" rx="0.8" fill="currentColor" stroke="none" opacity={0.8} />
      <circle cx="14.8" cy="14.3" r="1.1" fill="currentColor" stroke="none" opacity={0.5} />
    </IconSvg>
  );
};

/** Câmera retrô rangefinder com lente duotone */
export const Camera: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M3.4 9.2C3.4 7.9 4.4 6.9 5.7 6.9H8L9.6 4.7H14.4L16 6.9H18.3C19.6 6.9 20.6 7.9 20.6 9.2V17.2C20.6 18.5 19.6 19.5 18.3 19.5H5.7C4.4 19.5 3.4 18.5 3.4 17.2V9.2Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <circle cx="12" cy="13.2" r="3.4" fill="currentColor" fillOpacity={0.28} />
      <circle cx="17.2" cy="9.9" r="0.85" fill="currentColor" stroke="none" opacity={0.8} />
    </IconSvg>
  );
};

/** Fichário de biblioteca com gavetas empilhadas */
export const Database: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="4" y="4" width="16" height="5" rx="1.6" fill="currentColor" fillOpacity={t + 0.06} />
      <rect x="4" y="9.8" width="16" height="5" rx="1.6" fill="currentColor" fillOpacity={t} />
      <rect x="4" y="15.6" width="16" height="4.8" rx="1.6" fill="currentColor" fillOpacity={t * 0.7} />
      <path d="M9.8 6.5H14.2" strokeWidth={1.5} />
      <path d="M9.8 12.3H14.2" strokeWidth={1.5} />
      <path d="M9.8 18H14.2" strokeWidth={1.5} />
    </IconSvg>
  );
};

/** Ficha catalográfica pautada em colunas */
export const FileSpreadsheet: React.FC<MariposaIconProps> = ({
  active,
  duotone = true,
  ...props
}) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M6.2 3.2H14.6L18.8 7.4V18.8C18.8 19.9 17.9 20.8 16.8 20.8H6.2C5.1 20.8 4.2 19.9 4.2 18.8V5.2C4.2 4.1 5.1 3.2 6.2 3.2Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M14.2 3.2V7.8H18.8" />
      <path d="M7.6 11.4H15.4" strokeWidth={1.35} />
      <path d="M7.6 14.6H15.4" strokeWidth={1.35} />
      <path d="M7.6 17.6H15.4" strokeWidth={1.35} />
      <path d="M10.8 11.4V17.6" strokeWidth={1.35} opacity={0.75} />
    </IconSvg>
  );
};

/** E-reader (Kindle) com tela tonalizada e linhas de texto */
export const Tablet: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="4.8" y="2.8" width="14.4" height="18.4" rx="2.4" fill="currentColor" fillOpacity={t * 0.8} />
      <rect x="7" y="5" width="10" height="12.2" rx="1" fill="currentColor" fillOpacity={t} strokeWidth={1.25} />
      <path d="M8.8 8.2H15.2" strokeWidth={1.25} opacity={0.8} />
      <path d="M8.8 10.9H14.2" strokeWidth={1.25} opacity={0.7} />
      <path d="M8.8 13.6H15" strokeWidth={1.25} opacity={0.7} />
      <circle cx="12" cy="19.1" r="0.85" fill="currentColor" stroke="none" />
    </IconSvg>
  );
};

/** Smartphone editorial com mini cartão de leitura */
export const Smartphone: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="6.2" y="2.8" width="11.6" height="18.4" rx="2.8" fill="currentColor" fillOpacity={t} />
      <path d="M10.2 5.4H13.8" strokeWidth={1.4} opacity={0.7} />
      <rect x="8.6" y="8.2" width="6.8" height="6.2" rx="1.2" fill="currentColor" fillOpacity={0.2} strokeWidth={1.2} />
      <circle cx="12" cy="18" r="0.9" fill="currentColor" stroke="none" />
    </IconSvg>
  );
};

/** Medalhão camafeu literário */
export const UserCircle2: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity={t} />
      <circle cx="12" cy="9.6" r="2.9" fill="currentColor" fillOpacity={0.22} />
      <path d="M6.8 17.8C7.9 15.3 9.8 14.1 12 14.1C14.2 14.1 16.1 15.3 17.2 17.8" />
    </IconSvg>
  );
};

/** Medalhão de leitor verificado */
export const UserCheck: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="9.6" cy="8.4" r="3.4" fill="currentColor" fillOpacity={t + 0.06} />
      <path
        d="M3.6 19.2C4.2 15.6 6.6 13.8 9.6 13.8C12.6 13.8 15 15.6 15.6 19.2"
        fill="currentColor"
        fillOpacity={t * 0.65}
      />
      <path d="M15.6 11.8L17.4 13.6L20.8 9.8" strokeWidth={1.9} />
    </IconSvg>
  );
};

/** Brasão ex-libris com tique orgânico */
export const ShieldCheck: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M12 3L19.4 5.8V11.6C19.4 16.1 16.2 19.3 12 21.1C7.8 19.3 4.6 16.1 4.6 11.6V5.8L12 3Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M8.8 12.1L11.1 14.4L15.4 9.7" strokeWidth={1.85} />
    </IconSvg>
  );
};

/** Saída suave de estante / sessão */
export const LogOut: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M10.2 4.2H6C4.8 4.2 3.8 5.2 3.8 6.4V17.6C3.8 18.8 4.8 19.8 6 19.8H10.2"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M10.5 12H20" strokeWidth={1.8} />
      <path d="M16.4 8.4L20.2 12L16.4 15.6" strokeWidth={1.8} />
    </IconSvg>
  );
};

/** Globo com meridianos de cartografia antiga */
export const Globe: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="12" cy="12" r="8.6" fill="currentColor" fillOpacity={t} />
      <ellipse cx="12" cy="12" rx="3.9" ry="8.6" strokeWidth={1.35} />
      <path d="M3.8 9.2H20.2" strokeWidth={1.3} opacity={0.8} />
      <path d="M3.8 14.8H20.2" strokeWidth={1.3} opacity={0.8} />
    </IconSvg>
  );
};

/** Pena / caneta-tinteiro editorial (nib) */
export const Pencil: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M4.2 19.8L6.2 13.6L15.4 4.4C16.5 3.3 18.3 3.3 19.4 4.4C20.5 5.5 20.5 7.3 19.4 8.4L10.2 17.6L4.2 19.8Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M4.2 19.8L9.6 14.4" strokeWidth={1.35} />
      <circle cx="10.8" cy="13.2" r="0.95" fill="currentColor" stroke="none" />
      <path d="M13.8 6L17.8 10" strokeWidth={1.35} />
    </IconSvg>
  );
};

/** Lixeira editorial minimalista */
export const Trash2: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path d="M4.2 6.8H19.8" strokeWidth={1.75} />
      <path d="M9.4 6.8V4.6C9.4 3.9 10 3.4 10.7 3.4H13.3C14 3.4 14.6 3.9 14.6 4.6V6.8" />
      <path
        d="M6.4 6.8L7.2 18.4C7.3 19.6 8.3 20.6 9.5 20.6H14.5C15.7 20.6 16.7 19.6 16.8 18.4L17.6 6.8"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M10.4 10.8V16.6" strokeWidth={1.35} opacity={0.78} />
      <path d="M13.6 10.8V16.6" strokeWidth={1.35} opacity={0.78} />
    </IconSvg>
  );
};

/** Duas fichas sobrepostas para copiar */
export const Copy: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="8.6" y="8.6" width="11.4" height="11.4" rx="2.4" fill="currentColor" fillOpacity={t} />
      <path d="M15.4 8.6V6.2C15.4 4.9 14.3 3.8 13 3.8H6.2C4.9 3.8 3.8 4.9 3.8 6.2V13C3.8 14.3 4.9 15.4 6.2 15.4H8.6" />
    </IconSvg>
  );
};

/** Baixar arquivo para bandeja de papel */
export const Download: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M4.2 15.4V18C4.2 19.4 5.3 20.5 6.7 20.5H17.3C18.7 20.5 19.8 19.4 19.8 18V15.4"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M12 3.8V15" strokeWidth={1.85} />
      <path d="M8.1 11.3L12 15.2L15.9 11.3" strokeWidth={1.85} />
    </IconSvg>
  );
};

/** Enviar arquivo da bandeja de papel */
export const Upload: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M4.2 15.4V18C4.2 19.4 5.3 20.5 6.7 20.5H17.3C18.7 20.5 19.8 19.4 19.8 18V15.4"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M12 15.2V4" strokeWidth={1.85} />
      <path d="M8.1 7.8L12 3.9L15.9 7.8" strokeWidth={1.85} />
    </IconSvg>
  );
};

/** Disquete/ficha arquivada com selo superior */
export const Save: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M5.4 3.8H16.4L20.2 7.6V18.6C20.2 19.7 19.3 20.6 18.2 20.6H5.4C4.3 20.6 3.4 19.7 3.4 18.6V5.8C3.4 4.7 4.3 3.8 5.4 3.8Z"
        fill="currentColor"
        fillOpacity={t}
      />
      <path d="M8 3.8V8.6H15.2V3.8" />
      <rect x="7.4" y="13.2" width="9.2" height="7.4" rx="1.2" fill="currentColor" fillOpacity={0.22} />
    </IconSvg>
  );
};

/** Play editorial com cantos suaves */
export const Play: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <path
        d="M7.2 5.4C7.2 4.3 8.4 3.6 9.3 4.2L18.8 10.6C19.6 11.1 19.6 12.3 18.8 12.9L9.3 19.3C8.4 19.9 7.2 19.2 7.2 18.1V5.4Z"
        fill="currentColor"
        fillOpacity={t + 0.14}
      />
    </IconSvg>
  );
};

/** Duas barras de pausa em pílula */
export const Pause: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <rect x="6" y="4.4" width="4.4" height="15.2" rx="1.8" fill="currentColor" fillOpacity={t + 0.14} />
      <rect x="13.6" y="4.4" width="4.4" height="15.2" rx="1.8" fill="currentColor" fillOpacity={t + 0.14} />
    </IconSvg>
  );
};

/** Voltar/reiniciar marcador */
export const RotateCcw: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M4.2 12A7.8 7.8 0 1 0 6.5 6.4L4.2 8.8" strokeWidth={1.75} />
    <path d="M4.2 4.2V8.8H8.8" strokeWidth={1.75} />
  </IconSvg>
);

/** Sincronizar / atualizar ciclo */
export const RefreshCw: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M19.6 12A7.6 7.6 0 0 1 6.7 17.5" strokeWidth={1.7} />
    <path d="M4.4 12A7.6 7.6 0 0 1 17.3 6.5" strokeWidth={1.7} />
    <path d="M17.3 3.2V6.6H13.9" strokeWidth={1.7} />
    <path d="M6.7 20.8V17.4H10.1" strokeWidth={1.7} />
  </IconSvg>
);

/** Anel celeste giratório com estrela-guia (compatível com .spin) */
export const Loader2: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <circle cx="12" cy="12" r="8.2" strokeOpacity={0.22} />
    <path d="M12 3.8A8.2 8.2 0 0 1 20.2 12" strokeWidth={1.95} />
    <circle cx="12" cy="3.8" r="1.45" fill="currentColor" stroke="none" />
  </IconSvg>
);

/** Expandir visualização */
export const Maximize2: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M14.2 4.2H19.8V9.8" strokeWidth={1.75} />
    <path d="M19.8 4.2L13.6 10.4" strokeWidth={1.75} />
    <path d="M9.8 19.8H4.2V14.2" strokeWidth={1.75} />
    <path d="M4.2 19.8L10.4 13.6" strokeWidth={1.75} />
  </IconSvg>
);

/** Recolher visualização */
export const Minimize2: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M4.4 10H10V4.4" strokeWidth={1.75} />
    <path d="M10 10L4 4" strokeWidth={1.75} />
    <path d="M19.6 14H14V19.6" strokeWidth={1.75} />
    <path d="M14 14L20 20" strokeWidth={1.75} />
  </IconSvg>
);

/** Seta suave para cima */
export const ArrowUp: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M12 19.2V4.8" strokeWidth={1.85} />
    <path d="M6.8 10L12 4.8L17.2 10" strokeWidth={1.85} />
  </IconSvg>
);

/** Seta suave para baixo */
export const ArrowDown: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M12 4.8V19.2" strokeWidth={1.85} />
    <path d="M6.8 14L12 19.2L17.2 14" strokeWidth={1.85} />
  </IconSvg>
);

/** Chevron editorial fino */
export const ChevronRight: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M9.2 5.6L15.6 12L9.2 18.4" strokeWidth={1.85} />
  </IconSvg>
);

/** Tique orgânico à mão livre */
export const Check: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M4.8 12.6L9.8 17.6L19.4 6.6" strokeWidth={2} />
  </IconSvg>
);

/** Selo circular com tique duotone */
export const CheckCircle2: React.FC<MariposaIconProps> = ({ active, duotone = true, ...props }) => {
  const t = toneOpacity(active, duotone);
  return (
    <IconSvg active={active} duotone={duotone} {...props}>
      <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity={t + 0.06} />
      <path d="M8.3 12.2L10.9 14.8L15.9 9.2" strokeWidth={1.9} />
    </IconSvg>
  );
};

/** Sinal de adição editorial */
export const Plus: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M12 5V19" strokeWidth={1.9} />
    <path d="M5 12H19" strokeWidth={1.9} />
  </IconSvg>
);

/** Fechar suave */
export const X: React.FC<MariposaIconProps> = (props) => (
  <IconSvg {...props}>
    <path d="M6 6L18 18" strokeWidth={1.85} />
    <path d="M18 6L6 18" strokeWidth={1.85} />
  </IconSvg>
);
