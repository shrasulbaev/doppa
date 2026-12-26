import { Platform } from 'react-native';

// Небо и ворота Кашгара, тёплая бумага и бирюзовые изразцы.

export const colors = {
  blue: '#116CC1',
  blueDark: '#114E86',
  flag: '#4FA0DC',
  tint: '#E2F0FB',
  line: '#D7E4EE',
  bg: '#EFF6FC',
  card: '#FFFFFF',
  ink: '#172E4C',
  muted: '#50647C',
  red: '#C72F4A',
  redDark: '#97213B',
  redTint: '#FBE3E6',
  gold: '#F6A628',
  goldTint: '#FDF0D6',
  goldInk: '#6B4600',
  apricotInk: '#9A4E0C',
  ok: '#087955',
  okDark: '#146B44',
  okTint: '#D9F1E9',
  okInk: '#0A5E4A',
  meadow: '#D6ECC8',
  paper: '#FFFAF0',
  rule: '#EEDFC8',
  tile: '#0B4856',
  sea: '#086A70',
  mint: '#99F2D1',
  road: '#DDB878',
};

export const fonts = {
  semi: 'Nunito_600SemiBold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
  book: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  arabic: 'NotoNaskhArabic_400Regular',
};

export const avatarNames = { alim: 'Алим', raihan: 'Райхан' } as const;
