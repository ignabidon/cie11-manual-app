export interface AppPalette {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryOn: string;
  accentTeal: string;
  warningBg: string;
  warningText: string;
  dangerBg: string;
  dangerText: string;
  codeBg: string;
  codeText: string;
}

export const LIGHT_PALETTE: AppPalette = {
  background: '#F4F7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3F7',
  border: '#D8E2EB',
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  primary: '#0B5CAB',
  primarySoft: '#E0EEFF',
  primaryOn: '#FFFFFF',
  accentTeal: '#0F766E',
  warningBg: '#FEF3C7',
  warningText: '#92400E',
  dangerBg: '#FEE2E2',
  dangerText: '#991B1B',
  codeBg: '#0F172A',
  codeText: '#F8FAFC',
};

export const DARK_PALETTE: AppPalette = {
  background: '#0B111B',
  surface: '#131C2B',
  surfaceMuted: '#1B273B',
  border: '#26354D',
  textPrimary: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#3898FF',
  primarySoft: '#163256',
  primaryOn: '#06101E',
  accentTeal: '#2DD4BF',
  warningBg: '#3B2A0E',
  warningText: '#FCD34D',
  dangerBg: '#3B1419',
  dangerText: '#FCA5A5',
  codeBg: '#1E293B',
  codeText: '#E2E8F0',
};
