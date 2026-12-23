export const brand = {
  berkeleyBlue: '#003262',
  californiaGold: '#FDB515',
  medalist: '#C4820E',
  founders: '#3B7EA1',
  lawrence: '#00B0DA',
  lapLane: '#00A598',
} as const;

type Grad = readonly [string, string, ...string[]];

export type Palette = {
  scheme: 'light' | 'dark';
  bg: string;
  card: string;
  cardBorder: string;
  border: string;
  text: string;
  heading: string;
  muted: string;
  accentText: string;
  primary: string;
  onPrimary: string;
  tonal: string;
  tonalStrong: string;
  tonalText: string;
  chipOn: string;
  chipOnText: string;
  inputBg: string;
  focus: string;
  headerBg: string;
  goldSoft: string;
  goldSoftText: string;
  grayBg: string;
  grayText: string;
  danger: string;
  dangerBg: string;
  success: string;
  successBg: string;
  heroGradient: Grad;
  avatars: { grad: Grad; fg: string }[];
  shadow: string;
};

export const light: Palette = {
  scheme: 'light',
  bg: '#F3F6FA',
  card: '#FFFFFF',
  cardBorder: 'transparent',
  border: '#E3E9F1',
  text: '#0F1F33',
  heading: '#003262',
  muted: '#5A6B7F',
  accentText: '#003262',
  primary: '#003262',
  onPrimary: '#FFFFFF',
  tonal: '#EAF1F8',
  tonalStrong: '#D5E3F1',
  tonalText: '#003262',
  chipOn: '#003262',
  chipOnText: '#FFFFFF',
  inputBg: '#FFFFFF',
  focus: '#003262',
  headerBg: '#003262',
  goldSoft: '#FFE9A8',
  goldSoftText: '#7A5200',
  grayBg: '#ECEFF3',
  grayText: '#46535E',
  danger: '#B3261E',
  dangerBg: '#FBE9E7',
  success: '#2E7D32',
  successBg: '#E4F2E5',
  heroGradient: ['#00244A', '#003262', '#0F4C81'],
  avatars: [
    { grad: ['#FFD25A', '#FDB515', '#E8A20F'], fg: '#003262' },
    { grad: ['#00244A', '#003262', '#0F4C81'], fg: '#FDB515' },
    { grad: ['#D5E3F1', '#EAF1F8'], fg: '#003262' },
  ],
  shadow: '0 1px 2px rgba(0,50,98,0.06), 0 8px 24px rgba(0,50,98,0.07)',
};

export const dark: Palette = {
  scheme: 'dark',
  bg: '#04132A',
  card: '#0C2342',
  cardBorder: '#1D3D66',
  border: '#1D3D66',
  text: '#EEF4FB',
  heading: '#FFFFFF',
  muted: '#9FB6CF',
  accentText: '#7CC4F0',
  primary: '#2674C9',
  onPrimary: '#FFFFFF',
  tonal: '#12335C',
  tonalStrong: '#1B4678',
  tonalText: '#BFDDFB',
  chipOn: '#FDB515',
  chipOnText: '#003262',
  inputBg: '#081B36',
  focus: '#FDB515',
  headerBg: '#031B3A',
  goldSoft: '#3A2D08',
  goldSoftText: '#FFD25A',
  grayBg: '#1B2F4A',
  grayText: '#9FB6CF',
  danger: '#FF9C94',
  dangerBg: '#3B1714',
  success: '#7BD88F',
  successBg: '#12341D',
  heroGradient: ['#04132A', '#0B3C7A', '#00789E'],
  avatars: [
    { grad: ['#FFD25A', '#FDB515', '#E8A20F'], fg: '#003262' },
    { grad: ['#00B0DA', '#2674C9'], fg: '#04132A' },
    { grad: ['#00C9B7', '#00A598'], fg: '#04132A' },
  ],
  shadow: '0 8px 24px rgba(0,0,0,0.35)',
};

export const gradients = {
  gold: ['#FFD25A', '#FDB515', '#E8A20F'] as const,
  metallic: ['#FFE08A', '#FDB515', '#C4820E', '#FDB515'] as const,
};

export const fonts = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const type = { caption: 13, body: 15, heading: 20, title: 28 } as const;
export const layout = { maxWidth: 680 } as const;
