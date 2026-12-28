import React, { useEffect, useState } from 'react';
import { Flame, Pause, Play, RotateCcw, Save, X } from 'lucide-react';
import type { UserBook } from '@mariposa/shared';

interface ReadingTimerSheetProps {
  item: UserBook;
  onClose: () => void;
  onSaveSession: (payload: {
    userBookId: string;
    startPage: number;
    endPage: number;
    durationMinutes: number;
    note?: string;
  }) => Promise<void>;
}

function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ReadingTimerSheet: React.FC<ReadingTimerSheetProps> = ({
  item,
  onClose,
  onSaveSession,
}) => {
  const [running, setRunning] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [endPage, setEndPage] = useState(item.currentPage);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const minutes = Math.max(1, Math.round(seconds / 60));
      await onSaveSession({
        userBookId: item.id,
        startPage: item.currentPage,
        endPage: Math.max(item.currentPage, Math.min(item.book.pages, endPage)),
        durationMinutes: minutes,
        note: note.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className="sheet-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(242, 169, 59, 0.24), transparent 55%), #110E19',
          color: '#F5EFE6',
        }}
      >
        <div className="sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#F2A93B', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Flame size={13} /> Modo Abajur
            </div>
            <h3 className="serif" style={{ margin: '2px 0 0', fontSize: 20 }}>
              {item.book.title}
            </h3>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#F5EFE6' }}
            onClick={onClose}
            aria-label="Fechar cronômetro"
          >
            <X size={17} />
          </button>
        </div>

        {/* Glowing Timer Display */}
        <div style={{ textAlign: 'center', padding: '28px 0 22px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 176,
              height: 176,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,202,107,0.18), rgba(242,169,59,0.03) 70%)',
              border: '1px solid rgba(242,169,59,0.35)',
              boxShadow: running ? '0 0 42px rgba(242,169,59,0.28)' : 'none',
              transition: 'box-shadow 0.4s ease',
            }}
          >
            <span className="mono" style={{ fontSize: 34, fontWeight: 600, color: '#FFCA6B' }}>
              {formatTime(seconds)}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18 }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRunning((r) => !r)}
              style={{ minWidth: 120 }}
            >
              {running ? <Pause size={16} /> : <Play size={16} />}
              {running ? 'Pausar' : 'Retomar'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#F5EFE6', borderColor: 'rgba(255,255,255,0.14)' }}
              onClick={() => {
                setRunning(false);
                setSeconds(0);
              }}
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        {/* Save session */}
        <div
          style={{
            padding: 13,
            borderRadius: 16,
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(245,239,230,0.1)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, color: '#C7C0D4' }}>Em que página você parou?</span>
            <input
              type="number"
              min={item.currentPage}
              max={item.book.pages}
              value={endPage}
              onChange={(e) => setEndPage(Number(e.target.value))}
              className="mono"
              style={{
                width: 82,
                padding: '6px 8px',
                borderRadius: 10,
                border: '1px solid rgba(242,169,59,0.4)',
                background: '#181521',
                color: '#F5EFE6',
                textAlign: 'right',
              }}
            />
          </div>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota rápida desta sessão (opcional)"
            style={{
              width: '100%',
              padding: '9px 11px',
              borderRadius: 10,
              border: '1px solid rgba(245,239,230,0.1)',
              background: '#181521',
              color: '#F5EFE6',
              fontSize: 12.5,
              marginBottom: 10,
            }}
          />
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%' }}
            disabled={saving}
            onClick={handleSave}
          >
            <Save size={15} />
            {saving ? 'Salvando…' : 'Salvar sessão no diário'}
          </button>
        </div>
      </div>
    </div>
  );
};
