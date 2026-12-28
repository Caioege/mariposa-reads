import type {
  BookFormat,
  CoverMotif,
  ImportPreviewRow,
  ImportSource,
  KindleClippingGroup,
  ReadingStatus,
  UserBook,
} from './types';

function cleanIsbn(raw?: string): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^0-9Xx]/g, '').toUpperCase();
  if (digits.length === 13 || digits.length === 10) return digits;
  return undefined;
}

function normalizeDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  // Suporta YYYY/MM/DD ou YYYY-MM-DD
  const match = trimmed.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!match) return undefined;
  const [, year, month, day] = match;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function parseRating(raw?: string): number | null {
  if (!raw) return null;
  const value = parseFloat(raw.replace(',', '.').trim());
  if (!Number.isFinite(value) || value <= 0) return null;
  const clamped = Math.min(5, Math.max(0.5, value));
  return Math.round(clamped * 2) / 2;
}

function mapStatus(raw?: string): ReadingStatus {
  const val = (raw ?? '').toLowerCase().trim();
  if (val === 'read' || val === 'lido') return 'read';
  if (val === 'currently-reading' || val === 'reading' || val === 'lendo') return 'reading';
  if (val === 'did-not-finish' || val === 'dnf' || val === 'abandonei' || val === 'larguei') {
    return 'dnf';
  }
  return 'want_to_read';
}

function mapFormat(raw?: string): BookFormat {
  const val = (raw ?? '').toLowerCase();
  if (val.includes('kindle') || val.includes('ebook') || val.includes('digital')) return 'ebook';
  if (val.includes('audio')) return 'audiobook';
  return 'physical';
}

/**
 * Parser CSV RFC-4180 leve que lida corretamente com aspas, vírgulas internas
 * e quebras de linha dentro de resenhas.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field.trim());
      field = '';
    } else if (char === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

export function detectImportSource(headers: string[]): ImportSource {
  const lower = headers.map((h) => h.toLowerCase());
  if (lower.includes('exclusive shelf') || lower.includes('my rating')) return 'goodreads';
  if (lower.includes('isbn/uid') || lower.includes('read status')) return 'storygraph';
  if (lower.includes('estante') || lower.includes('titulo') || lower.includes('título')) {
    return 'skoob';
  }
  return 'generic';
}

export function parseBookImportCsv(csvText: string): {
  source: ImportSource;
  rows: ImportPreviewRow[];
} {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return { source: 'generic', rows: [] };
  }

  const headers = matrix[0];
  const headerIndex = new Map<string, number>();
  headers.forEach((h, idx) => headerIndex.set(h.toLowerCase().trim(), idx));

  const get = (row: string[], ...candidates: string[]): string => {
    for (const key of candidates) {
      const idx = headerIndex.get(key.toLowerCase());
      if (idx !== undefined && row[idx] !== undefined) return row[idx];
    }
    return '';
  };

  const source = detectImportSource(headers);
  const rows: ImportPreviewRow[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const rawRow = matrix[i];
    const title = get(rawRow, 'Title', 'Título', 'Titulo');
    if (!title) continue;

    const author =
      get(rawRow, 'Author', 'Authors', 'Autor', 'Autores') || 'Autor desconhecido';
    const isbn13 = cleanIsbn(get(rawRow, 'ISBN13', 'ISBN/UID', 'ISBN'));
    const pagesRaw = parseInt(get(rawRow, 'Number of Pages', 'Páginas', 'Paginas', 'Pages'), 10);
    const status = mapStatus(get(rawRow, 'Exclusive Shelf', 'Read Status', 'Estante', 'Status'));
    const format = mapFormat(get(rawRow, 'Binding', 'Format', 'Formato'));
    const rating = parseRating(get(rawRow, 'My Rating', 'Star Rating', 'Nota', 'Rating'));
    const finishedAt = normalizeDate(
      get(rawRow, 'Date Read', 'Last Date Read', 'Data Leitura', 'Finished At'),
    );
    const review = get(rawRow, 'My Review', 'Review', 'Resenha') || undefined;
    const shelvesRaw = get(rawRow, 'Bookshelves', 'Tags', 'Prateleiras');
    const shelves = shelvesRaw
      ? shelvesRaw
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter((s) => s && !['read', 'to-read', 'currently-reading'].includes(s.toLowerCase()))
      : [];
    const readCountRaw = parseInt(get(rawRow, 'Read Count', 'Leituras'), 10);
    const readCount = Number.isFinite(readCountRaw) && readCountRaw > 0
      ? readCountRaw
      : status === 'read'
        ? 1
        : 0;

    rows.push({
      tempId: `imp-${i}-${title.slice(0, 12).replace(/\W+/g, '')}`,
      source,
      title,
      author,
      isbn13,
      pages: Number.isFinite(pagesRaw) && pagesRaw > 0 ? pagesRaw : undefined,
      status,
      format,
      rating,
      finishedAt,
      shelves,
      review,
      readCount,
    });
  }

  return { source, rows };
}

const IMPORT_PALETTES = [
  { spine: '#2D4A53', accent: '#E6B873', secondary: '#1B2E36', text: '#F5EFE6' },
  { spine: '#6E3B4B', accent: '#F2C185', secondary: '#45222E', text: '#FAF2EB' },
  { spine: '#3B4268', accent: '#C8B6FF', secondary: '#242945', text: '#F5F2FF' },
  { spine: '#4B5E42', accent: '#E2D39C', secondary: '#2E3B28', text: '#F6F4EA' },
  { spine: '#7A4930', accent: '#F4C98E', secondary: '#4C2B1B', text: '#FDF4EA' },
];

const MOTIFS: CoverMotif[] = ['sunburst', 'waves', 'moon', 'arch', 'botanical', 'diamond', 'horizon'];

export function importedRowToUserBook(row: ImportPreviewRow, index: number): UserBook {
  const palette = IMPORT_PALETTES[index % IMPORT_PALETTES.length];
  const pages = row.pages ?? 280;
  const id = `imported-${Date.now()}-${index}`;

  return {
    id,
    bookId: `book-${id}`,
    book: {
      id: `book-${id}`,
      title: row.title,
      author: row.author,
      pages,
      year: row.finishedAt ? Number(row.finishedAt.slice(0, 4)) : 2024,
      publisher: 'Importado via CSV',
      isbn13: row.isbn13,
      genres: row.shelves.length > 0 ? row.shelves.slice(0, 2) : ['Importado'],
      synopsis: `Livro importado de ${row.source.toUpperCase()}. Você pode enriquecer sinopse e capa pela busca ISBN assim que conectar a API.`,
      spineColor: palette.spine,
      spineAccent: palette.accent,
      spineTextColor: palette.text,
      coverSecondary: palette.secondary,
      coverMotif: MOTIFS[index % MOTIFS.length],
    },
    status: row.status,
    format: row.format,
    currentPage: row.status === 'read' ? pages : 0,
    rating: row.rating,
    readCount: row.readCount,
    isFavorite: (row.rating ?? 0) >= 5,
    customShelves: row.shelves,
    moods: ['Importado'],
    finishedAt: row.finishedAt,
    review: row.review,
    notes: [],
  };
}

export const SAMPLE_GOODREADS_CSV = `Title,Author,ISBN13,Number of Pages,Exclusive Shelf,My Rating,Date Read,Bookshelves,Binding,My Review,Read Count
O Sol é Para Todos,Harper Lee,="9788503009492",349,read,5,2026/02/14,"classicos, favoritos",Paperback,"Leitura necessária e emocionante do começo ao fim.",1
A Vegetariana,Han Kang,="9786555873207",176,read,4.5,2026/03/28,"contemporaneo",Paperback,"Inquietante, curto e impossível de esquecer.",1
Noites Brancas,Fiódor Dostoiévski,="9788573263978",96,want_to_read,0,,"classicos, ler-a-dois",Kindle Edition,,0
`;

export const SKOOB_ASSISTANT_SNIPPET = `// Execute no Console (F12) logado na sua estante do Skoob
// O Mariposa nunca pede sua senha — gera um CSV local para você importar.
const rows = [...document.querySelectorAll('.livro-card')].map(el => ({
  Title: el.querySelector('.title')?.textContent?.trim() || '',
  Author: el.querySelector('.author')?.textContent?.trim() || '',
  Status: el.dataset.status || 'read',
  Rating: el.dataset.rating || ''
}));
console.table(rows);
// Em seguida salve como CSV e faça upload na aba Importar.`;

/**
 * Parser do arquivo My Clippings.txt exportado pelo Kindle (PT/EN).
 */
