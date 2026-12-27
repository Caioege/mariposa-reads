import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number | null;
  onChange?: (rating: number) => void;
  size?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({ value, onChange, size = 18 }) => {
  const safeVal = value ?? 0;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const isFull = safeVal >= starIndex;
        const isHalf = !isFull && safeVal >= starIndex - 0.5;

        const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
          if (!onChange) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const isLeftHalf = e.clientX - rect.left < rect.width / 2;
          const next = isLeftHalf ? starIndex - 0.5 : starIndex;
          onChange(next === safeVal ? 0 : next);
        };

        return (
          <button
            key={starIndex}
            type="button"
            disabled={!onChange}
            onClick={handleClick}
            aria-label={`Avaliar com ${starIndex} estrelas`}
            style={{
              position: 'relative',
              border: 'none',
              background: 'transparent',
              padding: onChange ? 2 : 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: onChange ? 'pointer' : 'default',
            }}
          >
            <Star
              size={size}
              color="var(--text-muted)"
              strokeWidth={1.7}
              opacity={isFull || isHalf ? 0.3 : 0.45}
            />
            {(isFull || isHalf) && (
              <span
                style={{
                  position: 'absolute',
                  left: onChange ? 2 : 0,
                  top: onChange ? 2 : 0,
                  width: isFull ? size : size / 2,
                  height: size,
                  overflow: 'hidden',
                  display: 'flex',
                  pointerEvents: 'none',
                }}
              >
                <Star
                  size={size}
                  color="var(--accent-amber)"
                  fill="var(--accent-amber)"
                  strokeWidth={1.5}
                />
              </span>
            )}
          </button>
        );
      })}
      {onChange && (
        <span
          className="mono"
          style={{ fontSize: 12, color: 'var(--text-secondary)', marginLeft: 6 }}
        >
          {safeVal > 0 ? safeVal.toFixed(1) : '—'}
        </span>
      )}
    </div>
  );
};
