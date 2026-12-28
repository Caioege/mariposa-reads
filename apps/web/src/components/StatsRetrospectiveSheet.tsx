import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Download, Sparkles, Star, X } from 'lucide-react';
import type { ReadingStatsResponse, UserProfile } from '@mariposa/shared';
import { getCoverProxyUrl, getReadingStats } from '../lib/api';

interface StatsRetrospectiveSheetProps {
  user: UserProfile;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const StatsRetrospectiveSheet: React.FC<StatsRetrospectiveSheetProps> = ({
  user,
  onClose,
  onToast,
}) => {
  const year = 2026;
  const [stats, setStats] = useState<ReadingStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getReadingStats(user.id, year)
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {
        onToast('Não foi possível carregar as estatísticas.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, onToast]);

  const exportRetrospectivePng = async () => {
    if (!stats) return;
    if (document.fonts?.ready) await document.fonts.ready;

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, '#14101D');
    bg.addColorStop(1, '#09070D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);

    const halo = ctx.createRadialGradient(540, 380, 60, 540, 380, 680);
    halo.addColorStop(0, 'rgba(242,169,59,0.28)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F2A93B';
    ctx.font = `700 28px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText(`RETROSPECTIVA ${stats.year}`, 540, 210);

    ctx.fillStyle = '#F5EFE6';
    ctx.font = `600 84px 'Fraunces', Georgia, serif`;
    ctx.fillText('Meu ano sob', 540, 340);
    ctx.fillText('a luz do abajur', 540, 434);

    ctx.fillStyle = '#B5AEC2';
    ctx.font = `500 32px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText(user.handle, 540, 510);

    // Big metrics grid
    const metrics = [
      { label: 'Livros lidos', value: String(stats.totalBooks), color: '#F2A93B' },
      { label: 'Páginas', value: stats.totalPages.toLocaleString('pt-BR'), color: '#9B7EDE' },
      { label: 'Média', value: stats.averageRating ? `★ ${stats.averageRating}` : '—', color: '#6BBF8E' },
      { label: 'Horas no timer', value: `${Math.round((stats.totalMinutes / 60) * 10) / 10}h`, color: '#E07157' },
    ];

    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 110 + col * 450;
      const y = 630 + row * 280;
      ctx.fillStyle = 'rgba(255,245,230,0.06)';
      ctx.beginPath();
      ctx.roundRect(x, y, 410, 230, 34);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,245,230,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.font = `600 72px 'Fraunces', Georgia, serif`;
      ctx.fillText(m.value, x + 205, y + 118);

      ctx.fillStyle = '#B5AEC2';
      ctx.font = `600 28px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillText(m.label, x + 205, y + 178);
    });

    if (stats.longestBook) {
      ctx.fillStyle = '#F5EFE6';
      ctx.font = `600 32px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillText('Maior leitura do ano', 540, 1290);
      ctx.fillStyle = '#FFCA6B';
      ctx.font = `italic 600 48px 'Fraunces', Georgia, serif`;
      ctx.fillText(`${stats.longestBook.title} (${stats.longestBook.pages} pág.)`, 540, 1364);
    }

    ctx.fillStyle = '#F5EFE6';
    ctx.font = `600 44px 'Fraunces', Georgia, serif`;
    ctx.fillText('mariposa', 540, 1740);
    ctx.fillStyle = '#7C758C';
    ctx.font = `500 24px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText('Só mais um capítulo', 540, 1786);

    const link = document.createElement('a');
    link.download = `mariposa-retrospectiva-${stats.year}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onToast('Retrospectiva PNG salva em alta resolução!');
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel full" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: 21, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Calendar size={19} color="var(--accent-amber)" />
              Retrospectiva {year}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Calendário mensal de capas e estatísticas do MySQL
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {loading || !stats ? (
          <div style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}>
            Calculando seu ano de leitura…
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 12 }}>
              <div className="stat-box">
                <div className="stat-value tabular" style={{ color: 'var(--accent-amber)' }}>
                  {stats.totalBooks}
                </div>
                <div className="stat-label">Livros lidos</div>
              </div>
              <div className="stat-box">
                <div className="stat-value tabular" style={{ color: 'var(--accent-iris)' }}>
                  {stats.totalPages.toLocaleString('pt-BR')}
                </div>
                <div className="stat-label">Páginas fechadas</div>
              </div>
              <div className="stat-box">
                <div className="stat-value tabular" style={{ color: 'var(--accent-sage)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Star size={16} fill="currentColor" />
                  {stats.averageRating ? stats.averageRating.toFixed(1) : '—'}
                </div>
                <div className="stat-label">Média de estrelas</div>
              </div>
              <div className="stat-box">
                <div className="stat-value tabular" style={{ color: 'var(--accent-terracotta)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Clock size={16} />
                  {stats.totalMinutes}m
                </div>
                <div className="stat-label">{stats.sessionsCount} sessão(ões) timer</div>
              </div>
            </div>

            {stats.topGenres.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                {stats.topGenres.map((g) => (
                  <span key={g.name} className="tag-badge amber">
                    {g.name} ({g.count})
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginBottom: 16 }}
              onClick={exportRetrospectivePng}
            >
              <Download size={15} />
              Baixar Retrospectiva PNG (Story 9:16)
            </button>

            <h3 className="serif" style={{ fontSize: 16, margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="var(--accent-amber)" />
              Calendário mensal de leituras
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, paddingBottom: 18 }}>
              {stats.monthlyCalendar.map((m) => (
                <div
                  key={m.month}
                  className="surface-card"
                  style={{ padding: 8, minHeight: 92, display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>
                    <span>{m.label}</span>
                    {m.books.length > 0 && (
                      <span className="mono" style={{ color: 'var(--accent-amber)' }}>
                        {m.books.length}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {m.books.map((b) => {
                      const proxied = getCoverProxyUrl(b.coverUrl);
                      return (
                        <div
                          key={b.id}
                          title={`${b.title}${b.rating ? ` • ★ ${b.rating}` : ''}`}
                          style={{
                            width: 28,
                            height: 42,
                            borderRadius: 4,
                            background: b.spineColor,
                            overflow: 'hidden',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                          }}
                        >
                          {proxied ? (
                            <img
                              src={proxied}
                              alt={b.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <div style={{ fontSize: 6.5, color: '#FAF0E6', padding: 2, lineHeight: 1.1 }}>
                              {b.title.slice(0, 12)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {m.books.length === 0 && (
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', opacity: 0.5 }}>—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
