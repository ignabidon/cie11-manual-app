/**
 * Tokens tipográficos, espaciales y de accesibilidad del tema «Taller de luz».
 * IMPORTANTE (Android): cuando fontFamily apunta a una variante bold/semibold
 * cargada con useFonts, debe usarse fontWeight: 'normal' para evitar fallback.
 */
export const FONT_KEYS = {
  sans: 'AtkinsonRegular',
  sansBold: 'AtkinsonBold',
  mono: 'PlexMonoMedium',
  monoBold: 'PlexMonoSemiBold',
  display: 'FrauncesSemiBold',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Área táctil mínima recomendada (WCAG / Material / HIG) */
export const TOUCH_TARGET_MIN = 48;

/** Límites de ampliación de texto para preservar legibilidad sin romper layouts */
export const FONT_MULTIPLIERS = {
  chrome: 1.45,
  badge: 1.6,
  body: 2.2,
} as const;

/** Ancho máximo del contenedor central en tablets o web */
export const CONTENT_MAX_WIDTH = 860;
