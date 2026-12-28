import {
  buildMatchHash,
  normalizeIsbn,
  pickFallbackBookStyle,
} from '@mariposa/shared';
import type { BookSearchResult } from '@mariposa/shared';

interface BrasilApiIsbnResponse {
  isbn?: string;
  title?: string;
  subtitle?: string;
  authors?: string[];
  publisher?: string;
  synopsis?: string;
  year?: number;
  page_count?: number;
  subjects?: string[];
  cover_url?: string;
}

interface GoogleBooksResponse {
  items?: Array<{
    id?: string;
    volumeInfo?: {
      title?: string;
      subtitle?: string;
      authors?: string[];
      publisher?: string;
      publishedDate?: string;
      description?: string;
      pageCount?: number;
      categories?: string[];
      industryIdentifiers?: Array<{ type?: string; identifier?: string }>;
      imageLinks?: {
        thumbnail?: string;
        smallThumbnail?: string;
        small?: string;
        medium?: string;
        large?: string;
      };
    };
  }>;
}

interface OpenLibrarySearchResponse {
  docs?: Array<{
    key?: string;
    title?: string;
    author_name?: string[];
    first_publish_year?: number;
    number_of_pages_median?: number;
    publisher?: string[];
    isbn?: string[];
    cover_i?: number;
    subject?: string[];
  }>;
}

interface AppleBooksResponse {
  results?: Array<{
    trackId?: number;
    trackName?: string;
    artistName?: string;
    description?: string;
    releaseDate?: string;
    genres?: string[];
    artworkUrl100?: string;
    artworkUrl60?: string;
  }>;
}

const REQUEST_TIMEOUT_MS = 5500;

export function cleanCatalogText(raw?: string): string {
  if (!raw) return '';
  return raw
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F-\u009F\uFFFD]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSpeculativeOpenLibraryCover(url?: string): boolean {
  return Boolean(url && url.includes('covers.openlibrary.org/b/isbn/'));
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MariposaReads/0.1 (book-tracker)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeGoogleCoverUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  let url = raw.trim().replace(/^http:\/\//i, 'https://');
  url = url.replace(/&edge=curl/gi, '');
  if (url.includes('books.google.com') && url.includes('zoom=1')) {
    url = url.replace('zoom=1', 'zoom=2');
  }
  return url;
}

function upgradeAppleCoverUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  return raw
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/\d+x\d+bb\.(jpg|jpeg|png)$/i, '/600x900bb.$1');
}

function extractYear(raw?: string): number {
  if (!raw) return new Date().getFullYear();
  const m = raw.match(/\d{4}/);
  return m ? Number(m[0]) : new Date().getFullYear();
}

function cleanSynopsis(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;|&#xa0;|&#160;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function mapAppleItem(
  item: NonNullable<AppleBooksResponse['results']>[number],
): BookSearchResult | null {
  const title = cleanCatalogText(item.trackName);
  if (!title) return null;
  const author = cleanCatalogText(item.artistName) || 'Autor desconhecido';
  const coverUrl = upgradeAppleCoverUrl(item.artworkUrl100 ?? item.artworkUrl60);
  const genres = (item.genres ?? [])
    .map((g) => cleanCatalogText(g))
    .filter((g) => g && g.toLowerCase() !== 'livros' && g.toLowerCase() !== 'books')
    .slice(0, 3);
  const style = pickFallbackBookStyle(`${title}:${author}`);

  return {
    id: `apple-${item.trackId ?? buildMatchHash(title, author)}`,
    title,
    author,
    pages: 260,
    year: extractYear(item.releaseDate),
    publisher: 'Editora não informada',
    synopsis: cleanSynopsis(item.description),
    coverUrl,
    genres,
    source: 'apple',
    externalId: item.trackId ? String(item.trackId) : undefined,
    ...style,
  };
}

function mapGoogleItem(item: NonNullable<GoogleBooksResponse['items']>[number]): BookSearchResult | null {
  const info = item.volumeInfo;
  if (!info?.title) return null;
  const rawTitle = info.subtitle ? `${info.title}: ${info.subtitle}` : info.title;
  const title = cleanCatalogText(rawTitle);
  if (!title) return null;
  const author = info.authors?.length
    ? cleanCatalogText(info.authors.join(', '))
    : 'Autor desconhecido';
  const ids = info.industryIdentifiers ?? [];
  const isbn13 = ids.find((i) => i.type === 'ISBN_13')?.identifier;
  const isbn10 = ids.find((i) => i.type === 'ISBN_10')?.identifier;
  const rawCover =
    info.imageLinks?.large ??
    info.imageLinks?.medium ??
    info.imageLinks?.small ??
    info.imageLinks?.thumbnail ??
    info.imageLinks?.smallThumbnail;
  const coverUrl = normalizeGoogleCoverUrl(rawCover);
  const style = pickFallbackBookStyle(`${title}:${author}`);

  return {
    id: `google-${item.id ?? isbn13 ?? buildMatchHash(title, author)}`,
    title,
    author,
    isbn13: isbn13 ? normalizeIsbn(isbn13) ?? undefined : undefined,
    isbn10: isbn10 ? normalizeIsbn(isbn10) ?? undefined : undefined,
    pages: info.pageCount && info.pageCount > 0 ? info.pageCount : 250,
    year: extractYear(info.publishedDate),
    publisher: cleanCatalogText(info.publisher) || 'Editora não informada',
    synopsis: cleanSynopsis(info.description),
    coverUrl,
    genres: (info.categories ?? []).slice(0, 3),
    source: 'google',
    externalId: item.id,
    ...style,
  };
}

