import React, { useRef, useState } from 'react';
import { BookPlus, Camera, X } from './icons';
import type { AddBookPayload, ReadingStatus, WorkType } from '@mariposa/shared';
import { uploadBookCover } from '../lib/api';
import { useSheetGesture } from '../lib/useSheetGesture';

interface ManualWorkSheetProps {
  onSave: (payload: AddBookPayload) => Promise<void>;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const WORK_TYPES: { id: WorkType; label: string }[] = [
  { id: 'book', label: 'Livro' },
  { id: 'fanfic', label: 'Fanfic' },
  { id: 'webnovel', label: 'Webnovel' },
  { id: 'comic', label: 'HQ / Mangá' },
];

const STATUS_OPTS: { id: ReadingStatus; label: string }[] = [
  { id: 'want_to_read', label: 'Na fila' },
  { id: 'reading', label: 'Lendo' },
  { id: 'read', label: 'Lido' },
];

const SPINE_COLORS = ['#8B3A2B', '#2B5B4B', '#1E2D3D', '#5B3A70', '#B56E2C', '#9E322D', '#2E6378'];

async function compressCover(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Falha ao ler capa.'));
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Imagem inválida.'));
    i.src = dataUrl;
  });
  const w = 400;
  const h = 600;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');
  const ratio = img.naturalWidth / img.naturalHeight;
  const target = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ratio > target) {
    sw = img.naturalHeight * target;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / target;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const webp = canvas.toDataURL('image/webp', 0.84);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.84);
}

export const ManualWorkSheet: React.FC<ManualWorkSheetProps> = ({
  onSave,
  onClose,
  onToast,
}) => {
  const [workType, setWorkType] = useState<WorkType>('fanfic');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('120');
  const [seriesName, setSeriesName] = useState('');
  const [seriesOrder, setSeriesOrder] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [status, setStatus] = useState<ReadingStatus>('reading');
  const [spineColor, setSpineColor] = useState(SPINE_COLORS[3]);
  const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const gesture = useSheetGesture({ onClose, expandable: true });

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    try {
      const compressed = await compressCover(file);
      const uploaded = await uploadBookCover(compressed);
      setCoverUrl(uploaded.coverUrl);
      onToast('Capa enviada!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao enviar capa.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) {
      onToast('Informe título e autor(a)/pseudônimo.');
      return;
    }
    setSaving(true);
    try {
      const genres = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8);
      await onSave({
        title: title.trim(),
        author: author.trim(),
        pages: Math.max(1, Number(pages) || 120),
        workType,
        seriesName: seriesName.trim() || undefined,
        seriesOrder: seriesOrder.trim() ? Number(seriesOrder) || undefined : undefined,
        sourceUrl: sourceUrl.trim() || undefined,
        synopsis: synopsis.trim() || undefined,
        genres,
        coverUrl,
        spineColor,
        status,
        format: workType === 'book' || workType === 'comic' ? 'physical' : 'ebook',
      });
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao cadastrar obra.');
    } finally {
      setSaving(false);
    }
  };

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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: 20 }}>
              Cadastrar obra manual
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Perfeito para fanfics, webnovels, mangás ou livros sem ISBN
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Tipo de obra */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {WORK_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`chip ${workType === t.id ? 'active' : ''}`}
                style={{ justifyContent: 'center', padding: '7px 4px', fontSize: 11.5 }}
                onClick={() => setWorkType(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Capa + Título/Autor */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleCoverPick}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              style={{
                width: 74,
                height: 110,
                borderRadius: 10,
                border: '1.5px dashed var(--border-strong)',
                background: coverUrl ? `url("${coverUrl}") center/cover` : spineColor,
                color: '#F5EFE6',
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                fontSize: 10,
                fontWeight: 600,
              }}
            >
              {!coverUrl && (
                <>
                  <Camera size={16} />
                  {uploadingCover ? 'Enviando…' : 'Capa'}
                </>
              )}
            </button>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                className="textarea-mariposa"
                style={{ minHeight: 40, resize: 'none' }}
                placeholder="Título da obra"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 40, resize: 'none' }}
                placeholder="Autor(a) ou @pseudônimo"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>
          </div>

          {/* Cor da lombada se não tiver capa */}
          {!coverUrl && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 2 }}>Lombada:</span>
              {SPINE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSpineColor(c)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 7,
                    border: c === spineColor ? '2px solid var(--accent-amber)' : '1px solid rgba(255,255,255,0.2)',
                    background: c,
                  }}
                />
              ))}
            </div>
          )}

          {/* Série / Saga + Volume */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 82px', gap: 8 }}>
            <input
              className="textarea-mariposa"
              style={{ minHeight: 40, resize: 'none' }}
              placeholder="Série / Saga (opcional)"
              value={seriesName}
              onChange={(e) => setSeriesName(e.target.value)}
            />
            <input
              className="textarea-mariposa mono"
              style={{ minHeight: 40, resize: 'none', textAlign: 'center' }}
              type="number"
              step="0.5"
              min="0"
              placeholder="Vol #"
              value={seriesOrder}
              onChange={(e) => setSeriesOrder(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8 }}>
            <input
              className="textarea-mariposa mono"
              style={{ minHeight: 40, resize: 'none' }}
              type="number"
              min={1}
              placeholder={workType === 'fanfic' || workType === 'webnovel' ? 'Cap./Pág.' : 'Páginas'}
              value={pages}
              onChange={(e) => setPages(e.target.value)}
            />
            <input
              className="textarea-mariposa"
              style={{ minHeight: 40, resize: 'none' }}
              placeholder="Fandom / Tags (ex: Fantasia, Enemies)"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>

          <input
            className="textarea-mariposa"
            style={{ minHeight: 40, resize: 'none' }}
            placeholder="Link opcional (AO3, Wattpad, Spirit, blog…)"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
          />

          <textarea
            className="textarea-mariposa"
            style={{ minHeight: 68 }}
            placeholder="Sinopse ou resumo (opcional)"
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {STATUS_OPTS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${status === s.id ? 'active' : ''}`}
                style={{ justifyContent: 'center' }}
                onClick={() => setStatus(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button type="submit" className="btn-primary" disabled={saving || uploadingCover}>
            <BookPlus size={15} />
            {saving ? 'Salvando…' : 'Adicionar à estante'}
          </button>
        </form>
      </div>
    </div>
  );
};
