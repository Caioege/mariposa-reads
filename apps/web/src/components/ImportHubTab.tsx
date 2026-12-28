import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
  BookMarked,
  ShieldCheck,
  Tablet,
} from './icons';
import {
  parseBookImportCsv,
  SKOOB_ASSISTANT_SNIPPET,
} from '@mariposa/shared';
import type {
  HardcoverStatus,
  ImportPreviewRow,
  ImportSource,
  LibraryResponse,
} from '@mariposa/shared';
import {
  connectHardcover,
  downloadExport,
  getHardcoverStatus,
  importCsvToServer,
  importKindleClippings,
  syncHardcover,
} from '../lib/api';

interface ImportHubTabProps {
  userId: string;
  onLibraryReplaced: (lib: LibraryResponse) => void;
  onOpenSkoobWizard?: () => void;
  onToast: (msg: string) => void;
}

export const ImportHubTab: React.FC<ImportHubTabProps> = ({
  userId,
  onLibraryReplaced,
  onOpenSkoobWizard,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const kindleInputRef = useRef<HTMLInputElement | null>(null);

  const [rawCsv, setRawCsv] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [enrichCovers, setEnrichCovers] = useState(true);
  const [preview, setPreview] = useState<{ source: ImportSource; rows: ImportPreviewRow[] } | null>(
    null,
  );
  const [importing, setImporting] = useState(false);
  const [showSkoobScript, setShowSkoobScript] = useState(false);

  const [hcStatus, setHcStatus] = useState<HardcoverStatus>({ connected: false });
  const [hcToken, setHcToken] = useState('');
  const [hcBusy, setHcBusy] = useState(false);

  useEffect(() => {
    getHardcoverStatus(userId)
      .then(setHcStatus)
      .catch(() => {});
  }, [userId]);

  const handleCsvContent = (csvText: string, name?: string) => {
    const parsed = parseBookImportCsv(csvText);
    if (parsed.rows.length === 0) {
      onToast('Nenhum livro válido encontrado no CSV.');
      return;
    }
    setRawCsv(csvText);
    setFileName(name);
    setPreview(parsed);
    onToast(`${parsed.rows.length} livro(s) detectados (${parsed.source.toUpperCase()})`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleCsvContent(String(reader.result ?? ''), file.name);
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleCommitImport = async () => {
    if (!rawCsv || !preview) return;
    setImporting(true);
    try {
      const result = await importCsvToServer({
        userId,
        fileName,
        csvText: rawCsv,
        enrichCovers,
      });
      onLibraryReplaced(result.library);
      onToast(
        `${result.summary.createdCount} novo(s), ${result.summary.updatedCount} atualizado(s)${
          result.summary.enrichedCount ? `, ${result.summary.enrichedCount} capa(s) buscada(s)` : ''
        }.`,
      );
      setPreview(null);
      setRawCsv(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha ao importar CSV.');
    } finally {
      setImporting(false);
    }
  };

  const runKindleImport = async (text: string) => {
    setImporting(true);
    try {
      const result = await importKindleClippings({ userId, text });
      onLibraryReplaced(result.library);
      onToast(
        `Kindle: ${result.summary.notesAdded} citação(ões) em ${result.summary.booksTouched} livro(s)!`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha ao importar Clippings.');
    } finally {
      setImporting(false);
    }
  };

  const handleKindleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => runKindleImport(String(reader.result ?? ''));
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleHardcoverConnect = async () => {
    if (!hcToken.trim()) return;
    setHcBusy(true);
    try {
      const status = await connectHardcover(userId, hcToken.trim());
      setHcStatus(status);
      setHcToken('');
      onToast(`Hardcover conectado${status.username ? ` (@${status.username})` : ''}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Token inválido no Hardcover.');
    } finally {
      setHcBusy(false);
    }
  };

  const handleHardcoverSync = async () => {
    setHcBusy(true);
    try {
      const result = await syncHardcover(userId);
      onLibraryReplaced(result.library);
      const st = await getHardcoverStatus(userId);
      setHcStatus(st);
      onToast(
        `Hardcover sincronizado: ${result.summary.createdCount} novo(s), ${result.summary.updatedCount} atualizado(s)!`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha ao sincronizar Hardcover.');
    } finally {
      setHcBusy(false);
    }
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
          CSV (Skoob/Goodreads/StoryGraph), destaques do Kindle e sync GraphQL do Hardcover.
        </p>
      </header>

      {onOpenSkoobWizard && (
        <button
          type="button"
          className="surface-card"
          onClick={onOpenSkoobWizard}
          style={{
            width: '100%',
            textAlign: 'left',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            borderColor: 'var(--accent-amber)',
            background:
              'radial-gradient(circle at 92% 10%, var(--accent-amber-soft), transparent 60%), var(--bg-surface)',
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--accent-amber)' }}>
              Assistente guiado do Skoob
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Passo a passo visual em 3 etapas — zero livros perdidos
            </div>
          </div>
          <span className="btn-primary" style={{ minHeight: 32, padding: '4px 12px', fontSize: 11.5 }}>
            Iniciar
          </span>
        </button>
      )}

      {/* CSV Upload */}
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
        <p style={{ margin: '4px 0 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
          Detecção automática: Goodreads, StoryGraph e CSV do Skoob
        </p>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            color: 'var(--text-secondary)',
            marginBottom: 12,
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={enrichCovers}
            onChange={(e) => setEnrichCovers(e.target.checked)}
          />
          Buscar capas reais automaticamente nas APIs (BrasilAPI / Open Library)
        </label>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileSpreadsheet size={15} /> Escolher CSV
          </button>
        </div>
      </section>

      {preview && (
        <section className="surface-card" style={{ marginTop: 14, borderColor: 'var(--accent-sage)' }}>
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
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{r.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {r.author} {r.pages ? `• ${r.pages} pág.` : ''}
                  </div>
                </div>
                <span className="tag-badge amber">
                  {r.status === 'read' ? 'Lido' : r.status === 'reading' ? 'Lendo' : 'Fila'}
                </span>
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={() => setPreview(null)}>
              Cancelar
            </button>
            <button type="button" className="btn-primary" disabled={importing} onClick={handleCommitImport}>
              {importing ? 'Importando…' : 'Importar para minha estante'}
            </button>
          </div>
        </section>
      )}

      {/* Kindle Clippings */}
      <div className="section-header">
        <h2 className="section-title">Kindle Highlights</h2>
      </div>
      <article className="surface-card">
        <input
          ref={kindleInputRef}
          type="file"
          accept=".txt,text/plain"
          onChange={handleKindleFile}
          style={{ display: 'none' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Tablet size={16} color="var(--accent-amber)" />
            My Clippings.txt
          </div>
          <span className="tag-badge amber">Citações</span>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--text-secondary)' }}>
          Importa todos os seus grifos do Kindle direto para os livros correspondentes (prontos para virar Card de Story!).
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: 12, minHeight: 34 }}
            disabled={importing}
            onClick={() => kindleInputRef.current?.click()}
          >
            Enviar .txt
          </button>
        </div>
      </article>

      {/* Hardcover GraphQL Sync */}
      <div className="section-header">
        <h2 className="section-title">Hardcover Sync (GraphQL)</h2>
      </div>
      <article className="surface-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={15} color="var(--accent-iris)" />
            API GraphQL oficial
          </div>
          <span className={`tag-badge ${hcStatus.connected ? 'sage' : 'iris'}`}>
            {hcStatus.connected ? 'Conectado' : 'Opcional'}
          </span>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--text-secondary)' }}>
          Cole seu token pessoal do Hardcover (armazenado criptografado com AES-256-GCM com segurança).
        </p>
        {!hcStatus.connected ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="password"
              value={hcToken}
              onChange={(e) => setHcToken(e.target.value)}
              placeholder="Cole seu Bearer Token do Hardcover"
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-elevated)',
                fontSize: 12,
              }}
            />
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: 36, fontSize: 12 }}
              disabled={hcBusy}
              onClick={handleHardcoverConnect}
            >
              Conectar
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {hcStatus.lastSyncedAt
                ? `Último sync: ${hcStatus.lastSyncedAt.slice(0, 10)}`
                : 'Pronto para sincronizar'}
            </span>
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: 34, fontSize: 12 }}
              disabled={hcBusy}
              onClick={handleHardcoverSync}
            >
              <RefreshCw size={13} /> Sincronizar agora
            </button>
          </div>
        )}
      </article>

      {/* Export section */}
      <div className="section-header">
        <h2 className="section-title">Exportar minha biblioteca</h2>
      </div>
      <section className="surface-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            try {
              await downloadExport('csv');
              onToast('Backup CSV baixado!');
            } catch (err) {
              onToast(err instanceof Error ? err.message : 'Erro ao exportar CSV.');
            }
          }}
        >
          <Download size={14} /> CSV (Goodreads)
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            try {
              await downloadExport('json');
              onToast('Backup JSON baixado!');
            } catch (err) {
              onToast(err instanceof Error ? err.message : 'Erro ao exportar JSON.');
            }
          }}
        >
          <Download size={14} /> JSON completo
        </button>
      </section>

      {/* Skoob */}
      <div className="section-header">
        <h2 className="section-title">Skoob (script local)</h2>
      </div>
      <article className="surface-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            <BookMarked size={14} color="var(--accent-amber)" style={{ verticalAlign: 'middle', marginRight: 5 }} />
            O Skoob não tem API pública. Rode nosso script local no console logado para exportar sem entregar senha.
          </p>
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
        {showSkoobScript && <pre className="code-block">{SKOOB_ASSISTANT_SNIPPET}</pre>}
      </article>

      <div
        style={{
          marginTop: 12,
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
        Zero lock-in: seus livros, notas e citações podem ser baixados em CSV ou JSON a qualquer hora.
      </div>
    </div>
  );
};
