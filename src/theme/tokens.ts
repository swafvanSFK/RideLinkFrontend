export const RideTheme = {
  colors: {
    // Primary Deep Forest & Soft Mint-Sage Accents
    primary: '#0F3325',
    primaryLight: '#2D7A56',
    primarySoft: '#E2F2E6',
    accent: '#9AE064',
    accentDark: '#559E32',
    accentSoft: '#E3F7D4',

    // Soft Pastel Mint-White Backgrounds (matching flowing wave background)
    background: '#F4FAF5',
    surface: 'rgba(255, 255, 255, 0.92)',
    surfaceSolid: '#FFFFFF',
    surfaceMuted: '#EBF5ED',
    surfaceBorder: '#D2E6D7',

    // Typography
    text: '#0F261D',
    textSecondary: '#475E54',
    textMuted: '#6C8277',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#0F261D',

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
