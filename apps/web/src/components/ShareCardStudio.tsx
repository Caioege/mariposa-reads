import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, X, Sparkles } from 'lucide-react';
import type { ShareCardFormat, ShareCardTheme, UserBook } from '@mariposa/shared';
import { getCoverProxyUrl } from '../lib/api';

interface ShareCardStudioProps {
  books: UserBook[];
  handle: string;
  initialBookId?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const FORMAT_DIMENSIONS: Record<ShareCardFormat, { w: number; h: number; label: string; hint: string }> = {
  story: { w: 1080, h: 1920, label: 'Story 9:16', hint: 'Instagram / Status' },
  feed: { w: 1080, h: 1350, label: 'Feed 4:5', hint: 'Post retrato' },
  x: { w: 1200, h: 675, label: 'X 16:9', hint: 'Twitter / Threads' },
};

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

function drawMothMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, accent: string, body: string) {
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
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>('midnight');
  const [showQuote, setShowQuote] = useState(true);
  const [showRating, setShowRating] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const userBook = books.find((b) => b.id === selectedId) ?? books[0];

  useEffect(() => {
    let active = true;
    const render = async () => {
      if (!canvasRef.current || !userBook) return;
      const [_, coverImg] = await Promise.all([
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

      const palette =
        cardTheme === 'paper'
          ? {
              bg1: '#FAF6EE',
              bg2: '#EFE6D5',
              ink: '#1E1A26',
              muted: '#5C556B',
              accent: '#C87A19',
              card: 'rgba(255,255,255,0.75)',
              glow: 'rgba(200,122,25,0.16)',
            }
          : cardTheme === 'book'
            ? {
                bg1: book.spineColor,
                bg2: book.coverSecondary,
                ink: book.spineTextColor,
                muted: 'rgba(255,248,238,0.78)',
                accent: book.spineAccent,
                card: 'rgba(0,0,0,0.22)',
                glow: 'rgba(255,220,160,0.22)',
              }
            : {
                bg1: '#14101D',
                bg2: '#0B0910',
                ink: '#F5EFE6',
                muted: '#B5AEC2',
                accent: '#F2A93B',
                card: 'rgba(255,245,230,0.06)',
                glow: 'rgba(242,169,59,0.24)',
              };

      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, palette.bg1);
      bgGrad.addColorStop(1, palette.bg2);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const halo = ctx.createRadialGradient(w * 0.5, h * 0.2, 40, w * 0.5, h * 0.2, w * 0.72);
      halo.addColorStop(0, palette.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = cardTheme === 'paper' ? 'rgba(30,26,38,0.12)' : 'rgba(245,239,230,0.12)';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 42, 42, w - 84, h - 84, 34);
      ctx.stroke();

      const drawBookCover = (cx: number, cy: number, cw: number, ch: number) => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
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

          // object-fit: cover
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

          // subtle spine light edge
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

        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, cx, cy, cw, ch, 22);
        ctx.stroke();
      };

      const quoteText = userBook.quote ?? userBook.review ?? '';

      if (isHorizontal) {
        drawBookCover(88, 96, 320, 480);

        const tx = 458;
        const maxW = w - tx - 92;

        ctx.fillStyle = palette.accent;
        ctx.font = `700 22px 'Plus Jakarta Sans', sans-serif`;
        ctx.textAlign = 'left';
        const statusLabel = userBook.status === 'reading' ? 'LENDO AGORA' : 'ACABEI DE LER';
        ctx.fillText(statusLabel, tx, 148);

        ctx.fillStyle = palette.ink;
        ctx.font = `600 58px 'Fraunces', Georgia, serif`;
        const titleLines = wrapText(ctx, book.title, maxW, 2);
        titleLines.forEach((ln, idx) => ctx.fillText(ln, tx, 222 + idx * 66));

        const afterTitleY = 222 + titleLines.length * 66;
        ctx.fillStyle = palette.muted;
        ctx.font = `500 28px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(`${book.author} • ${book.pages} pág.`, tx, afterTitleY + 4);

        let cursorY = afterTitleY + 62;
        if (showRating && userBook.rating) {
          for (let s = 1; s <= 5; s += 1) {
            const full = userBook.rating >= s;
            const half = !full && userBook.rating >= s - 0.5;
            const sx = tx + (s - 1) * 48 + 18;
            ctx.fillStyle = cardTheme === 'paper' ? 'rgba(30,26,38,0.16)' : 'rgba(245,239,230,0.18)';
            drawStarShape(ctx, sx, cursorY, 20, 9);
            ctx.fill();
            if (full || half) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(sx - 22, cursorY - 22, full ? 44 : 22, 44);
              ctx.clip();
              ctx.fillStyle = palette.accent;
              drawStarShape(ctx, sx, cursorY, 20, 9);
              ctx.fill();
              ctx.restore();
            }
          }
          ctx.fillStyle = palette.ink;
          ctx.font = `600 24px 'JetBrains Mono', monospace`;
          ctx.fillText(userBook.rating.toFixed(1), tx + 256, cursorY + 8);
          cursorY += 66;
        }

        if (showQuote && quoteText) {
          ctx.fillStyle = palette.muted;
          ctx.font = `italic 500 27px 'Fraunces', Georgia, serif`;
          const qLines = wrapText(ctx, `“${quoteText}”`, maxW, 3);
          qLines.forEach((ln, idx) => ctx.fillText(ln, tx, cursorY + idx * 38));
        }

        drawMothMark(ctx, tx + 26, h - 102, 0.65, palette.accent, palette.ink);
        ctx.fillStyle = palette.ink;
        ctx.font = `600 30px 'Fraunces', Georgia, serif`;
        ctx.fillText('mariposa', tx + 64, h - 92);
        ctx.fillStyle = palette.muted;
        ctx.font = `500 22px 'Plus Jakarta Sans', sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(handle, w - 88, h - 92);
      } else {
        const isStory = format === 'story';
        const coverW = isStory ? 480 : 390;
        const coverH = Math.round(coverW * 1.5);
        const coverY = isStory ? 260 : 175;

        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accent;
        ctx.font = `700 ${isStory ? 26 : 22}px 'Plus Jakarta Sans', sans-serif`;
        const kicker = userBook.status === 'reading' ? 'LENDO AGORA' : 'LI NO MARIPOSA';
        ctx.fillText(kicker, w / 2, isStory ? 176 : 120);

        drawBookCover((w - coverW) / 2, coverY, coverW, coverH);
        ctx.textAlign = 'center';

        let y = coverY + coverH + (isStory ? 96 : 68);

        ctx.fillStyle = palette.ink;
        ctx.font = `600 ${isStory ? 68 : 54}px 'Fraunces', Georgia, serif`;
        const titleLines = wrapText(ctx, book.title, w - 160, 2);
        titleLines.forEach((ln, idx) => ctx.fillText(ln, w / 2, y + idx * (isStory ? 76 : 62)));
        y += titleLines.length * (isStory ? 76 : 62) + 8;

        ctx.fillStyle = palette.muted;
        ctx.font = `500 ${isStory ? 34 : 28}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(book.author, w / 2, y);
        y += isStory ? 84 : 58;

        if (showRating && userBook.rating) {
          const gap = isStory ? 68 : 58;
          const totalW = gap * 4;
          const startX = w / 2 - totalW / 2;
          for (let s = 1; s <= 5; s += 1) {
            const full = userBook.rating >= s;
            const half = !full && userBook.rating >= s - 0.5;
            const sx = startX + (s - 1) * gap;
            ctx.fillStyle = cardTheme === 'paper' ? 'rgba(30,26,38,0.16)' : 'rgba(245,239,230,0.18)';
            drawStarShape(ctx, sx, y, isStory ? 28 : 24, isStory ? 12.5 : 11);
            ctx.fill();
            if (full || half) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(sx - 30, y - 30, full ? 60 : 30, 60);
              ctx.clip();
              ctx.fillStyle = palette.accent;
              drawStarShape(ctx, sx, y, isStory ? 28 : 24, isStory ? 12.5 : 11);
              ctx.fill();
              ctx.restore();
            }
          }
          y += isStory ? 92 : 64;
        }

        if (showQuote && quoteText) {
          ctx.fillStyle = palette.card;
          const boxW = w - 160;
          const boxX = 80;
          ctx.font = `italic 500 ${isStory ? 36 : 28}px 'Fraunces', Georgia, serif`;
          const qLines = wrapText(ctx, `“${quoteText}”`, boxW - 96, isStory ? 4 : 3);
          const lineH = isStory ? 50 : 40;
          const boxH = qLines.length * lineH + 72;

          drawRoundedRect(ctx, boxX, y - 24, boxW, boxH, 28);
          ctx.fill();

          ctx.fillStyle = palette.ink;
          ctx.textAlign = 'center';
          qLines.forEach((ln, idx) => ctx.fillText(ln, w / 2, y + 32 + idx * lineH));
        }

        const footerY = h - (isStory ? 132 : 98);
        drawMothMark(ctx, w / 2 - 110, footerY - 8, 0.78, palette.accent, palette.ink);
        ctx.textAlign = 'left';
        ctx.fillStyle = palette.ink;
        ctx.font = `600 40px 'Fraunces', Georgia, serif`;
        ctx.fillText('mariposa', w / 2 - 64, footerY + 6);

        ctx.textAlign = 'center';
        ctx.fillStyle = palette.muted;
        ctx.font = `500 24px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(handle, w / 2, footerY + 48);
      }
    };

    render();
    return () => {
      active = false;
    };
  }, [userBook, handle, format, cardTheme, showQuote, showRating]);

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
            text: `Meu card de leitura no Mariposa`,
          });
          return;
        } catch {
          // cancelado
        }
      }
      handleDownload();
    });
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel full" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: 20, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Sparkles size={18} color="var(--accent-amber)" />
              Estúdio de Cards
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Exporta capa real via proxy sem erro de CORS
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
            marginBottom: 12,
          }}
        >
          {books.map((item) => (
            <option key={item.id} value={item.id}>
              {item.book.title} — {item.book.author}
            </option>
          ))}
        </select>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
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
            minHeight: 260,
          }}
        >
          <canvas
            ref={canvasRef}
            style={{
              maxWidth: '100%',
              maxHeight: format === 'x' ? 210 : 340,
              borderRadius: 12,
              boxShadow: '0 14px 32px rgba(0,0,0,0.42)',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          {(
            [
              { id: 'midnight', label: 'Meia-Noite' },
              { id: 'paper', label: 'Papel' },
              { id: 'book', label: 'Cor do livro' },
            ] as { id: ShareCardTheme; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCardTheme(t.id)}
              className={`chip ${cardTheme === t.id ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{
              flex: 1,
              fontSize: 12,
              borderColor: showRating ? 'var(--accent-amber)' : undefined,
            }}
            onClick={() => setShowRating((v) => !v)}
          >
            {showRating ? '✓ Nota visível' : 'Ocultar nota'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{
              flex: 1,
              fontSize: 12,
              borderColor: showQuote ? 'var(--accent-amber)' : undefined,
            }}
            onClick={() => setShowQuote((v) => !v)}
          >
            {showQuote ? '✓ Citação visível' : 'Ocultar citação'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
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
