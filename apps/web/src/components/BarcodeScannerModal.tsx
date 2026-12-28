import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from './icons';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { normalizeIsbn } from '@mariposa/shared';
import { useScrollLock } from '../lib/scrollLock';

interface BarcodeScannerModalProps {
  onDetected: (isbn: string) => void;
  onClose: () => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  onDetected,
  onClose,
}) => {
  useScrollLock(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manualIsbn, setManualIsbn] = useState('');

  useEffect(() => {
    let active = true;
    let stopFn: (() => void) | null = null;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Câmera não disponível neste navegador (use HTTPS ou localhost no celular).');
        return;
      }

      try {
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          videoRef.current!,
          (result) => {
            if (!active || !result) return;
            const raw = result.getText();
            const isbn = normalizeIsbn(raw);
            if (isbn) {
              active = false;
              controls.stop();
              onDetected(isbn);
            }
          },
        );
        stopFn = () => controls.stop();
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? `Permissão de câmera recusada ou indisponível: ${err.message}`
            : 'Não foi possível acessar a câmera.',
        );
      }
    };

    start();

    return () => {
      active = false;
      if (stopFn) stopFn();
    };
  }, [onDetected]);

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h3 className="serif" style={{ margin: 0, fontSize: 19, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Camera size={18} color="var(--accent-amber)" />
              Escanear código de barras (ISBN)
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Aponte para o código de barras na contracapa do livro
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar scanner">
            <X size={17} />
          </button>
        </div>

        <div
          style={{
            position: 'relative',
            borderRadius: 18,
            overflow: 'hidden',
            background: '#08070C',
            aspectRatio: '4 / 3',
            border: '1px solid var(--border-strong)',
          }}
        >
          <video
            ref={videoRef}
            muted
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {!error && (
            <div
              style={{
                position: 'absolute',
                inset: '26% 12%',
                border: '2px solid var(--accent-amber)',
                borderRadius: 12,
                boxShadow: '0 0 0 999px rgba(0,0,0,0.45)',
                pointerEvents: 'none',
              }}
            />
          )}
          {error && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 18,
                textAlign: 'center',
                fontSize: 12.5,
                color: 'var(--text-secondary)',
              }}
            >
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const isbn = normalizeIsbn(manualIsbn);
            if (isbn) onDetected(isbn);
          }}
          style={{ display: 'flex', gap: 8, marginTop: 12 }}
        >
          <input
            type="text"
            placeholder="Ou digite o ISBN-13 (ex: 9786580309313)"
            value={manualIsbn}
            onChange={(e) => setManualIsbn(e.target.value)}
            style={{
              flex: 1,
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-elevated)',
              fontSize: 13,
            }}
          />
          <button type="submit" className="btn-primary">
            Buscar
          </button>
        </form>
      </div>
    </div>
  );
};
