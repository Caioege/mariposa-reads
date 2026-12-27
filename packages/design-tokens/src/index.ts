export type ThemeMode = 'dark' | 'light';

export interface ColorPalette {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgShelfTop: string;
  bgShelfEdge: string;
  bgShelfShadow: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentAmber: string;
  accentAmberGlow: string;
  accentAmberSoft: string;
  accentIris: string;
  accentIrisSoft: string;
  accentTerracotta: string;
  accentSage: string;
  accentSageSoft: string;
  borderSubtle: string;
  borderStrong: string;
}

export const themes: Record<ThemeMode, ColorPalette> = {
  dark: {
    bgCanvas: '#0F0D14',
    bgSurface: '#181521',
    bgElevated: '#221E2E',
    bgShelfTop: '#3B2D24',
    bgShelfEdge: '#2A211C',
    bgShelfShadow: 'rgba(0, 0, 0, 0.58)',
    textPrimary: '#F5EFE6',
    textSecondary: '#B5AEC2',
    textMuted: '#7C758C',
    accentAmber: '#F2A93B',
    accentAmberGlow: '#FFCA6B',
    accentAmberSoft: 'rgba(242, 169, 59, 0.14)',
    accentIris: '#9B7EDE',
    accentIrisSoft: 'rgba(155, 126, 222, 0.15)',
    accentTerracotta: '#E07157',
    accentSage: '#6BBF8E',
    accentSageSoft: 'rgba(107, 191, 142, 0.15)',
    borderSubtle: 'rgba(245, 239, 230, 0.08)',
    borderStrong: 'rgba(245, 239, 230, 0.16)',
  },
  light: {
    bgCanvas: '#FAF6EE',
    bgSurface: '#FFFFFF',
    bgElevated: '#F2EBDD',
    bgShelfTop: '#C8A986',
    bgShelfEdge: '#B18E67',
    bgShelfShadow: 'rgba(65, 44, 24, 0.28)',
    textPrimary: '#1E1A26',
    textSecondary: '#5C556B',
    textMuted: '#8C849B',
    accentAmber: '#C87A19',
    accentAmberGlow: '#E69B33',
    accentAmberSoft: 'rgba(200, 122, 25, 0.12)',
    accentIris: '#6D4FC2',
    accentIrisSoft: 'rgba(109, 79, 194, 0.11)',
    accentTerracotta: '#C95239',
    accentSage: '#3B8B5E',
    accentSageSoft: 'rgba(59, 139, 94, 0.12)',
    borderSubtle: 'rgba(30, 26, 38, 0.09)',
    borderStrong: 'rgba(30, 26, 38, 0.18)',
  },
};

export const typography = {
  fontDisplay: "'Fraunces', Georgia, serif",
  fontSans: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  fontMono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  sizes: {
    xs: 11,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 20,
    xxl: 24,
    display: 28,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const shelfMaterials = {
  walnut: {
    label: 'Nogueira Escura',
    top: '#3B2D24',
    edge: '#261D17',
    highlight: 'rgba(255, 224, 185, 0.12)',
  },
  oak: {
    label: 'Carvalho Claro',
    top: '#C8A986',
    edge: '#A3805B',
    highlight: 'rgba(255, 248, 232, 0.36)',
  },
  espresso: {
    label: 'Preta Fosca',
    top: '#242029',
    edge: '#16131A',
    highlight: 'rgba(245, 239, 230, 0.08)',
  },
} as const;

export interface SpineMetrics {
  width: number;
  height: number;
  bandPattern: 'classic' | 'minimal' | 'double' | 'framed';
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Calcula largura (proporcional às páginas) e altura sutilmente variada
 * de forma determinística para a lombada do livro na estante virtual.
 */
export function computeSpineMetrics(pages: number, seed: string): SpineMetrics {
  const safePages = Math.max(80, Math.min(pages || 280, 950));
  const widthRatio = (safePages - 80) / (950 - 80);
  const width = Math.round(28 + Math.pow(widthRatio, 0.72) * 26);

  const hash = hashString(seed);
  const height = 158 + (hash % 31); // 158px..188px

  const patterns: SpineMetrics['bandPattern'][] = ['classic', 'minimal', 'double', 'framed'];
  const bandPattern = patterns[hash % patterns.length];

  return { width, height, bandPattern };
}
