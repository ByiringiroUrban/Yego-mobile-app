import { Platform, TextStyle, ViewStyle } from 'react-native';

/**
 * Genda design system.
 *
 * Brand direction: "highland calm" — a deep emerald primary drawn from Rwanda's
 * hills, a warm sunrise amber accent, and generous white space. All UI tokens
 * live here so the palette can be retuned in one place.
 */

export const palette = {
  emerald900: '#04352B',
  emerald800: '#074A3D',
  emerald700: '#0A5749',
  emerald600: '#0C6B58', // primary
  emerald500: '#12836C',
  emerald400: '#2AA089',
  emerald300: '#6FC3B1',
  emerald200: '#A9DCD0',
  emerald100: '#D7EFE8',
  emerald50: '#EDF7F4',

  amber700: '#B47510',
  amber600: '#DE9416',
  amber500: '#F4B33D', // accent
  amber200: '#FBE3B0',
  amber50: '#FEF7E8',

  ink: '#0B1B17',
  inkSoft: '#334740',
  inkMuted: '#5F746C',
  inkFaint: '#8CA098',

  white: '#FFFFFF',
  background: '#F5F8F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F0F4F2',
  border: '#E2EAE6',
  borderStrong: '#CFDBD6',

  success: '#17915F',
  successSoft: '#E4F5EC',
  danger: '#D2453F',
  dangerSoft: '#FBEAE8',
  warning: '#C98413',
  warningSoft: '#FCF2DE',
  info: '#2F6FE0',
  infoSoft: '#E8F0FE',

  mapBase: '#F1F5F2',
  mapBlock: '#E6EDE8',
  mapBlockAlt: '#DEE7E1',
  mapRoad: '#FFFFFF',
  mapRoadEdge: '#DCE5E0',
  mapWater: '#CFE3EA',
  mapPark: '#D9E9DC',
  mapLabel: '#8CA098',
} as const;

export const colors = {
  primary: palette.emerald600,
  primaryDark: palette.emerald800,
  primaryDeep: palette.emerald900,
  primaryLight: palette.emerald400,
  primarySoft: palette.emerald100,
  primaryFaint: palette.emerald50,

  accent: palette.amber500,
  accentDark: palette.amber600,
  accentSoft: palette.amber50,

  text: palette.ink,
  textSoft: palette.inkSoft,
  textMuted: palette.inkMuted,
  textFaint: palette.inkFaint,
  textOnPrimary: palette.white,

  background: palette.background,
  surface: palette.surface,
  surfaceMuted: palette.surfaceMuted,
  border: palette.border,
  borderStrong: palette.borderStrong,
  overlay: 'rgba(4, 24, 20, 0.42)',
  scrim: 'rgba(4, 24, 20, 0.06)',

  success: palette.success,
  successSoft: palette.successSoft,
  danger: palette.danger,
  dangerSoft: palette.dangerSoft,
  warning: palette.warning,
  warningSoft: palette.warningSoft,
  info: palette.info,
  infoSoft: palette.infoSoft,
} as const;

/** Linear gradients used by branding surfaces. */
export const gradients = {
  brand: ['#0C6B58', '#074A3D'] as const,
  brandBright: ['#12836C', '#0A5749'] as const,
  splash: ['#0A5749', '#04352B'] as const,
  warm: ['#F4B33D', '#DE9416'] as const,
  fadeToSurface: ['rgba(245,248,246,0)', 'rgba(245,248,246,0.92)', '#F5F8F6'] as const,
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  xs: 8,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
  xxxl: 34,
  full: 999,
} as const;

export const fontFamily = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

type TypeToken = Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight' | 'letterSpacing' | 'fontWeight'>;

export const typography: Record<
  'display' | 'h1' | 'h2' | 'h3' | 'title' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'overline' | 'mono',
  TypeToken
> = {
  display: { fontFamily: fontFamily.extrabold, fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  h1: { fontFamily: fontFamily.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
  h2: { fontFamily: fontFamily.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4 },
  h3: { fontFamily: fontFamily.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  title: { fontFamily: fontFamily.semibold, fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  body: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 21 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 21 },
  label: { fontFamily: fontFamily.semibold, fontSize: 12.5, lineHeight: 17, letterSpacing: 0.1 },
  caption: { fontFamily: fontFamily.medium, fontSize: 11.5, lineHeight: 16, letterSpacing: 0.1 },
  overline: { fontFamily: fontFamily.bold, fontSize: 10.5, lineHeight: 14, letterSpacing: 1.1 },
  mono: { fontFamily: fontFamily.bold, fontSize: 16, lineHeight: 22, letterSpacing: 2 },
};

export const shadows = {
  none: {} as ViewStyle,
  card: {
    shadowColor: '#072A23',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  } as ViewStyle,
  raised: {
    shadowColor: '#072A23',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  } as ViewStyle,
  sheet: {
    shadowColor: '#04201A',
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
    elevation: 12,
  } as ViewStyle,
  pill: {
    shadowColor: '#04201A',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  } as ViewStyle,
};

/** Minimum tappable size, per platform accessibility guidance. */
export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 };

export const isWeb = Platform.OS === 'web';
