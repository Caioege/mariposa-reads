import React, { useState } from 'react';
import { Plus, Sparkles, Trash2, X } from './icons';
import type { UserBook } from '@mariposa/shared';
import { useSheetGesture } from '../lib/useSheetGesture';

interface PollCreatorSheetProps {
  books: UserBook[];
  onCreate: (payload: {
    question: string;
    options: { label: string; bookId?: string }[];
  }) => Promise<void>;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const PollCreatorSheet: React.FC<PollCreatorSheetProps> = ({
  books,
  onCreate,
  onClose,
  onToast,
}) => {
  const [question, setQuestion] = useState('Qual livro eu começo hoje à noite?');
  const [options, setOptions] = useState<{ label: string; bookId?: string }[]>([
    { label: '' },
    { label: '' },
  ]);
  const [saving, setSaving] = useState(false);

  const gesture = useSheetGesture({ onClose, expandable: true });

  const tbrBooks = books.filter((b) => b.status === 'want_to_read' || b.status === 'reading');

  const fillFromBook = (ub: UserBook) => {
    if (options.some((o) => o.bookId === ub.bookId)) return;
    const emptyIdx = options.findIndex((o) => !o.label.trim());
    if (emptyIdx !== -1) {
      setOptions((prev) =>
        prev.map((o, i) => (i === emptyIdx ? { label: ub.book.title, bookId: ub.bookId } : o)),
      );
      return;
    }
    if (options.length < 4) {
      setOptions((prev) => [...prev, { label: ub.book.title, bookId: ub.bookId }]);
    } else {
      onToast('Máximo de 4 opções por enquete.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = options.map((o) => ({ ...o, label: o.label.trim() })).filter((o) => o.label);
    if (question.trim().length < 3 || valid.length < 2) {
      onToast('Escreva a pergunta e ao menos 2 opções.');
      return;
    }
    setSaving(true);
    try {
      await onCreate({ question: question.trim(), options: valid });
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao criar enquete.');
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
          <h2 className="serif" style={{ margin: 0, fontSize: 20, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={17} color="var(--accent-amber)" /> Nova enquete
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="textarea-mariposa"
            style={{ minHeight: 42, resize: 'none', fontWeight: 600 }}
            placeholder="Ex: Qual livro leio primeiro?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />

          {tbrBooks.length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                Puxar rápido da sua fila / leitura:
              </div>
              <div className="chip-row">
                {tbrBooks.slice(0, 10).map((ub) => {
                  const selected = options.some((o) => o.bookId === ub.bookId);
                  return (
                    <button
                      key={ub.id}
                      type="button"
                      className={`chip ${selected ? 'active' : ''}`}
                      style={{ fontSize: 11.5, padding: '5px 10px' }}
                      onClick={() => fillFromBook(ub)}
                    >
                      {ub.book.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {options.map((opt, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  className="textarea-mariposa"
                  style={{ minHeight: 40, resize: 'none', flex: 1 }}
                  placeholder={`Opção ${idx + 1}`}
                  value={opt.label}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { label: e.target.value, bookId: undefined } : item,
                      ),
                    )
                  }
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 34, height: 34 }}
                    onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remover opção"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {options.length < 4 && (
            <button
              type="button"
              className="btn-secondary"
              style={{ borderStyle: 'dashed' }}
              onClick={() => setOptions((prev) => [...prev, { label: '' }])}
            >
              <Plus size={14} /> Adicionar opção
            </button>
          )}

          <button type="submit" className="btn-primary" disabled={saving} style={{ marginTop: 4 }}>
            {saving ? 'Publicando…' : 'Publicar enquete no Feed'}
          </button>
        </form>
      </div>
    </div>
  );
};
