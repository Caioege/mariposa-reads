import { darkenHex, getContrastTextHex } from '@mariposa/shared';

export interface ExtractedSpineColors {
  spineColor: string;
  coverSecondary: string;
  spineAccent: string;
  spineTextColor: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')}`;
}

/**
 * Extrai a cor dominante da capa real (via proxy CORS-safe) para pintar a
 * lombada 3D automaticamente combinando com a edição.
 */
export async function extractSpineColorsFromCover(
  proxiedUrl: string,
): Promise<ExtractedSpineColors | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = window.setTimeout(() => resolve(null), 3500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        const size = 24;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 180) continue;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 22 || lum > 242) continue;
          rSum += r;
          gSum += g;
          bSum += b;
          count += 1;
        }

        if (count < 12) {
          resolve(null);
          return;
        }

        const spineColor = rgbToHex(rSum / count, gSum / count, bSum / count);
        const spineTextColor = getContrastTextHex(spineColor);
        const spineAccent = spineTextColor === '#1E1A26' ? '#6E3B16' : '#F4C97A';

        resolve({
          spineColor,
          coverSecondary: darkenHex(spineColor, 0.58),
          spineAccent,
          spineTextColor,
        });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = proxiedUrl;
  });
}
