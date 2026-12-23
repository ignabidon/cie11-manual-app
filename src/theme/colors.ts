export type ThemeMode = 'light' | 'dark';

export interface AppPalette {
  mode: ThemeMode;
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryOn: string;
  accentTeal: string;
  codeBg: string;
  codeText: string;
  /** Pigmentos compartidos extraídos de la colección «Taller de luz» */
  artSand: string;
  artSky: string;
  artSkyLight: string;
  artSun: string;
  artLine: string;
  /** Colores reservados exclusivamente para avisos, errores y estados */
  warningBg: string;
  warningBorder: string;
  warningText: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
  successBg: string;
  successBorder: string;
  successText: string;
  scrim: string;
}

export const LIGHT_PALETTE: AppPalette = {
  mode: 'light',
  background: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F1ECE3',
  border: '#E2DACB',
  borderStrong: '#C9BFAE',
  textPrimary: '#1B2430',
  textSecondary: '#44505F',
  textMuted: '#5C6877',
  primary: '#24508A',
  primarySoft: '#EBF1FA',
  primaryOn: '#FFFFFF',
  accentTeal: '#13655F',
  codeBg: '#F1ECE3',
  codeText: '#1B2430',
  artSand: '#EBD3AE',
  artSky: '#BCD8EA',
  artSkyLight: '#E3EFF6',
  artSun: '#F2B84B',
  artLine: '#1B2430',
  warningBg: '#FFF6DE',
  warningBorder: '#E5C675',
  warningText: '#6E4700',
  dangerBg: '#FCECEB',
  dangerBorder: '#E8B3AF',
  dangerText: '#9E1F18',
  successBg: '#E7F4EC',
  successBorder: '#A7D7B8',
  successText: '#1D5E36',
  scrim: 'rgba(27, 36, 48, 0.45)',
};

export const DARK_PALETTE: AppPalette = {
  mode: 'dark',
  background: '#12161C',
  surface: '#1A2029',
  surfaceMuted: '#232B36',
  border: '#2E3745',
  borderStrong: '#414E61',
  textPrimary: '#EEF1F4',
  textSecondary: '#BAC3CE',
  textMuted: '#97A2B0',
  primary: '#94BAF5',
  primarySoft: '#1E2A3D',
  primaryOn: '#12161C',
  accentTeal: '#6FD0C6',
  codeBg: '#232B36',
  codeText: '#EEF1F4',
  artSand: '#5E4F37',
  artSky: '#2B465B',
  artSkyLight: '#17222E',
  artSun: '#D9A441',
  artLine: '#D8E0EA',
  warningBg: '#2A2212',
  warningBorder: '#5A4720',
  warningText: '#FFD98A',
  dangerBg: '#2D1719',
  dangerBorder: '#5E2C30',
  dangerText: '#FFB4AB',
  successBg: '#182B21',
  successBorder: '#2E5740',
  successText: '#8CE0AA',
  scrim: 'rgba(5, 8, 12, 0.65)',
};

export function getPalette(mode: ThemeMode): AppPalette {
  return mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}
