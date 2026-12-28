import React, { useState } from 'react';
import { AlertTriangle, Eye } from 'lucide-react';

interface SpoilerBlockProps {
  hasSpoiler: boolean;
  children: React.ReactNode;
}

export const SpoilerBlock: React.FC<SpoilerBlockProps> = ({ hasSpoiler, children }) => {
  const [revealed, setRevealed] = useState(false);

  if (!hasSpoiler || revealed) {
    return (
      <div style={{ position: 'relative' }}>
        {hasSpoiler && (
          <span
            className="tag-badge"
            style={{
              fontSize: 10,
              marginBottom: 6,
              background: 'var(--accent-terracotta-soft)',
              color: 'var(--accent-terracotta)',
            }}
          >
            <AlertTriangle size={10} /> Spoiler revelado
          </span>
        )}
        <div>{children}</div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRevealed(true)}
      className="spoiler-shield"
    >
      <div className="spoiler-blurred">{children}</div>
      <div className="spoiler-overlay-label">
        <AlertTriangle size={14} />
        <span>Contém spoiler</span>
        <span className="spoiler-cta">
          <Eye size={12} /> Revelar
        </span>
      </div>
    </button>
  );
};
