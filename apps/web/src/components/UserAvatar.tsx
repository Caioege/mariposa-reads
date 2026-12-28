import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  name: string;
  initials: string;
  avatarUrl?: string;
  accentColor?: string;
  size?: number;
  ring?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  initials,
  avatarUrl,
  accentColor = '#F2A93B',
  size = 36,
  ring = false,
  className,
  style,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const showImage = Boolean(avatarUrl) && !failed;
  const fontSize = Math.max(11, Math.round(size * 0.42));

  return (
    <span
      className={className}
      aria-label={name}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: showImage
          ? 'var(--bg-elevated)'
          : `linear-gradient(145deg, ${accentColor}, #6D4FC2)`,
        color: '#FFFFFF',
        fontFamily: 'var(--font-display)',
        fontWeight: 700,
        fontSize,
        lineHeight: 1,
        userSelect: 'none',
        boxShadow: ring
          ? '0 0 0 3px var(--bg-surface), 0 0 0 5px var(--accent-amber-soft)'
          : undefined,
        ...style,
      }}
    >
      {showImage ? (
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        initials
      )}
    </span>
  );
};
