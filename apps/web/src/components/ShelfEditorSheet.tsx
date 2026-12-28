import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Globe,
  Lock,
  Search,
  Sparkles,
  Trash2,
  X,
} from './icons';
import type { CustomShelf, UserBook } from '@mariposa/shared';
import { useSheetGesture } from '../lib/useSheetGesture';
import { BookCover } from './BookCover';
import { Bookshelf3D } from './Bookshelf3D';
import { BOOKEND_OPTIONS, BookendPreview, WOOD_OPTIONS } from './ShelfBookend';

type WoodId = 'walnut' | 'oak' | 'espresso';

interface ShelfEditorSheetProps {
  shelf?: CustomShelf | null;
  books: UserBook[];
  onSave: (payload: {
    id?: string;
    name: string;
    description?: string;
    isPublic: boolean;
    bookendTheme: string;
    woodTheme: WoodId | null;
    bookIds: string[];
  }) => Promise<void>;
  onDelete?: (shelfId: string) => Promise<void>;
  onClose: () => void;
}

const NAME_SUGGESTIONS = [
  'Fantasia Épica',
  'Ficção Científica',
  'Calhamaços',
  'Conforto',
  'Clube do Livro',
  'Favoritos do Ano',
];

export const ShelfEditorSheet: React.FC<ShelfEditorSheetProps> = ({
  shelf,
  books,
  onSave,
  onDelete,
  onClose,
}) => {
  const isEditing = Boolean(shelf);
  const [name, setName] = useState(shelf?.name ?? '');
  const [description, setDescription] = useState(shelf?.description ?? '');
  const [isPublic, setIsPublic] = useState(shelf?.isPublic ?? true);
  const [bookendTheme, setBookendTheme] = useState<string>(shelf?.bookendTheme ?? 'none');
  const [woodTheme, setWoodTheme] = useState<WoodId | null>(shelf?.woodTheme ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>(shelf?.bookIds ?? []);
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const gesture = useSheetGesture({ onClose, expandable: true, initialExpanded: true });

  const bookMap = useMemo(() => {
    const map = new Map<string, UserBook>();
    books.forEach((b) => map.set(b.id, b));
    return map;
  }, [books]);

  const orderedSelected = useMemo(
    () =>
      selectedIds
        .map((id) => bookMap.get(id))
        .filter((item): item is UserBook => Boolean(item)),
    [selectedIds, bookMap],
  );

  const availableBooks = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedIds.includes(b.id)) return false;
      if (!q) return true;
      return (
        b.book.title.toLowerCase().includes(q) ||
        b.book.author.toLowerCase().includes(q)
      );
    });
  }, [books, selectedIds, filter]);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const toggleBook = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    setSaving(true);
    try {
      await onSave({
        id: shelf?.id,
        name: cleanName,
        description: description.trim() || undefined,
        isPublic,
        bookendTheme,
        woodTheme,
        bookIds: selectedIds,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className={`sheet-panel full ${gesture.expanded ? 'expanded' : ''}`}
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
              {isEditing ? 'Personalizar prateleira' : 'Nova prateleira'}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Aparador, madeira e ordem exata das lombadas
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        {/* Prévia ao vivo da prateleira */}
        <div style={{ marginBottom: 14 }}>
          <Bookshelf3D
            books={orderedSelected.slice(0, 6)}
            viewMode="spines"
            singleRow
            compact
            bookendTheme={bookendTheme}
            woodTheme={woodTheme ?? undefined}
            onSelectBook={() => {}}
          />
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            className="textarea-mariposa"
            style={{ minHeight: 42, resize: 'none', fontWeight: 600 }}
            placeholder="Nome da prateleira (ex: Meus Sci-Fi Favoritos)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          {!isEditing && (
            <div className="chip-row" style={{ marginTop: -4 }}>
              {NAME_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  style={{ padding: '4px 10px', fontSize: 11 }}
                  onClick={() => setName(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <input
            className="textarea-mariposa"
            style={{ minHeight: 40, resize: 'none', fontSize: 12.5 }}
            placeholder="Descrição curta (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {/* Aparador desta prateleira */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={12} color="var(--accent-amber)" />
              Aparador desta prateleira
            </div>
            <div className="chip-row" style={{ gap: 6 }}>
              {BOOKEND_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`bookend-chip ${bookendTheme === opt.id ? 'active' : ''}`}
                  onClick={() => setBookendTheme(opt.id)}
                >
                  <BookendPreview theme={opt.id} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Madeira desta prateleira */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              Madeira desta prateleira
            </div>
            <div className="wood-pill-row">
              <button
                type="button"
                className={`wood-pill-btn ${!woodTheme ? 'active' : ''}`}
                onClick={() => setWoodTheme(null)}
              >
                Padrão
              </button>
              {WOOD_OPTIONS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={`wood-pill-btn ${woodTheme === w.id ? 'active' : ''}`}
                  onClick={() => setWoodTheme(w.id)}
                >
                  <span className="wood-dot" style={{ background: w.swatch }} />
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visibility toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className={`chip ${isPublic ? 'active' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => setIsPublic(true)}
            >
              <Globe size={13} /> Pública no perfil
            </button>
            <button
              type="button"
              className={`chip ${!isPublic ? 'active' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => setIsPublic(false)}
            >
              <Lock size={13} /> Só para mim
            </button>
          </div>

          {/* Selected books ordering */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              Livros nesta prateleira ({orderedSelected.length})
            </div>

            {orderedSelected.length === 0 ? (
              <div
                style={{
                  padding: '12px',
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-muted)',
                  fontSize: 12,
                  textAlign: 'center',
                }}
              >
                Toque nos livros abaixo para colocar nesta prateleira.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {orderedSelected.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '6px 9px',
                      borderRadius: 12,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ width: 26, flexShrink: 0 }}>
                      <BookCover book={item.book} size="xs" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.book.title}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {item.book.author}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26 }}
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      title="Mover para esquerda"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26 }}
                      disabled={idx === orderedSelected.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      title="Mover para direita"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26, color: 'var(--accent-terracotta)' }}
                      onClick={() => toggleBook(item.id)}
                      title="Remover da prateleira"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add books picker */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              Adicionar da sua estante
            </div>
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <Search
                size={14}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrar livros..."
                style={{
                  width: '100%',
                  padding: '8px 10px 8px 32px',
                  borderRadius: 11,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-elevated)',
                  fontSize: 12.5,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {availableBooks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleBook(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    padding: '6px 9px',
                    borderRadius: 11,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface)',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ width: 24, flexShrink: 0 }}>
                    <BookCover book={item.book} size="xs" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.book.title}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      {item.book.author}
                    </div>
                  </div>
                  <span className="tag-badge amber" style={{ fontSize: 10 }}>
                    + Incluir
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={saving}>
            <Check size={15} />
            {saving ? 'Salvando…' : isEditing ? 'Salvar personalização' : 'Criar prateleira'}
          </button>

          {isEditing && shelf && onDelete && (
            <button
              type="button"
              className="btn-ghost"
              style={{ justifyContent: 'center', color: 'var(--accent-terracotta)' }}
              onClick={async () => {
                await onDelete(shelf.id);
                onClose();
              }}
            >
              <Trash2 size={14} /> Apagar prateleira
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
