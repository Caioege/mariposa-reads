import type React from 'react';
import type { MariposaIconProps } from './IconBase';
import {
  BookOpen,
  Flame,
  HeartHandshake,
  Home,
  Library,
  Moon,
  Quote,
  Search,
  Star,
  Sun,
  Timer,
} from './literaryIcons';
import { AlertTriangle } from './interfaceIcons';

export { IconSvg, toneOpacity, hasSolidFill, type MariposaIconProps } from './IconBase';
export * from './literaryIcons';
export * from './interfaceIcons';

export interface ShowcaseIconEntry {
  name: string;
  label: string;
  Icon: React.FC<MariposaIconProps>;
}

export const MARIPOSA_ICON_SHOWCASE: ShowcaseIconEntry[] = [
  { name: 'Home', label: 'Início', Icon: Home },
  { name: 'Flame', label: 'Abajur', Icon: Flame },
  { name: 'Search', label: 'Explorar', Icon: Search },
  { name: 'Library', label: 'Estante', Icon: Library },
  { name: 'BookOpen', label: 'Livro', Icon: BookOpen },
  { name: 'Timer', label: 'Ampulheta', Icon: Timer },
  { name: 'Quote', label: 'Citação', Icon: Quote },
  { name: 'HeartHandshake', label: 'Ler a Dois', Icon: HeartHandshake },
  { name: 'Star', label: 'Estrela', Icon: Star },
  { name: 'AlertTriangle', label: 'Spoiler', Icon: AlertTriangle },
  { name: 'Moon', label: 'Noite', Icon: Moon },
  { name: 'Sun', label: 'Dia', Icon: Sun },
];
