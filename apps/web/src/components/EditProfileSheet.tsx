import React, { useRef, useState } from 'react';
import { Camera, Check, Trash2, X } from './icons';
import type { UserProfile } from '@mariposa/shared';
import { shelfMaterials } from '@mariposa/design-tokens';
import { useSheetGesture } from '../lib/useSheetGesture';
import { UserAvatar } from './UserAvatar';
import { BOOKEND_OPTIONS, BookendPreview } from './ShelfBookend';

interface EditProfileSheetProps {
  user: UserProfile;
  onSave: (
    patch: Partial<
      Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme' | 'bookendTheme'>
    >,
  ) => Promise<void>;
  onUploadAvatar: (dataUrl: string) => Promise<void>;
  onRemoveAvatar: () => Promise<void>;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const SHELF_OPTIONS = [
  { id: 'walnut', label: shelfMaterials.walnut.label, color: shelfMaterials.walnut.top },
  { id: 'oak', label: shelfMaterials.oak.label, color: shelfMaterials.oak.top },
  { id: 'espresso', label: shelfMaterials.espresso.label, color: shelfMaterials.espresso.top },
];

async function cropAndCompressAvatar(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Formato de imagem inválido.'));
    image.src = dataUrl;
  });

  const size = 320;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');

  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

  const webp = canvas.toDataURL('image/webp', 0.85);
  if (webp.startsWith('data:image/webp')) return webp;
  return canvas.toDataURL('image/jpeg', 0.85);
}

export const EditProfileSheet: React.FC<EditProfileSheetProps> = ({
  user,
  onSave,
  onUploadAvatar,
  onRemoveAvatar,
  onClose,
  onToast,
}) => {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [yearlyGoal, setYearlyGoal] = useState(String(user.yearlyGoal));
  const [shelfTheme, setShelfTheme] = useState(user.shelfTheme || 'walnut');
  const [bookendTheme, setBookendTheme] = useState(user.bookendTheme || 'none');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const currentYear = new Date().getFullYear();

  const gesture = useSheetGesture({ onClose, expandable: true });

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Escolha um arquivo de imagem (JPG, PNG ou WebP).');
      return;
    }
    setAvatarBusy(true);
    try {
      const compressed = await cropAndCompressAvatar(file);
      await onUploadAvatar(compressed);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao enviar foto.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setAvatarBusy(true);
    try {
      await onRemoveAvatar();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao remover foto.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: name.trim() || user.name,
        bio: bio.trim(),
        yearlyGoal: Math.max(1, Math.min(500, Number(yearlyGoal) || 24)),
        shelfTheme,
        bookendTheme,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className={`sheet-panel ${gesture.expanded ? 'expanded' : ''}`}
        style={gesture.sheetStyle}
        onClick={(e) => e.stopPropagation()}
        onScroll={gesture.onBodyScroll}
      >
        <div className="sheet-drag-zone" {...gesture.handleProps}>
          <div className="sheet-handle" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 className="serif" style={{ margin: 0, fontSize: 20 }}>
            Editar perfil & estante
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        {/* Foto de perfil */}
        <div
          className="surface-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: 12,
            marginBottom: 14,
            background: 'var(--bg-elevated)',
          }}
        >
          <UserAvatar
            name={user.name}
            initials={user.initials}
            avatarUrl={user.avatarUrl}
            accentColor={user.accentColor}
            size={68}
            ring
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFilePick}
            style={{ display: 'none' }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2 }}>
              Foto de perfil
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 8 }}>
              Aparece no seu perfil, no Feed e nas resenhas.
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: 32, padding: '4px 11px', fontSize: 11.5 }}
                disabled={avatarBusy}
                onClick={() => fileRef.current?.click()}
              >
                <Camera size={13} />
                {avatarBusy ? 'Enviando…' : user.avatarUrl ? 'Trocar foto' : 'Escolher foto'}
              </button>
              {user.avatarUrl && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: 11.5, color: 'var(--accent-terracotta)' }}
                  disabled={avatarBusy}
                  onClick={handleRemovePhoto}
                >
                  <Trash2 size={13} /> Remover
                </button>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            className="textarea-mariposa"
            style={{ minHeight: 42, resize: 'none' }}
            placeholder="Nome de exibição"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <textarea
            className="textarea-mariposa"
            placeholder="Sua bio literária"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Meta de livros em {currentYear}</span>
            <input
              type="number"
              min={1}
              max={500}
              value={yearlyGoal}
              onChange={(e) => setYearlyGoal(e.target.value)}
              className="mono"
              style={{
                width: 84,
                padding: '7px 10px',
                borderRadius: 10,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-elevated)',
                textAlign: 'right',
              }}
            />
          </div>

          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
              Madeira da estante virtual
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {SHELF_OPTIONS.map((opt) => {
                const active = shelfTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShelfTheme(opt.id)}
                    style={{
                      padding: '10px 8px',
                      borderRadius: 12,
                      border: `2px solid ${active ? 'var(--accent-amber)' : 'var(--border-subtle)'}`,
                      background: 'var(--bg-elevated)',
                      fontSize: 11.5,
                      fontWeight: 600,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        width: '100%',
                        height: 16,
                        borderRadius: 4,
                        background: opt.color,
                        display: 'block',
                      }}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
              Aparador de livros (Sagas)
            </div>
            <div className="bookend-picker-grid">
              {BOOKEND_OPTIONS.map((opt) => {
                const active = bookendTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`bookend-picker-tile ${active ? 'active' : ''}`}
                    onClick={() => setBookendTheme(opt.id)}
                  >
                    <BookendPreview theme={opt.id} />
                    <span className="bookend-picker-label">{opt.label}</span>
                    <span className="bookend-picker-saga">{opt.saga}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: 4 }} disabled={saving}>
            <Check size={15} />
            {saving ? 'Salvando…' : 'Salvar alterações'}
          </button>
        </form>
      </div>
    </div>
  );
};
