import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Copy,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from './icons';
import { parseBookImportCsv, SKOOB_ASSISTANT_SNIPPET } from '@mariposa/shared';
import type { ImportPreviewRow, ImportResultSummary, ImportSource, LibraryResponse } from '@mariposa/shared';
import { importCsvToServer } from '../lib/api';
import { useSheetGesture } from '../lib/useSheetGesture';

interface SkoobMigrationWizardProps {
  onComplete: (lib: LibraryResponse) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const SkoobMigrationWizard: React.FC<SkoobMigrationWizardProps> = ({
  onComplete,
  onClose,
  onToast,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawCsv, setRawCsv] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [preview, setPreview] = useState<{ source: ImportSource; rows: ImportPreviewRow[] } | null>(null);
  const [enrichCovers, setEnrichCovers] = useState(true);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<ImportResultSummary | null>(null);
  const [lastLibrary, setLastLibrary] = useState<LibraryResponse | null>(null);

  const gesture = useSheetGesture({ onClose, expandable: true });

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(SKOOB_ASSISTANT_SNIPPET);
      onToast('Script copiado! Cole no console do Skoob logado.');
    } catch {
      onToast('Copie manualmente o script em Importar & Backup.');
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result ?? '');
      const parsed = parseBookImportCsv(txt);
      if (parsed.rows.length === 0) {
        onToast('Nenhum livro válido encontrado neste CSV.');
        return;
      }
      setRawCsv(txt);
      setFileName(file.name);
      setPreview(parsed);
      setStep(2);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleCommit = async () => {
    if (!rawCsv) return;
    setBusy(true);
    try {
      const res = await importCsvToServer({
        fileName,
        csvText: rawCsv,
        enrichCovers,
      });
      setSummary(res.summary);
      setLastLibrary(res.library);
      setStep(3);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao importar sua estante.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className={`sheet-panel sheet-expandable ${gesture.expanded ? 'expanded' : ''}`}
        style={gesture.sheetStyle}
        onClick={(e) => e.stopPropagation()}
        onScroll={gesture.onBodyScroll}
      >
        <div className="sheet-drag-zone" {...gesture.handleProps}>
          <div className="sheet-handle" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <span className="tag-badge amber" style={{ marginBottom: 4 }}>
              <Sparkles size={10} /> Assistente de Migração
            </span>
            <h2 className="serif" style={{ margin: 0, fontSize: 20 }}>
              Traga sua estante sem perder nada
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        {/* Stepper */}
        <div className="wizard-steps">
          {[
            { n: 1, label: 'Exportar' },
            { n: 2, label: 'Conferir' },
            { n: 3, label: 'Pronto!' },
          ].map((s) => (
            <div key={s.n} className={`wizard-step ${step >= s.n ? 'active' : ''}`}>
              <span className="wizard-step-dot">{s.n}</span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFile}
          style={{ display: 'none' }}
        />

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="surface-card" style={{ background: 'var(--bg-elevated)', padding: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                <ShieldCheck size={15} color="var(--accent-sage)" />
                100% seguro — nunca pedimos sua senha
              </div>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <li>Abra o <strong>Skoob</strong> logado no navegador do PC.</li>
                <li>Aperte <code className="mono">F12</code> → aba <strong>Console</strong>.</li>
                <li>Cole o script abaixo para baixar seu arquivo <code className="mono">.csv</code>.</li>
              </ol>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', marginTop: 10 }}
                onClick={handleCopyScript}
              >
                <Copy size={14} /> Copiar script local do Skoob
              </button>
            </div>

            <div className="surface-card" style={{ padding: 14, textAlign: 'center' }}>
              <Upload size={22} color="var(--accent-amber)" style={{ marginBottom: 6 }} />
              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 3 }}>
                Já tem o arquivo CSV?
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
                Aceitamos arquivos do <strong>Skoob</strong>, <strong>Goodreads</strong> e <strong>StoryGraph</strong>.
              </p>
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%' }}
                onClick={() => fileRef.current?.click()}
              >
                <FileSpreadsheet size={15} /> Escolher arquivo CSV
              </button>
            </div>
          </div>
        )}

        {step === 2 && preview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>
                {preview.rows.length} livro(s) encontrados
              </span>
              <span className="tag-badge sage">{preview.source.toUpperCase()}</span>
            </div>

            <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {preview.rows.slice(0, 30).map((row) => (
                <div
                  key={row.tempId}
                  style={{
                    padding: '8px 11px',
                    borderRadius: 11,
                    background: 'var(--bg-elevated)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {row.title}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{row.author}</div>
                  </div>
                  <span className="tag-badge amber">
                    {row.status === 'read' ? 'Lido' : row.status === 'reading' ? 'Lendo' : 'Fila'}
                  </span>
                </div>
              ))}
              {preview.rows.length > 30 && (
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center', padding: 4 }}>
                  + {preview.rows.length - 30} outros livros prontos para migração
                </div>
              )}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={enrichCovers}
                onChange={(e) => setEnrichCovers(e.target.checked)}
              />
              Buscar capas reais automaticamente após importar
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 8 }}>
              <button type="button" className="btn-secondary" onClick={() => setStep(1)}>
                Voltar
              </button>
              <button type="button" className="btn-primary" disabled={busy} onClick={handleCommit}>
                {busy ? 'Migrando estante…' : 'Confirmar migração'}
              </button>
            </div>
          </div>
        )}

        {step === 3 && summary && (
          <div style={{ textAlign: 'center', padding: '16px 8px' }}>
            <CheckCircle2 size={44} color="var(--accent-sage)" style={{ marginBottom: 10 }} />
            <h3 className="serif" style={{ margin: '0 0 6px', fontSize: 22 }}>
              Estante migrada!
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong>{summary.createdCount}</strong> livro(s) novos, <strong>{summary.updatedCount}</strong> atualizado(s)
              {summary.enrichedCount ? ` e ${summary.enrichedCount} capa(s) real(is) buscada(s)` : ''}.
              Nenhum livro foi perdido.
            </p>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                if (lastLibrary) onComplete(lastLibrary);
                onClose();
              }}
            >
              Ver minha estante <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
