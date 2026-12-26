/**
 * Zentrale Farb- und Größenwerte für den dunklen "X-Ray"-Look der App.
 */
export const theme = {
  bg: '#05080f',
  panel: 'rgba(10, 16, 28, 0.92)',
  panelBorder: 'rgba(94, 234, 212, 0.18)',
  text: '#e6f1ff',
  textDim: '#8ba3c7',
  accent: '#22d3ee',
  accentSoft: 'rgba(34, 211, 238, 0.14)',
  danger: '#f87171',
  success: '#4ade80',

  // Skelett-Overlay-Farben
  bone: '#eaf6ff',
  boneGlow: '#67e8f9',

  chip: 'rgba(148, 190, 255, 0.10)',
  chipActive: 'rgba(34, 211, 238, 0.22)',
  chipBorder: 'rgba(148, 190, 255, 0.25)',
  chipActiveBorder: '#22d3ee',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;
