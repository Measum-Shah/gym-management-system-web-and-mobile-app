import { Platform } from 'react-native';

export const FONT_DISPLAY = Platform.OS === 'web' ? '"Barlow Condensed", sans-serif' : undefined;
export const FONT_MONO = Platform.OS === 'web' ? '"JetBrains Mono", monospace' : undefined;

export const COLORS = {
  bg: '#121214',
  surface: '#1A1A1E',
  surfaceMuted: '#222228',
  border: '#2E2E35',
  borderStrong: '#3F3F46',
  ink: '#F4F4F5',
  muted: '#A1A1AA',
  primary: '#16A34A',
  primaryBright: '#22C55E',
  primaryLight: '#14532D',
  accent: '#EA580C',
  accentLight: '#431407',
  danger: '#DC2626',
  dangerLight: '#450A0A',
  info: '#2563EB',
  infoLight: '#172554',
};

export const STATUS_COLORS = {
  Active: { bg: '#16A34A', text: '#121214' },
  Normal: { bg: '#16A34A', text: '#121214' },
  Low: { bg: '#16A34A', text: '#121214' },
  paid: { bg: '#16A34A', text: '#121214' },
  VERIFIED: { bg: '#16A34A', text: '#121214' },
  'Expiring Soon': { bg: '#EA580C', text: '#121214' },
  Overweight: { bg: '#EA580C', text: '#121214' },
  Medium: { bg: '#EA580C', text: '#121214' },
  pending_verification: { bg: '#EA580C', text: '#121214' },
  Expired: { bg: '#DC2626', text: '#F4F4F5' },
  Obese: { bg: '#DC2626', text: '#F4F4F5' },
  High: { bg: '#DC2626', text: '#F4F4F5' },
  rejected: { bg: '#DC2626', text: '#F4F4F5' },
  Underweight: { bg: '#2563EB', text: '#F4F4F5' },
  Frozen: { bg: '#27272A', text: '#D4D4D8' },
  Pending: { bg: '#27272A', text: '#A1A1AA' },
};
