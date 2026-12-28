import type { CoverMotif, UserBook } from './types';

export interface FallbackBookStyle {
  spineColor: string;
  spineAccent: string;
  spineTextColor: string;
  coverSecondary: string;
  coverMotif: CoverMotif;
}

const BOOK_PALETTES: Array<Omit<FallbackBookStyle, 'coverMotif'>> = [
  { spineColor: '#8B3A2B', spineAccent: '#F0B65E', spineTextColor: '#FAF0E6', coverSecondary: '#542016' },
  { spineColor: '#1E2D3D', spineAccent: '#D9B166', spineTextColor: '#F5EFE6', coverSecondary: '#111B26' },
  { spineColor: '#2B5B4B', spineAccent: '#F3C76B', spineTextColor: '#F7F3E9', coverSecondary: '#16382D' },
  { spineColor: '#4A315A', spineAccent: '#9EE0B5', spineTextColor: '#F6F0FA', coverSecondary: '#2B1B36' },
  { spineColor: '#2E6378', spineAccent: '#F2C185', spineTextColor: '#F3F7F8', coverSecondary: '#1B3B48' },
  { spineColor: '#B56E2C', spineAccent: '#FFE2A8', spineTextColor: '#FFF8EC', coverSecondary: '#6A3812' },
  { spineColor: '#6E3B4B', spineAccent: '#F2C185', spineTextColor: '#FAF2EB', coverSecondary: '#45222E' },
  { spineColor: '#3A2E47', spineAccent: '#E07157', spineTextColor: '#F5EFE6', coverSecondary: '#211929' },
  { spineColor: '#5B6250', spineAccent: '#EED6A4', spineTextColor: '#F7F5EE', coverSecondary: '#353A2E' },
  { spineColor: '#9E322D', spineAccent: '#F5EFE6', spineTextColor: '#FAF4EE', coverSecondary: '#581916' },
];

const MOTIFS: CoverMotif[] = [
  'sunburst',
  'waves',
  'moon',
  'arch',
  'grid',
  'botanical',
  'diamond',
  'horizon',
];

function hashText(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Remove traços/espaços e devolve um ISBN-10 ou ISBN-13 válido (ou null).
 */
export function normalizeIsbn(raw: string): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9Xx]/g, '').toUpperCase();
  if (cleaned.length === 13 && /^\d{13}$/.test(cleaned)) return cleaned;
  if (cleaned.length === 10 && /^\d{9}[\dX]$/.test(cleaned)) return cleaned;
  return null;
}

/**
 * Gera chave determinística para deduplicação entre APIs e CSVs.
 */
export function buildMatchHash(title: string, author: string): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  return `${norm(title)}::${norm(author)}`.slice(0, 190);
}

export function pickFallbackBookStyle(seed: string): FallbackBookStyle {
  const hash = hashText(seed || 'mariposa');
  const palette = BOOK_PALETTES[hash % BOOK_PALETTES.length];
  const motif = MOTIFS[(hash >>> 3) % MOTIFS.length];
  return { ...palette, coverMotif: motif };
}

export function darkenHex(hex: string, factor = 0.62): string {
  const match = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!match) return '#1B1726';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(match[1], 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(match[2], 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(match[3], 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function getContrastTextHex(hex: string): string {
  const match = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!match) return '#F5EFE6';
  const r = parseInt(match[1], 16);
  const g = parseInt(match[2], 16);
  const b = parseInt(match[3], 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#1E1A26' : '#F5EFE6';
}

function escapeCsvCell(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exporta a estante em formato CSV compatível com Goodreads / StoryGraph / planilhas.
 */
export function toGoodreadsCsv(books: UserBook[]): string {
  const headers = [
    'Title',
    'Author',
    'ISBN13',
    'Number of Pages',
    'Publisher',
    'Year Published',
    'Exclusive Shelf',
    'My Rating',
    'Date Read',
    'Bookshelves',
    'Binding',
    'My Review',
    'Read Count',
  ];

  const shelfMap: Record<UserBook['status'], string> = {
    read: 'read',
    reading: 'currently-reading',
    want_to_read: 'to-read',
    dnf: 'did-not-finish',
  };

  const bindingMap: Record<UserBook['format'], string> = {
    physical: 'Paperback',
    ebook: 'Kindle Edition',
    audiobook: 'Audiobook',
  };

  const lines = [headers.join(',')];

  for (const item of books) {
    const isbnFormatted = item.book.isbn13 ? `="${item.book.isbn13}"` : '';
    const dateRead = item.finishedAt ? item.finishedAt.replace(/-/g, '/') : '';
    lines.push(
      [
        item.book.title,
        item.book.author,
        isbnFormatted,
        item.book.pages,
        item.book.publisher,
        item.book.year,
        shelfMap[item.status],
        item.rating ?? 0,
        dateRead,
        item.customShelves.join(', '),
        bindingMap[item.format],
        item.review ?? '',
        item.readCount,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return lines.join('\r\n');
}
