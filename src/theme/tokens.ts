export const RideTheme = {
  colors: {
    // Primary Forest Green & Lime Accents
    primary: '#1B4332',
    primaryLight: '#2D6A4F',
    primarySoft: '#E6F0EC',
    accent: '#A3E635',
    accentDark: '#65A30D',
    accentSoft: '#ECFCCB',

    // Warm Light Backgrounds
    background: '#FAF8F3',
    surface: '#FFFFFF',
    surfaceMuted: '#F3EFE6',
    surfaceBorder: '#E5DEC9',

    // Typography
    text: '#14231C',
    textSecondary: '#4E5D55',
    textMuted: '#7B8780',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#14231C',

    // Semantic Status
    success: '#15803D',
    successSoft: '#DCFCE7',
    warning: '#B45309',
    warningSoft: '#FEF3C7',
    danger: '#B91C1C',
    dangerSoft: '#FEE2E2',
    info: '#0F766E',
    infoSoft: '#CCFBF1',
    stale: '#D97706',
    offline: '#6B7280',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 8,
    md: 14,
    lg: 20,
    xl: 28,
    pill: 999,
  },
  touchTarget: {
    minHeight: 48,
  },
  shadow: {
    card: {
      shadowColor: '#14231C',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
  },
} as const;
