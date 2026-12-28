import React from 'react';
import { Flame, Home, Library, Search, SlidersHorizontal } from './icons';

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
          <Home size={20} strokeWidth={1.75} active={activeTab === 'home'} />
          <span>Início</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'feed' ? 'active' : ''}`}
          onClick={() => onSelectTab('feed')}
        >
          <Flame size={20} strokeWidth={1.75} active={activeTab === 'feed'} />
          <span>Feed</span>
        </button>

        <button
          type="button"
          className={`nav-fab ${activeTab === 'explore' ? 'active' : ''}`}
          onClick={() => onSelectTab('explore')}
          aria-label="Explorar e buscar livros"
          title="Explorar livros"
        >
          <Search size={22} strokeWidth={2} active={activeTab === 'explore'} />
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'shelf' ? 'active' : ''}`}
          onClick={() => onSelectTab('shelf')}
        >
          <Library size={20} strokeWidth={1.75} active={activeTab === 'shelf'} />
          <span>Estante</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'more' ? 'active' : ''}`}
          onClick={() => onSelectTab('more')}
        >
          <SlidersHorizontal size={20} strokeWidth={1.75} active={activeTab === 'more'} />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  );
};