function mapOpenLibraryDoc(doc: NonNullable<OpenLibrarySearchResponse['docs']>[number]): BookSearchResult | null {
  const title = cleanCatalogText(doc.title);
  if (!title) return null;
  const author = doc.author_name?.length
    ? cleanCatalogText(doc.author_name.slice(0, 2).join(', '))
    : 'Autor desconhecido';
  const isbn13 = doc.isbn?.find((i) => i.replace(/\D/g, '').length === 13);
  const isbn10 = doc.isbn?.find((i) => i.replace(/[^0-9Xx]/g, '').length === 10);
  // Só usa capa da Open Library quando cover_i existe de verdade (evita URLs /b/isbn/ que retornam 404)
  const coverUrl = doc.cover_i
    ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg?default=false`
    : undefined;
  const style = pickFallbackBookStyle(`${title}:${author}`);

  return {
    id: `ol-${(doc.key ?? title).replace(/[^a-zA-Z0-9_-]/g, '')}`,
    title,
    author,
    isbn13: isbn13 ? normalizeIsbn(isbn13) ?? undefined : undefined,
    isbn10: isbn10 ? normalizeIsbn(isbn10) ?? undefined : undefined,
    pages: doc.number_of_pages_median && doc.number_of_pages_median > 0 ? doc.number_of_pages_median : 260,
    year: doc.first_publish_year ?? new Date().getFullYear(),
    publisher: cleanCatalogText(doc.publisher?.[0]) || 'Editora não informada',
    synopsis: '',
    coverUrl,
    genres: (doc.subject ?? []).slice(0, 3),
    source: 'openlibrary',
    externalId: doc.key,
    ...style,
  };
}

async function fetchAppleBooks(query: string, limit = 10): Promise<BookSearchResult[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    query,
  )}&media=ebook&country=br&limit=${limit}`;
  const data = await fetchJsonWithTimeout<AppleBooksResponse>(url);
  if (!data?.results) return [];
  return data.results
    .map(mapAppleItem)
    .filter((item): item is BookSearchResult => item !== null);
}

async function fetchGoogleBooks(query: string, maxResults = 12): Promise<BookSearchResult[]> {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY?.trim();
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
    query,
  )}&langRestrict=pt&printType=books&maxResults=${maxResults}${keyParam}`;
  const data = await fetchJsonWithTimeout<GoogleBooksResponse>(url);
  if (!data?.items) return [];
  return data.items
    .map(mapGoogleItem)
    .filter((item): item is BookSearchResult => item !== null);
}

async function fetchOpenLibrarySearch(query: string, limit = 8): Promise<BookSearchResult[]> {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    query,
  )}&limit=${limit}&fields=key,title,author_name,first_publish_year,number_of_pages_median,publisher,isbn,cover_i,subject`;
  const data = await fetchJsonWithTimeout<OpenLibrarySearchResponse>(url);
  if (!data?.docs) return [];
  return data.docs
    .map(mapOpenLibraryDoc)
    .filter((item): item is BookSearchResult => item !== null);
}

