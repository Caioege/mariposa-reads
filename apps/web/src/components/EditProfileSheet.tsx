import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { UserProfile } from '@mariposa/shared';
import { shelfMaterials } from '@mariposa/design-tokens';

interface EditProfileSheetProps {
  user: UserProfile;
  onSave: (patch: Partial<Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme'>>) => Promise<void>;
  onClose: () => void;
}

const SHELF_OPTIONS = [
  { id: 'walnut', label: shelfMaterials.walnut.label, color: shelfMaterials.walnut.top },
  { id: 'oak', label: shelfMaterials.oak.label, color: shelfMaterials.oak.top },
  { id: 'espresso', label: shelfMaterials.espresso.label, color: shelfMaterials.espresso.top },
];

export const EditProfileSheet: React.FC<EditProfileSheetProps> = ({
  user,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [yearlyGoal, setYearlyGoal] = useState(String(user.yearlyGoal));
  const [shelfTheme, setShelfTheme] = useState(user.shelfTheme || 'walnut');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: name.trim() || user.name,
        bio: bio.trim(),
        yearlyGoal: Math.max(1, Math.min(500, Number(yearlyGoal) || 24)),
        shelfTheme,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 className="serif" style={{ margin: 0, fontSize: 20 }}>
            Editar perfil & estante
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Meta de livros em 2026</span>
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

          <button type="submit" className="btn-primary" style={{ marginTop: 6 }} disabled={saving}>
            <Check size={15} />
            {saving ? 'Salvando…' : 'Salvar alterações'}
          </button>
        </form>
      </div>
    </div>
  );
};