export function parseKindleClippings(rawText: string): KindleClippingGroup[] {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const blocks = cleaned
    .split(/={5,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const grouped = new Map<string, KindleClippingGroup>();

  for (const block of blocks) {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length < 3) continue;

    const header = lines[0];
    const meta = lines[1];
    const text = lines.slice(2).join(' ').trim();
    if (!text) continue;

    // Formato típico: "Torto Arado (Itamar Vieira Junior)"
    const titleAuthorMatch = header.match(/^(.*)\(([^()]+)\)\s*$/);
    const title = (titleAuthorMatch ? titleAuthorMatch[1] : header).trim();
    const author = (titleAuthorMatch ? titleAuthorMatch[2] : 'Autor desconhecido').trim();
    if (!title) continue;

    // Página em português ("página 141") ou inglês ("page 141")
    const pageMatch = meta.match(/(?:p[áa]gina|page)\s+(\d+)/i);
    const page = pageMatch ? Number(pageMatch[1]) : undefined;

    const key = `${title.toLowerCase()}::${author.toLowerCase()}`;
    let group = grouped.get(key);
    if (!group) {
      group = { title, author, clippings: [] };
      grouped.set(key, group);
    }

    if (!group.clippings.some((c) => c.text === text)) {
      group.clippings.push({
        text,
        page,
        date: new Date().toISOString().slice(0, 10),
      });
    }
  }

  return Array.from(grouped.values());
}

export const SAMPLE_KINDLE_CLIPPINGS = `Torto Arado (Itamar Vieira Junior)
- Seu destaque na página 141 | posição 2104-2110 | Adicionado: domingo, 20 de dezembro de 2026 22:14:09

É preciso que se saiba que a terra é mais antiga que os homens e que as cercas.
==========
Duna (Frank Herbert)
- Seu destaque na página 48 | posição 712-719 | Adicionado: segunda-feira, 21 de dezembro de 2026 23:02:11

Não devo ter medo. O medo é o assassino da mente.
==========
A Hora da Estrela (Clarice Lispector)
- Your Highlight on page 63 | location 910-914 | Added on Tuesday, December 22, 2026 21:44:00

Todo mundo tem uma hora da estrela.
==========`;
