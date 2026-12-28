import React from 'react';
import { Flame, Home, Library, Search, SlidersHorizontal } from 'lucide-react';

export type AppTab = 'home' | 'feed' | 'explore' | 'shelf' | 'more';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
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
          className={`nav-item ${activeTab === 'feed' ? 'active' : ''}`}
          onClick={() => onSelectTab('feed')}
        >
          <Flame size={19} strokeWidth={2} />
          <span>Feed</span>
        </button>

        <button
          type="button"
          className="nav-fab"
          onClick={() => onSelectTab('explore')}
          aria-label="Explorar e buscar livros"
          title="Explorar livros"
        >
          <Search size={21} strokeWidth={2.4} />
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
          className={`nav-item ${activeTab === 'more' ? 'active' : ''}`}
          onClick={() => onSelectTab('more')}
        >
          <SlidersHorizontal size={19} strokeWidth={2} />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  );
};
