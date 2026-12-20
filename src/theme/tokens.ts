export const RideTheme = {
  colors: {
    // Primary Forest Green & Fresh Lime Accents
    primary: '#03311F',
    primaryLight: '#14963B',
    primarySoft: '#E4F5E2',
    accent: '#A8E64A',
    accentDark: '#65A30D',
    accentSoft: '#DCF8C6',

    // Soft Mint-White Backgrounds
    background: '#F3FAF1',
    surface: 'rgba(255, 255, 255, 0.90)',
    surfaceSolid: '#FFFFFF',
    surfaceMuted: '#EAF4E7',
    surfaceBorder: '#D5E6D1',

    // Typography
    text: '#0D241B',
    textSecondary: '#465B51',
    textMuted: '#6A7F74',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#0D241B',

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
    lg: 22,
    xl: 28,
    pill: 999,
  },
  touchTarget: {
    minHeight: 48,
  },
  shadow: {
    card: {
      shadowColor: '#0D3B28',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
      elevation: 3,
    },
    floating: {
      shadowColor: '#0D3B28',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.1,
      shadowRadius: 22,
      elevation: 8,
    },
  },
} as const;
