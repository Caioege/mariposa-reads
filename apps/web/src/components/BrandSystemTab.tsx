import React from 'react';
import { Copy, MARIPOSA_ICON_SHOWCASE, Moon, Sun } from './icons';
import { themes } from '@mariposa/design-tokens';
import { BrandLogo } from './BrandLogo';
import { StarRating } from './StarRating';

interface BrandSystemTabProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onToast: (msg: string) => void;
}

const SWATCHES_DARK = [
  { name: 'Noite de Veludo', token: 'bg.canvas', hex: themes.dark.bgCanvas },
  { name: 'Capa Noturna', token: 'bg.surface', hex: themes.dark.bgSurface },
  { name: 'Luz de Abajur', token: 'accent.amber', hex: themes.dark.accentAmber },
  { name: 'Íris Noturna', token: 'accent.iris', hex: themes.dark.accentIris },
  { name: 'Terracota', token: 'accent.terracotta', hex: themes.dark.accentTerracotta },
  { name: 'Verde Sálvia', token: 'accent.sage', hex: themes.dark.accentSage },
  { name: 'Papel Creme', token: 'text.primary', hex: themes.dark.textPrimary },
  { name: 'Nogueira', token: 'bg.shelf', hex: themes.dark.bgShelfTop },
];

export const BrandSystemTab: React.FC<BrandSystemTabProps> = ({
  theme,
  onToggleTheme,
  onToast,
}) => {
  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      onToast(`Cor ${hex} copiada!`);
    } catch {
      onToast(`Hex: ${hex}`);
    }
  };

  return (
    <div>
      <header className="app-header">
        <div>
          <h1 className="serif" style={{ margin: 0, fontSize: 24, letterSpacing: '-0.025em' }}>
            Marca & Sistema
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Identidade visual oficial do Mariposa
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={onToggleTheme} aria-label="Alternar tema">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      {/* Logos dark & light */}
      <div className="section-header" style={{ marginTop: 6 }}>
        <h2 className="section-title">Logotipos</h2>
        <span className="section-subtitle">brand/*.svg</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          style={{
            background: '#0F0D14',
            borderRadius: 18,
            padding: '22px 18px',
            border: '1px solid rgba(245,239,230,0.1)',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <BrandLogo variant="dark" />
        </div>

        <div
          style={{
            background: '#FAF6EE',
            borderRadius: 18,
            padding: '22px 18px',
            border: '1px solid rgba(30,26,38,0.1)',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <BrandLogo variant="light" />
        </div>
      </div>

      <p style={{ margin: '10px 2px 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        As asas superiores formam as páginas de um <strong>livro aberto</strong> e o ponto âmbar acima representa a <strong>luz do abajur</strong> que atrai leitores madrugada adentro.
      </p>

      {/* Color tokens */}
      <div className="section-header">
        <h2 className="section-title">Paleta oficial</h2>
        <span className="section-subtitle">toque para copiar</span>
      </div>

      <div className="swatch-grid">
        {SWATCHES_DARK.map((s) => (
          <button
            key={s.token}
            type="button"
            onClick={() => copyHex(s.hex)}
            className="surface-card"
            style={{
              padding: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              textAlign: 'left',
              borderRadius: 14,
            }}
          >
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: s.hex,
                border: '1px solid rgba(255,255,255,0.14)',
                flexShrink: 0,
              }}
            />
            <span style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {s.name}
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                {s.hex} <Copy size={10} />
              </div>
            </span>
          </button>
        ))}
      </div>

      {/* Typography */}
      <div className="section-header">
        <h2 className="section-title">Tipografia</h2>
      </div>

      <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <span className="tag-badge amber">Display / Lombadas / Citações</span>
          <div className="serif" style={{ fontSize: 22, fontWeight: 600, marginTop: 6 }}>
            Fraunces — alma editorial
          </div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
          <span className="tag-badge">Interface / Leitura</span>
          <div style={{ fontSize: 14, marginTop: 6, color: 'var(--text-secondary)' }}>
            Plus Jakarta Sans — clareza no polegar em telas pequenas.
          </div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
          <span className="tag-badge iris">Dados / Progresso</span>
          <div className="mono" style={{ fontSize: 13.5, marginTop: 6 }}>
            JetBrains Mono — pág. 168 / 264 (64%)
          </div>
        </div>
      </section>

      {/* Authorial Iconography */}
      <div className="section-header">
        <h2 className="section-title">Iconografia autoral · Mariposa Ink</h2>
        <span className="section-subtitle">61 SVGs</span>
      </div>

      <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Conjunto próprio em <strong>duotone editorial</strong> (traço 1.65 + lavagem translúcida) com metáforas literárias: nicho de leitura, gota de abajur, ampulheta de latão, aspas serifadas e selo de cera para spoilers.
        </p>
        <div className="icon-showcase-grid">
          {MARIPOSA_ICON_SHOWCASE.map(({ name, label, Icon }) => (
            <div key={name} className="icon-showcase-tile">
              <Icon size={22} color="var(--accent-amber)" active />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* UI Components */}
      <div className="section-header">
        <h2 className="section-title">Componentes base</h2>
      </div>

      <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary">Ação principal</button>
          <button type="button" className="btn-secondary">Secundária</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Meia-estrela</span>
          <StarRating value={4.5} size={18} />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="tag-badge amber">Lendo</span>
          <span className="tag-badge iris">Modo Casal</span>
          <span className="tag-badge sage">Concluído</span>
        </div>
      </section>
    </div>
  );
};
