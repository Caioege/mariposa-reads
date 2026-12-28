import React, { useEffect, useRef, useState } from 'react';
import { Download, Palette, Share2, Sparkles, X } from './icons';
import type { ShareCardFormat, ShareCardTheme, UserBook } from '@mariposa/shared';
import { getCoverProxyUrl } from '../lib/api';
import { useSheetGesture } from '../lib/useSheetGesture';

interface ShareCardStudioProps {
  books: UserBook[];
  handle: string;
  initialBookId?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

type StudioTheme = ShareCardTheme | 'custom';

interface ColorPreset {
  id: string;
  label: string;
  bg1: string;
  bg2: string;
  accent: string;
}

const COLOR_PRESETS: ColorPreset[] = [
  { id: 'burgundy', label: 'Borgonha', bg1: '#4A1724', bg2: '#1C0910', accent: '#F5B971' },
  { id: 'forest', label: 'Floresta', bg1: '#122C24', bg2: '#081411', accent: '#8CE0B3' },
  { id: 'cobalt', label: 'Cobalto', bg1: '#132347', bg2: '#091124', accent: '#8AB8FF' },
  { id: 'terracotta', label: 'Terracota', bg1: '#6E2E1D', bg2: '#2E120B', accent: '#FFD08A' },
  { id: 'amethyst', label: 'Ametista', bg1: '#2F1B4E', bg2: '#140B24', accent: '#D2B7FF' },
  { id: 'sand', label: 'Areia', bg1: '#F4ECE0', bg2: '#E4D4BE', accent: '#B55D30' },
];

const KICKER_OPTIONS: { id: string; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'FAVORITO DO ANO', label: 'Favorito' },
  { id: '5 ESTRELAS', label: '5 estrelas' },
  { id: 'RECOMENDO MUITO', label: 'Recomendo' },
  { id: 'SÓ +1 CAPÍTULO', label: '+1 capítulo' },
  { id: 'none', label: 'Sem selo' },
];

const FORMAT_DIMENSIONS: Record<ShareCardFormat, { w: number; h: number; label: string; hint: string }> = {
  story: { w: 1080, h: 1920, label: 'Story 9:16', hint: 'Instagram / Status' },
  feed: { w: 1080, h: 1350, label: 'Feed 4:5', hint: 'Post retrato' },
  x: { w: 1200, h: 675, label: 'X 16:9', hint: 'Twitter / Threads' },
};

const FORMAT_LABELS: Record<string, string> = {
  physical: 'Físico',
  ebook: 'E-book',
  audiobook: 'Audiobook',
};

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 20, g: 16, b: 29 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function blendIsLight(bg1: string, bg2: string): boolean {
  const c1 = hexToRgb(bg1);
  const c2 = hexToRgb(bg2);
  const lum = (0.299 * ((c1.r + c2.r) / 2) + 0.587 * ((c1.g + c2.g) / 2) + 0.114 * ((c1.b + c2.b) / 2)) / 255;
  return lum > 0.6;
}

function formatFinishDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const m = dateStr.match(/^(\d{4})-(\d{2})/);
  if (!m) return null;
  const monthIdx = Math.max(0, Math.min(11, Number(m[2]) - 1));
  return `${MONTH_SHORT[monthIdx]}/${m[1]}`;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:\s]+$/, '')}…`;
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawMothMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  accent: string,
  body: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#9B7EDE';
  ctx.beginPath();
  ctx.ellipse(-10, 12, 8, 12, 0.35, 0, Math.PI * 2);
  ctx.ellipse(10, 12, 8, 12, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.ellipse(-19, -2, 18, 11, -0.3, 0, Math.PI * 2);
  ctx.ellipse(19, -2, 18, 11, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body;
  drawRoundedRect(ctx, -3, -12, 6, 30, 3);
  ctx.fill();

  ctx.fillStyle = '#FFCA6B';
  ctx.beginPath();
  ctx.arc(0, -24, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

async function loadCoverImage(coverUrl?: string): Promise<HTMLImageElement | null> {
  const proxied = getCoverProxyUrl(coverUrl);
  if (!proxied) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timeout);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    img.src = proxied;
  });
}

export const ShareCardStudio: React.FC<ShareCardStudioProps> = ({
  books,
  handle,
  initialBookId,
  onClose,
  onToast,
}) => {
  const [selectedId, setSelectedId] = useState(initialBookId ?? books[0]?.id ?? '');
  const [format, setFormat] = useState<ShareCardFormat>('story');
  const [cardTheme, setCardTheme] = useState<StudioTheme>('midnight');
  const [customBg1, setCustomBg1] = useState(COLOR_PRESETS[0].bg1);
  const [customBg2, setCustomBg2] = useState(COLOR_PRESETS[0].bg2);
  const [customAccent, setCustomAccent] = useState(COLOR_PRESETS[0].accent);
  const [blurCoverBg, setBlurCoverBg] = useState(false);
  const [showFrame, setShowFrame] = useState(true);

  const [kickerMode, setKickerMode] = useState('auto');
  const [showRating, setShowRating] = useState(true);
  const [showQuote, setShowQuote] = useState(true);
  const [showProgress, setShowProgress] = useState(true);
  const [showMeta, setShowMeta] = useState(true);
  const [showMoods, setShowMoods] = useState(true);
  const [showHandle, setShowHandle] = useState(true);
  const gesture = useSheetGesture({ onClose, expandable: true });

  const userBook = books.find((b) => b.id === selectedId) ?? books[0];
  const [customQuote, setCustomQuote] = useState(
    () => userBook?.quote ?? userBook?.review ?? '',
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setCustomQuote(userBook?.quote ?? userBook?.review ?? '');
  }, [userBook?.id]);

  useEffect(() => {
    let active = true;
    const render = async () => {
      if (!canvasRef.current || !userBook) return;
      const [, coverImg] = await Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        loadCoverImage(userBook.book.coverUrl),
      ]);
      if (!active) return;

      const canvas = canvasRef.current;
      const { w, h } = FORMAT_DIMENSIONS[format];
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const book = userBook.book;
      const isHorizontal = format === 'x';

      const customIsLight = blendIsLight(customBg1, customBg2);
      const bookIsLight = blendIsLight(book.spineColor, book.coverSecondary);

      const palette =
        cardTheme === 'paper'
          ? {
              bg1: '#FAF6EE',
              bg2: '#EFE6D5',
              ink: '#1E1A26',
              muted: '#5C556B',
              accent: '#C87A19',
              card: 'rgba(255,255,255,0.72)',
              pillBg: 'rgba(30,26,38,0.08)',
              frame: 'rgba(30,26,38,0.12)',
              glow: 'rgba(200,122,25,0.16)',
              starEmpty: 'rgba(30,26,38,0.16)',
              isLight: true,
            }
          : cardTheme === 'book'
            ? {
                bg1: book.spineColor,
                bg2: book.coverSecondary,
                ink: bookIsLight ? '#1E1A26' : '#F5EFE6',
                muted: bookIsLight ? 'rgba(30,26,38,0.76)' : 'rgba(255,248,238,0.78)',
                accent: book.spineAccent,
                card: bookIsLight ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.22)',
                pillBg: bookIsLight ? 'rgba(30,26,38,0.1)' : 'rgba(255,255,255,0.14)',
                frame: bookIsLight ? 'rgba(30,26,38,0.14)' : 'rgba(245,239,230,0.16)',
                glow: 'rgba(255,220,160,0.22)',
                starEmpty: bookIsLight ? 'rgba(30,26,38,0.2)' : 'rgba(245,239,230,0.22)',
                isLight: bookIsLight,
              }
            : cardTheme === 'custom'
              ? {
                  bg1: customBg1,
                  bg2: customBg2,
                  ink: customIsLight ? '#1E1A26' : '#F5EFE6',
                  muted: customIsLight ? 'rgba(30,26,38,0.74)' : 'rgba(245,239,230,0.76)',
                  accent: customAccent,
                  card: customIsLight ? 'rgba(255,255,255,0.52)' : 'rgba(255,245,230,0.08)',
                  pillBg: customIsLight ? 'rgba(30,26,38,0.09)' : 'rgba(255,255,255,0.13)',
                  frame: customIsLight ? 'rgba(30,26,38,0.14)' : 'rgba(245,239,230,0.16)',
                  glow: `${customAccent}38`,
                  starEmpty: customIsLight ? 'rgba(30,26,38,0.18)' : 'rgba(245,239,230,0.2)',
                  isLight: customIsLight,
                }
              : {
                  bg1: '#14101D',
                  bg2: '#0B0910',
                  ink: '#F5EFE6',
                  muted: '#B5AEC2',
                  accent: '#F2A93B',
                  card: 'rgba(255,245,230,0.06)',
                  pillBg: 'rgba(255,245,230,0.09)',
                  frame: 'rgba(245,239,230,0.12)',
                  glow: 'rgba(242,169,59,0.24)',
                  starEmpty: 'rgba(245,239,230,0.18)',
                  isLight: false,
                };

      // Base gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, palette.bg1);
      bgGrad.addColorStop(1, palette.bg2);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Optional blurred cover backdrop
      if (blurCoverBg && coverImg && coverImg.naturalWidth > 0) {
        ctx.save();
        try {
          ctx.filter = 'blur(34px) saturate(1.25)';
        } catch {
          // fallback sem filtro
        }
        const imgRatio = coverImg.naturalWidth / coverImg.naturalHeight;
        const boxRatio = w / h;
        let dw = w * 1.18;
        let dh = h * 1.18;
        if (imgRatio > boxRatio) {
          dw = dh * imgRatio;
        } else {
          dh = dw / imgRatio;
        }
        ctx.globalAlpha = palette.isLight ? 0.24 : 0.42;
        ctx.drawImage(coverImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.filter = 'none';
        ctx.restore();

        // Scrim for legibility
        const scrim = ctx.createLinearGradient(0, 0, 0, h);
        const rgb = hexToRgb(palette.bg2);
        scrim.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},${palette.isLight ? 0.55 : 0.48})`);
        scrim.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},${palette.isLight ? 0.8 : 0.78})`);
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);
      }

      const halo = ctx.createRadialGradient(w * 0.5, h * 0.2, 40, w * 0.5, h * 0.2, w * 0.72);
      halo.addColorStop(0, palette.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      if (showFrame) {
        ctx.strokeStyle = palette.frame;
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, 42, 42, w - 84, h - 84, 34);
        ctx.stroke();
      }

      const drawBookCover = (cx: number, cy: number, cw: number, ch: number) => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.44)';
        ctx.shadowBlur = 46;
        ctx.shadowOffsetY = 22;
        ctx.fillStyle = book.coverSecondary;
        drawRoundedRect(ctx, cx, cy, cw, ch, 22);
        ctx.fill();
        ctx.restore();

        if (coverImg && coverImg.naturalWidth > 0) {
          ctx.save();
          drawRoundedRect(ctx, cx, cy, cw, ch, 22);
          ctx.clip();

          const imgRatio = coverImg.naturalWidth / coverImg.naturalHeight;
          const boxRatio = cw / ch;
          let sx = 0;
          let sy = 0;
          let sw = coverImg.naturalWidth;
          let sh = coverImg.naturalHeight;
          if (imgRatio > boxRatio) {
            sw = coverImg.naturalHeight * boxRatio;
            sx = (coverImg.naturalWidth - sw) / 2;
          } else {
            sh = coverImg.naturalWidth / boxRatio;
            sy = (coverImg.naturalHeight - sh) / 2;
          }
          ctx.drawImage(coverImg, sx, sy, sw, sh, cx, cy, cw, ch);

          const sheen = ctx.createLinearGradient(cx, cy, cx + 18, cy);
          sheen.addColorStop(0, 'rgba(255,255,255,0.24)');
          sheen.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sheen;
          ctx.fillRect(cx, cy, 18, ch);
          ctx.restore();
        } else {
          ctx.save();
          const cGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
          cGrad.addColorStop(0, book.spineColor);
          cGrad.addColorStop(1, book.coverSecondary);
          ctx.fillStyle = cGrad;
          drawRoundedRect(ctx, cx, cy, cw, ch, 22);
          ctx.fill();

          drawRoundedRect(ctx, cx, cy, cw, ch, 22);
          ctx.clip();
          ctx.fillStyle = book.spineAccent;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.arc(cx + cw * 0.5, cy + ch * 0.68, cw * 0.29, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.16;
          ctx.fillRect(cx, cy, 14, ch);
          ctx.restore();

          ctx.fillStyle = book.spineTextColor;
          ctx.textAlign = 'left';
          const cTitleSize = Math.round(cw * 0.115);
          ctx.font = `600 ${cTitleSize}px 'Fraunces', Georgia, serif`;
          const cLines = wrapText(ctx, book.title, cw - 68, 4);
          cLines.forEach((ln, i) => {
            ctx.fillText(ln, cx + 38, cy + 72 + i * (cTitleSize * 1.12));
          });

          ctx.font = `600 ${Math.round(cw * 0.056)}px 'Plus Jakarta Sans', sans-serif`;
          ctx.globalAlpha = 0.88;
          ctx.fillText(book.author.toUpperCase(), cx + 38, cy + ch - 40);
          ctx.globalAlpha = 1;
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, cx, cy, cw, ch, 22);
        ctx.stroke();
      };

      const drawPills = (
        tags: string[],
        centerX: number,
        topY: number,
        fontSize: number,
        align: 'center' | 'left',
      ): number => {
        if (tags.length === 0) return topY;
        ctx.font = `600 ${fontSize}px 'Plus Jakarta Sans', sans-serif`;
        const padX = Math.round(fontSize * 0.9);
        const pillH = Math.round(fontSize * 1.95);
        const gap = Math.round(fontSize * 0.55);
        const widths = tags.map((t) => Math.ceil(ctx.measureText(t).width) + padX * 2);
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1);
        let curX = align === 'center' ? centerX - totalW / 2 : centerX;

        tags.forEach((tag, idx) => {
          const pw = widths[idx];
          ctx.fillStyle = palette.pillBg;
          drawRoundedRect(ctx, curX, topY, pw, pillH, pillH / 2);
          ctx.fill();
          ctx.fillStyle = palette.ink;
          ctx.textAlign = 'center';
          ctx.fillText(tag, curX + pw / 2, topY + pillH * 0.67);
          curX += pw + gap;
        });

        return topY + pillH;
      };

      const resolvedKicker =
        kickerMode === 'none'
          ? ''
          : kickerMode === 'auto'
            ? userBook.status === 'reading'
              ? 'LENDO AGORA'
              : isHorizontal
                ? 'ACABEI DE LER'
                : 'LI NO MARIPOSA'
            : kickerMode;

      const quoteText = customQuote.trim();
      const formatLabel = FORMAT_LABELS[userBook.format] ?? 'Livro';
      const finishFormatted = formatFinishDate(userBook.finishedAt);
      const metaParts = [
        book.publisher,
        book.year ? String(book.year) : '',
        finishFormatted && userBook.status === 'read' ? `Lido em ${finishFormatted}` : formatLabel,
      ].filter(Boolean);
      const metaLine = metaParts.join(' · ');

      const moodTags = (userBook.moods?.length ? userBook.moods : book.genres ?? []).slice(0, 3);
      const pct = Math.min(100, Math.round((userBook.currentPage / Math.max(1, book.pages)) * 100));

      if (isHorizontal) {
        drawBookCover(88, 96, 316, 474);

        const tx = 454;
        const maxW = w - tx - 86;
        let cursorY = 128;

        if (resolvedKicker) {
          ctx.fillStyle = palette.accent;
          ctx.font = `700 21px 'Plus Jakarta Sans', sans-serif`;
          ctx.textAlign = 'left';
          ctx.fillText(resolvedKicker, tx, cursorY);
          cursorY += 62;
        } else {
          cursorY += 18;
        }

        ctx.fillStyle = palette.ink;
        ctx.font = `600 54px 'Fraunces', Georgia, serif`;
        const titleLines = wrapText(ctx, book.title, maxW, 2);
        titleLines.forEach((ln, idx) => ctx.fillText(ln, tx, cursorY + idx * 62));
        cursorY += titleLines.length * 62 - 6;

        ctx.fillStyle = palette.muted;
        ctx.font = `500 26px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(
          showMeta ? `${book.author} · ${metaLine}` : `${book.author} · ${book.pages} pág.`,
          tx,
          cursorY + 6,
        );
        cursorY += 44;

        if (showRating && userBook.rating) {
          for (let s = 1; s <= 5; s += 1) {
            const full = userBook.rating >= s;
            const half = !full && userBook.rating >= s - 0.5;
            const sx = tx + (s - 1) * 44 + 18;
            ctx.fillStyle = palette.starEmpty;
            drawStarShape(ctx, sx, cursorY + 8, 18, 8.2);
            ctx.fill();
            if (full || half) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(sx - 20, cursorY - 12, full ? 40 : 20, 40);
              ctx.clip();
              ctx.fillStyle = palette.accent;
              drawStarShape(ctx, sx, cursorY + 8, 18, 8.2);
              ctx.fill();
              ctx.restore();
            }
          }
          ctx.fillStyle = palette.ink;
          ctx.font = `600 22px 'JetBrains Mono', monospace`;
          ctx.textAlign = 'left';
          ctx.fillText(userBook.rating.toFixed(1), tx + 236, cursorY + 15);
          cursorY += 50;
        }

        if (showProgress) {
          if (userBook.status === 'reading') {
            const barW = Math.min(340, maxW);
            ctx.fillStyle = palette.pillBg;
            drawRoundedRect(ctx, tx, cursorY + 4, barW, 12, 6);
            ctx.fill();
            ctx.fillStyle = palette.accent;
            drawRoundedRect(ctx, tx, cursorY + 4, Math.max(12, (barW * pct) / 100), 12, 6);
            ctx.fill();
            ctx.fillStyle = palette.muted;
            ctx.font = `600 20px 'JetBrains Mono', monospace`;
            ctx.textAlign = 'left';
            ctx.fillText(`${pct}% · pág. ${userBook.currentPage}/${book.pages}`, tx + barW + 16, cursorY + 17);
            cursorY += 42;
          } else {
            cursorY = drawPills([`${book.pages} páginas`, formatLabel], tx, cursorY, 19, 'left') + 18;
          }
        }

        if (showMoods && moodTags.length > 0 && cursorY < 430) {
          cursorY = drawPills(moodTags, tx, cursorY, 18, 'left') + 22;
        }

        if (showQuote && quoteText && cursorY < 500) {
          ctx.fillStyle = palette.muted;
          ctx.textAlign = 'left';
          ctx.font = `italic 500 24px 'Fraunces', Georgia, serif`;
          const maxLines = cursorY > 395 ? 2 : 3;
          const qLines = wrapText(ctx, `“${quoteText}”`, maxW, maxLines);
          qLines.forEach((ln, idx) => ctx.fillText(ln, tx, cursorY + 16 + idx * 33));
        }

        drawMothMark(ctx, tx + 24, h - 98, 0.62, palette.accent, palette.ink);
        ctx.textAlign = 'left';
        ctx.fillStyle = palette.ink;
        ctx.font = `600 29px 'Fraunces', Georgia, serif`;
        ctx.fillText('mariposa', tx + 60, h - 88);
        if (showHandle) {
          ctx.fillStyle = palette.muted;
          ctx.font = `500 21px 'Plus Jakarta Sans', sans-serif`;
          ctx.textAlign = 'right';
          ctx.fillText(handle, w - 86, h - 88);
        }
      } else {
        const isStory = format === 'story';
        const dense = (showQuote && Boolean(quoteText)) && (showMoods && moodTags.length > 0) && showProgress;
        const coverW = isStory ? (dense ? 420 : 470) : dense ? 330 : 380;
        const coverH = Math.round(coverW * 1.5);
        const coverY = isStory ? (resolvedKicker ? 232 : 168) : resolvedKicker ? 156 : 112;

        ctx.textAlign = 'center';
        if (resolvedKicker) {
          ctx.fillStyle = palette.accent;
          ctx.font = `700 ${isStory ? 25 : 21}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillText(resolvedKicker, w / 2, isStory ? 158 : 112);
        }

        drawBookCover((w - coverW) / 2, coverY, coverW, coverH);
        ctx.textAlign = 'center';

        let y = coverY + coverH + (isStory ? 84 : 58);

        ctx.fillStyle = palette.ink;
        ctx.font = `600 ${isStory ? 62 : 50}px 'Fraunces', Georgia, serif`;
        const titleLines = wrapText(ctx, book.title, w - 160, 2);
        titleLines.forEach((ln, idx) => ctx.fillText(ln, w / 2, y + idx * (isStory ? 70 : 58)));
        y += titleLines.length * (isStory ? 70 : 58) + 4;

        ctx.fillStyle = palette.muted;
        ctx.font = `500 ${isStory ? 32 : 26}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(book.author, w / 2, y);
        y += isStory ? 44 : 34;

        if (showMeta && metaLine) {
          ctx.fillStyle = palette.muted;
          ctx.font = `500 ${isStory ? 22 : 19}px 'JetBrains Mono', monospace`;
          ctx.fillText(metaLine, w / 2, y);
          y += isStory ? 54 : 40;
        } else {
          y += isStory ? 24 : 14;
        }

        if (showRating && userBook.rating) {
          const gap = isStory ? 64 : 54;
          const totalW = gap * 4;
          const startX = w / 2 - totalW / 2;
          for (let s = 1; s <= 5; s += 1) {
            const full = userBook.rating >= s;
            const half = !full && userBook.rating >= s - 0.5;
            const sx = startX + (s - 1) * gap;
            ctx.fillStyle = palette.starEmpty;
            drawStarShape(ctx, sx, y, isStory ? 26 : 22, isStory ? 12 : 10);
            ctx.fill();
            if (full || half) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(sx - 28, y - 28, full ? 56 : 28, 56);
              ctx.clip();
              ctx.fillStyle = palette.accent;
              drawStarShape(ctx, sx, y, isStory ? 26 : 22, isStory ? 12 : 10);
              ctx.fill();
              ctx.restore();
            }
          }
          ctx.fillStyle = palette.ink;
          ctx.font = `600 ${isStory ? 24 : 20}px 'JetBrains Mono', monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(userBook.rating.toFixed(1), w / 2, y + (isStory ? 46 : 38));
          y += isStory ? 74 : 56;
        }

        if (showProgress) {
          if (userBook.status === 'reading') {
            const barW = isStory ? 500 : 420;
            const bx = (w - barW) / 2;
            ctx.fillStyle = palette.pillBg;
            drawRoundedRect(ctx, bx, y, barW, 14, 7);
            ctx.fill();
            ctx.fillStyle = palette.accent;
            drawRoundedRect(ctx, bx, y, Math.max(14, (barW * pct) / 100), 14, 7);
            ctx.fill();
            ctx.fillStyle = palette.muted;
            ctx.font = `600 ${isStory ? 22 : 18}px 'JetBrains Mono', monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(`${pct}% · pág. ${userBook.currentPage}/${book.pages}`, w / 2, y + (isStory ? 44 : 36));
            y += isStory ? 70 : 54;
          } else {
            y = drawPills(
              [`${book.pages} páginas`, formatLabel],
              w / 2,
              y - 6,
              isStory ? 22 : 18,
              'center',
            ) + (isStory ? 24 : 18);
          }
        }

        if (showMoods && moodTags.length > 0) {
          y = drawPills(moodTags, w / 2, y, isStory ? 21 : 17, 'center') + (isStory ? 34 : 24);
        }

        const footerY = h - (isStory ? 128 : 94);
        if (showQuote && quoteText && y + 90 < footerY - 36) {
          const boxW = w - 160;
          const boxX = 80;
          const maxQHeight = footerY - 48 - y;
          const lineH = isStory ? 46 : 36;
          const allowedLines = Math.max(1, Math.min(isStory ? 4 : 3, Math.floor((maxQHeight - 54) / lineH)));
          ctx.font = `italic 500 ${isStory ? 33 : 25}px 'Fraunces', Georgia, serif`;
          const qLines = wrapText(ctx, `“${quoteText}”`, boxW - 90, allowedLines);
          const boxH = qLines.length * lineH + 58;

          ctx.fillStyle = palette.card;
          drawRoundedRect(ctx, boxX, y, boxW, boxH, 28);
          ctx.fill();

          ctx.fillStyle = palette.ink;
          ctx.textAlign = 'center';
          qLines.forEach((ln, idx) => ctx.fillText(ln, w / 2, y + 48 + idx * lineH));
        }

        drawMothMark(ctx, w / 2 - 110, footerY - 8, 0.78, palette.accent, palette.ink);
        ctx.textAlign = 'left';
        ctx.fillStyle = palette.ink;
        ctx.font = `600 40px 'Fraunces', Georgia, serif`;
        ctx.fillText('mariposa', w / 2 - 64, footerY + 6);

        if (showHandle) {
          ctx.textAlign = 'center';
          ctx.fillStyle = palette.muted;
          ctx.font = `500 24px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillText(handle, w / 2, footerY + 48);
        }
      }
    };

    render();
    return () => {
      active = false;
    };
  }, [
    userBook,
    handle,
    format,
    cardTheme,
    customBg1,
    customBg2,
    customAccent,
    blurCoverBg,
    showFrame,
    kickerMode,
    showRating,
    showQuote,
    customQuote,
    showProgress,
    showMeta,
    showMoods,
    showHandle,
  ]);

  const handleDownload = () => {
    if (!canvasRef.current || !userBook) return;
    const url = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    const slug = userBook.book.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `mariposa-${slug}-${format}.png`;
    link.href = url;
    link.click();
    onToast('Card PNG salvo em alta resolução!');
  };

  const handleShare = async () => {
    if (!canvasRef.current || !userBook) return;
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `mariposa-${format}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${userBook.book.title} — Mariposa`,
            text: 'Meu card de leitura no Mariposa',
          });
          return;
        } catch {
          // cancelado
        }
      }
      handleDownload();
    });
  };

  const toggleChips: { key: string; label: string; active: boolean; toggle: () => void }[] = [
    { key: 'rating', label: 'Nota', active: showRating, toggle: () => setShowRating((v) => !v) },
    { key: 'quote', label: 'Citação', active: showQuote, toggle: () => setShowQuote((v) => !v) },
    { key: 'progress', label: 'Progresso', active: showProgress, toggle: () => setShowProgress((v) => !v) },
    { key: 'meta', label: 'Detalhes', active: showMeta, toggle: () => setShowMeta((v) => !v) },
    { key: 'moods', label: 'Clima/Gênero', active: showMoods, toggle: () => setShowMoods((v) => !v) },
    { key: 'handle', label: '@handle', active: showHandle, toggle: () => setShowHandle((v) => !v) },
    { key: 'blur', label: 'Fundo capa', active: blurCoverBg, toggle: () => setBlurCoverBg((v) => !v) },
    { key: 'frame', label: 'Moldura', active: showFrame, toggle: () => setShowFrame((v) => !v) },
  ];

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className={`sheet-panel sheet-expandable ${gesture.expanded ? 'expanded' : ''}`}
        style={gesture.sheetStyle}
        onClick={(e) => e.stopPropagation()}
        onScroll={gesture.onBodyScroll}
      >
        <div className="sheet-drag-zone" {...gesture.handleProps}>
          <div className="sheet-handle" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: 20, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Sparkles size={18} color="var(--accent-amber)" />
              Estúdio de Cards
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Personalize cores, detalhes e exporte em alta resolução
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 12,
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-elevated)',
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 10,
          }}
        >
          {books.map((item) => (
            <option key={item.id} value={item.id}>
              {item.book.title} — {item.book.author}
            </option>
          ))}
        </select>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
          {(Object.keys(FORMAT_DIMENSIONS) as ShareCardFormat[]).map((key) => {
            const active = format === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFormat(key)}
                style={{
                  border: `1px solid ${active ? 'transparent' : 'var(--border-subtle)'}`,
                  background: active ? 'var(--accent-amber)' : 'var(--bg-elevated)',
                  color: active ? 'var(--accent-amber-contrast)' : 'var(--text-primary)',
                  borderRadius: 12,
                  padding: '8px 6px',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {FORMAT_DIMENSIONS[key].label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 12,
            borderRadius: 18,
            background: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            marginBottom: 12,
            minHeight: 250,
          }}
        >
          <canvas
            ref={canvasRef}
            style={{
              maxWidth: '100%',
              maxHeight: format === 'x' ? 205 : 320,
              borderRadius: 12,
              boxShadow: '0 14px 32px rgba(0,0,0,0.42)',
            }}
          />
        </div>

        {/* Tema e Cores */}
        <div className="studio-section-label">
          <Palette size={13} color="var(--accent-amber)" />
          <span>Cores do cartão</span>
        </div>
        <div className="chip-row" style={{ marginBottom: 10 }}>
          {(
            [
              { id: 'midnight', label: 'Meia-Noite' },
              { id: 'paper', label: 'Papel' },
              { id: 'book', label: 'Cor do livro' },
              { id: 'custom', label: 'Personalizado' },
            ] as { id: StudioTheme; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCardTheme(t.id)}
              className={`chip ${cardTheme === t.id ? 'active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {cardTheme === 'custom' && (
          <div className="studio-custom-box">
            <div className="studio-swatch-row">
              {COLOR_PRESETS.map((preset) => {
                const active =
                  customBg1.toLowerCase() === preset.bg1.toLowerCase() &&
                  customBg2.toLowerCase() === preset.bg2.toLowerCase() &&
                  customAccent.toLowerCase() === preset.accent.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`studio-swatch-btn ${active ? 'active' : ''}`}
                    style={{
                      background: `linear-gradient(135deg, ${preset.bg1} 0%, ${preset.bg2} 100%)`,
                    }}
                    title={preset.label}
                    aria-label={`Paleta ${preset.label}`}
                    onClick={() => {
                      setCustomBg1(preset.bg1);
                      setCustomBg2(preset.bg2);
                      setCustomAccent(preset.accent);
                    }}
                  >
                    <span style={{ background: preset.accent }} />
                  </button>
                );
              })}
            </div>

            <div className="studio-color-grid">
              <label className="studio-color-field">
                <span>Fundo 1</span>
                <input
                  type="color"
                  value={customBg1}
                  onChange={(e) => setCustomBg1(e.target.value)}
                  className="studio-color-input"
                />
              </label>
              <label className="studio-color-field">
                <span>Fundo 2</span>
                <input
                  type="color"
                  value={customBg2}
                  onChange={(e) => setCustomBg2(e.target.value)}
                  className="studio-color-input"
                />
              </label>
              <label className="studio-color-field">
                <span>Destaque</span>
                <input
                  type="color"
                  value={customAccent}
                  onChange={(e) => setCustomAccent(e.target.value)}
                  className="studio-color-input"
                />
              </label>
            </div>
          </div>
        )}

        {/* Selo do topo */}
        <div className="studio-section-label">
          <span>Selo superior</span>
        </div>
        <div className="chip-row" style={{ marginBottom: 10 }}>
          {KICKER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`chip ${kickerMode === opt.id ? 'active' : ''}`}
              style={{ padding: '5px 11px', fontSize: 11.5 }}
              onClick={() => setKickerMode(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Informações no card */}
        <div className="studio-section-label">
          <span>Informações exibidas</span>
        </div>
        <div className="studio-toggle-grid">
          {toggleChips.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`chip ${item.active ? 'active' : ''}`}
              style={{ justifyContent: 'center', padding: '6px 8px', fontSize: 11.5 }}
              onClick={item.toggle}
            >
              {item.active ? '✓ ' : ''}
              {item.label}
            </button>
          ))}
        </div>

        {/* Frase/Citação editável */}
        {showQuote && (
          <div style={{ marginTop: 10, marginBottom: 14 }}>
            <div className="studio-section-label">
              <span>Citação ou frase no cartão</span>
            </div>
            <textarea
              className="textarea-mariposa"
              style={{ minHeight: 62, fontSize: 12.5 }}
              placeholder="Escreva uma citação ou mini-resenha para destacar no Story…"
              value={customQuote}
              onChange={(e) => setCustomQuote(e.target.value)}
            />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: showQuote ? 0 : 14 }}>
          <button type="button" className="btn-secondary" onClick={handleShare}>
            <Share2 size={15} />
            Compartilhar
          </button>
          <button type="button" className="btn-primary" onClick={handleDownload}>
            <Download size={15} />
            Baixar PNG
          </button>
        </div>
      </div>
    </div>
  );
};