export async function lookupBookByIsbn(rawIsbn: string): Promise<BookSearchResult | null> {
  const isbn = normalizeIsbn(rawIsbn);
  if (!isbn) return null;

  const [brasilData, googleItems] = await Promise.all([
    fetchJsonWithTimeout<BrasilApiIsbnResponse>(
      `https://brasilapi.com.br/api/isbn/v1/${encodeURIComponent(isbn)}`,
    ),
    fetchGoogleBooks(`isbn:${isbn}`, 3),
  ]);

  const googleMatch = googleItems[0] ?? null;

  if (!brasilData?.title && !googleMatch) {
    // Fallback Open Library por ISBN
    const olItems = await fetchOpenLibrarySearch(`isbn:${isbn}`, 2);
    const olMatch = olItems[0] ?? null;
    if (!olMatch) return null;
    if (!olMatch.coverUrl || isSpeculativeOpenLibraryCover(olMatch.coverUrl)) {
      const appleItems = await fetchAppleBooks(`${olMatch.title} ${olMatch.author}`, 3);
      const appleCover = appleItems.find((a) => Boolean(a.coverUrl))?.coverUrl;
      if (appleCover) olMatch.coverUrl = appleCover;
    }
    return olMatch;
  }

  const title = cleanCatalogText(
    brasilData?.title
      ? brasilData.subtitle
        ? `${brasilData.title}: ${brasilData.subtitle}`
        : brasilData.title
      : googleMatch?.title ?? 'Sem título',
  );

  const author = cleanCatalogText(
    brasilData?.authors?.length
      ? brasilData.authors.join(', ')
      : googleMatch?.author ?? 'Autor desconhecido',
  );

  let coverUrl =
    brasilData?.cover_url?.replace(/^http:\/\//i, 'https://') ??
    googleMatch?.coverUrl;

  if (!coverUrl || isSpeculativeOpenLibraryCover(coverUrl)) {
    const appleItems = await fetchAppleBooks(`${title} ${author}`, 3);
    const appleCover = appleItems.find((a) => Boolean(a.coverUrl))?.coverUrl;
    if (appleCover) coverUrl = appleCover;
  }

  const style = pickFallbackBookStyle(`${title}:${author}`);

  return {
    id: `isbn-${isbn}`,
    title,
    author,
    isbn13: isbn.length === 13 ? isbn : googleMatch?.isbn13,
    isbn10: isbn.length === 10 ? isbn : googleMatch?.isbn10,
    pages: brasilData?.page_count || googleMatch?.pages || 250,
    year: brasilData?.year || googleMatch?.year || new Date().getFullYear(),
    publisher: cleanCatalogText(brasilData?.publisher) || googleMatch?.publisher || 'Editora brasileira',
    synopsis: cleanSynopsis(brasilData?.synopsis) || googleMatch?.synopsis || '',
    coverUrl,
    genres: brasilData?.subjects?.length
      ? brasilData.subjects.slice(0, 3)
      : googleMatch?.genres ?? [],
    source: brasilData?.title && googleMatch ? 'hybrid' : brasilData?.title ? 'brasilapi' : 'google',
    externalId: isbn,
    ...style,
  };
}

function pickBetterCover(current?: string, candidate?: string): string | undefined {
  if (!current) return candidate;
  if (!candidate) return current;
  if (isSpeculativeOpenLibraryCover(current) && !isSpeculativeOpenLibraryCover(candidate)) {
    return candidate;
  }
  return current;
}

function deduplicateBooks(items: BookSearchResult[]): BookSearchResult[] {
  const byIsbn = new Map<string, BookSearchResult>();
  const byHash = new Map<string, BookSearchResult>();
  const output: BookSearchResult[] = [];

  for (const item of items) {
    const hash = buildMatchHash(item.title, item.author);
    const existing = (item.isbn13 ? byIsbn.get(item.isbn13) : undefined) ?? byHash.get(hash);

    if (existing) {
      existing.coverUrl = pickBetterCover(existing.coverUrl, item.coverUrl);
      if (!existing.synopsis && item.synopsis) existing.synopsis = item.synopsis;
      if (!existing.isbn13 && item.isbn13) existing.isbn13 = item.isbn13;
      if (!existing.isbn10 && item.isbn10) existing.isbn10 = item.isbn10;
      if (existing.pages <= 260 && item.pages > 260) existing.pages = item.pages;
      if (existing.publisher === 'Editora não informada' && item.publisher !== 'Editora não informada') {
        existing.publisher = item.publisher;
      }
      if ((!existing.genres || existing.genres.length === 0) && item.genres?.length) {
        existing.genres = item.genres;
      }
      if (item.isbn13) byIsbn.set(item.isbn13, existing);
      continue;
    }

    const cloned: BookSearchResult = { ...item };
    if (cloned.isbn13) byIsbn.set(cloned.isbn13, cloned);
    byHash.set(hash, cloned);
    output.push(cloned);
  }

  return output;
}

export async function searchBooksOnline(rawQuery: string): Promise<BookSearchResult[]> {
  const query = rawQuery.trim();
  if (!query) return [];

  const isbn = normalizeIsbn(query);
  if (isbn) {
    const found = await lookupBookByIsbn(isbn);
    return found ? [found] : [];
  }

  const [appleResults, googleResults] = await Promise.all([
    fetchAppleBooks(query, 10),
    fetchGoogleBooks(query, 10),
  ]);

  let combined = [...appleResults, ...googleResults];

  if (combined.length < 4) {
    const olResults = await fetchOpenLibrarySearch(query, 6);
    combined = [...combined, ...olResults];
  }

  return deduplicateBooks(combined)
    .sort((a, b) => {
      const aHas = a.coverUrl && !isSpeculativeOpenLibraryCover(a.coverUrl) ? 1 : 0;
      const bHas = b.coverUrl && !isSpeculativeOpenLibraryCover(b.coverUrl) ? 1 : 0;
      return bHas - aHas;
    })
    .slice(0, 16);
}
