import React from 'react';
import { Home, Library, Upload, Palette, Sparkles } from 'lucide-react';

export type AppTab = 'home' | 'shelf' | 'import' | 'brand';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenCardStudio: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenCardStudio,
}) => {
  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="Navegação principal">
        <button
          type="button"
          className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => onSelectTab('home')}
        >
          <Home size={19} strokeWidth={2} />
          <span>Início</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'shelf' ? 'active' : ''}`}
          onClick={() => onSelectTab('shelf')}
        >
          <Library size={19} strokeWidth={2} />
          <span>Estante</span>
        </button>

        <button
          type="button"
          className="nav-fab"
          onClick={onOpenCardStudio}
          aria-label="Criar card para Stories ou X"
          title="Criar card compartilhável"
        >
          <Sparkles size={21} strokeWidth={2.2} />
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'import' ? 'active' : ''}`}
          onClick={() => onSelectTab('import')}
        >
          <Upload size={19} strokeWidth={2} />
          <span>Importar</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'brand' ? 'active' : ''}`}
          onClick={() => onSelectTab('brand')}
        >
          <Palette size={19} strokeWidth={2} />
          <span>Marca</span>
        </button>
      </nav>
    </div>
  );
};
