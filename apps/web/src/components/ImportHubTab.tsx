import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  RefreshCw,
  Upload,
  BookMarked,
  ShieldCheck,
} from 'lucide-react';
import {
  importedRowToUserBook,
  parseBookImportCsv,
  SAMPLE_GOODREADS_CSV,
  SKOOB_ASSISTANT_SNIPPET,
} from '@mariposa/shared';
import type { ImportPreviewRow, ImportSource, UserBook } from '@mariposa/shared';

interface ImportHubTabProps {
  onImportBooks: (newBooks: UserBook[]) => void;
  onToast: (msg: string) => void;
}

export const ImportHubTab: React.FC<ImportHubTabProps> = ({ onImportBooks, onToast }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<{ source: ImportSource; rows: ImportPreviewRow[] } | null>(
    null,
  );
  const [showSkoobScript, setShowSkoobScript] = useState(false);

  const handleCsvContent = (csvText: string) => {
    const parsed = parseBookImportCsv(csvText);
    if (parsed.rows.length === 0) {
      onToast('Nenhum livro válido encontrado no CSV.');
      return;
    }
    setPreview(parsed);
    onToast(`${parsed.rows.length} livro(s) detectados (${parsed.source.toUpperCase()})`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleCsvContent(String(reader.result ?? ''));
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleCommitImport = () => {
    if (!preview) return;
    const mapped = preview.rows.map((row, idx) => importedRowToUserBook(row, idx));
    onImportBooks(mapped);
    onToast(`${mapped.length} livros adicionados à sua estante!`);
    setPreview(null);
  };

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(SKOOB_ASSISTANT_SNIPPET);
      onToast('Script assistido copiado!');
    } catch {
      onToast('Selecione e copie o código manualmente.');
    }
  };

  return (
    <div>
      <header style={{ marginBottom: 16 }}>
        <h1 className="serif" style={{ margin: 0, fontSize: 24, letterSpacing: '-0.025em' }}>
          Importar & Sincronizar
        </h1>
        <p style={{ margin: '5px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          Seus livros são seus. Traga sua biblioteca do Skoob, Goodreads ou StoryGraph — sem pedir sua senha.
        </p>
      </header>

      {/* Main CSV Drop / Upload */}
      <section
        className="surface-card"
        style={{
          textAlign: 'center',
          borderStyle: 'dashed',
          borderColor: 'var(--border-strong)',
          background:
            'radial-gradient(circle at 50% 0%, var(--accent-amber-soft), transparent 65%), var(--bg-surface)',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 16,
            background: 'var(--accent-amber-soft)',
            color: 'var(--accent-amber)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          <Upload size={22} />
        </div>
        <div className="serif" style={{ fontSize: 17, fontWeight: 600 }}>
          Solte ou escolha seu CSV
        </div>
        <p style={{ margin: '4px 0 14px', fontSize: 12, color: 'var(--text-secondary)' }}>
          Detecção automática: Goodreads, StoryGraph e CSV do Skoob
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileSpreadsheet size={15} />
            Escolher CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleCsvContent(SAMPLE_GOODREADS_CSV)}
          >
            Testar CSV exemplo
          </button>
        </div>
      </section>

      {/* Import Preview */}
      {preview && (
        <section
          className="surface-card"
          style={{ marginTop: 14, borderColor: 'var(--accent-sage)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
              <CheckCircle2 size={16} color="var(--accent-sage)" />
              Prévia ({preview.rows.length} livros)
            </span>
            <span className="tag-badge sage">{preview.source.toUpperCase()}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            {preview.rows.map((r) => (
              <div
                key={r.tempId}
                style={{
                  padding: '9px 11px',
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {r.author} {r.pages ? `• ${r.pages} pág.` : ''}
                  </div>
                </div>
                <span className="tag-badge amber">
                  {r.status === 'read' ? 'Lido' : r.status === 'reading' ? 'Lendo' : 'Fila'}
                  {r.rating ? ` ★ ${r.rating}` : ''}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={() => setPreview(null)}>
              Cancelar
            </button>
            <button type="button" className="btn-primary" onClick={handleCommitImport}>
              Adicionar à estante
            </button>
          </div>
        </section>
      )}

      {/* Platform cards */}
      <div className="section-header">
        <h2 className="section-title">Fontes suportadas</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Skoob */}
        <article className="surface-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <BookMarked size={16} color="var(--accent-amber)" />
                Skoob
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                O Skoob não tem API pública. Use nosso script assistido local (sem entregar senha) ou suba um CSV exportado.
              </p>
            </div>
            <span className="tag-badge amber">Assistido</span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 11.5, minHeight: 32 }}
              onClick={() => setShowSkoobScript((v) => !v)}
            >
              {showSkoobScript ? 'Esconder script' : 'Ver script local'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 11.5, minHeight: 32 }}
              onClick={copyScript}
            >
              <Copy size={12} /> Copiar
            </button>
          </div>
          {showSkoobScript && (
            <pre className="code-block">{SKOOB_ASSISTANT_SNIPPET}</pre>
          )}
        </article>

        {/* Goodreads & StoryGraph */}
        <article className="surface-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 14.5, fontWeight: 700 }}>Goodreads & The StoryGraph</div>
            <span className="tag-badge sage">CSV Oficial</span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            Importação idempotente preservando ISBN, meia-estrela, resenhas, datas de leitura e prateleiras customizadas.
          </p>
        </article>

        {/* Hardcover real sync */}
        <article className="surface-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={15} color="var(--accent-iris)" />
              Hardcover (GraphQL Sync)
            </div>
            <span className="tag-badge iris">Fase 2</span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            Único app moderno com API GraphQL oficial aberta: permitirá sincronizar progresso e avaliações automaticamente com seu token pessoal.
          </p>
        </article>

        {/* Privacy note */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 12,
            background: 'var(--bg-elevated)',
            fontSize: 11.5,
            color: 'var(--text-secondary)',
          }}
        >
          <ShieldCheck size={16} color="var(--accent-sage)" style={{ flexShrink: 0 }} />
          Zero lock-in: você poderá exportar toda a biblioteca e notas do Mariposa em CSV/JSON em 1 clique.
        </div>
      </div>
    </div>
  );
};
