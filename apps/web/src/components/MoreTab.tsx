import React, { useState } from 'react';
import { Palette, Upload } from 'lucide-react';
import type { LibraryResponse } from '@mariposa/shared';
import { ImportHubTab } from './ImportHubTab';
import { BrandSystemTab } from './BrandSystemTab';

interface MoreTabProps {
  initialSection?: 'import' | 'brand';
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  userId: string;
  onLibraryReplaced: (lib: LibraryResponse) => void;
  onToast: (msg: string) => void;
}

export const MoreTab: React.FC<MoreTabProps> = ({
  initialSection = 'import',
  theme,
  onToggleTheme,
  userId,
  onLibraryReplaced,
  onToast,
}) => {
  const [section, setSection] = useState<'import' | 'brand'>(initialSection);

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 16 }}>
        <button
          type="button"
          className={`chip ${section === 'import' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setSection('import')}
        >
          <Upload size={14} /> Importar & Sync
        </button>
        <button
          type="button"
          className={`chip ${section === 'brand' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setSection('brand')}
        >
          <Palette size={14} /> Marca & Sistema
        </button>
      </div>

      {section === 'import' ? (
        <ImportHubTab
          userId={userId}
          onLibraryReplaced={onLibraryReplaced}
          onToast={onToast}
        />
      ) : (
        <BrandSystemTab
          theme={theme}
          onToggleTheme={onToggleTheme}
          onToast={onToast}
        />
      )}
    </div>
  );
};
