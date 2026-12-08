export const PlutoTheme = {
  colors: {
    canvas: '#080808',
    surfaceRaised: '#141416',
    surfaceHigh: '#262626',
    glassFill: 'rgba(22, 22, 24, 0.68)',
    glassDrawer: 'rgba(18, 18, 20, 0.82)',
    scrim: 'rgba(0, 0, 0, 0.60)',

    hairline: 'rgba(255, 255, 255, 0.08)',
    glassBorder: 'rgba(255, 255, 255, 0.12)',

    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E8E',
    textOnGreen: '#080808',

    green: '#00E57A',   // Positive values, primary CTA, active nav
    gold: '#E8C468',    // Net worth & long-term goals only
    blue: '#2F6BFF',    // Charts & transfers only
    red: '#FF4D4D',     // Expenses, negative deltas, over-budget
    amber: '#F5A623',   // Budget warning (80%-99%)
  },

  typography: {
    fontFamily: {
      regular: 'PlusJakartaSans_400Regular',
      medium: 'PlusJakartaSans_500Medium',
      semiBold: 'PlusJakartaSans_600SemiBold',
      bold: 'PlusJakartaSans_700Bold',
    },
    hero: {
      fontSize: 40,
      lineHeight: 46,
      letterSpacing: -1.2,
      fontVariant: ['tabular-nums'] as const,
    },
    screenTitle: {
      fontSize: 28,
      lineHeight: 34,
      letterSpacing: -0.5,
    },
    sectionLabel: {
      fontSize: 11,
      lineHeight: 14,
      letterSpacing: 1.3,
      textTransform: 'uppercase' as const,
    },
    body: {
      fontSize: 16,
      lineHeight: 22,
    },
    secondary: {
      fontSize: 14,
      lineHeight: 20,
    },
    caption: {
      fontSize: 12,
      lineHeight: 16,
    },
    amount: {
      fontVariant: ['tabular-nums'] as const,
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    screenPadding: 20,
    lg: 24,
    xl: 32,
    rowHeight: 56,
    minTouchTarget: 48,
  },

  radii: {
    none: 0,
    sm: 8,
    glass: 16,
    nav: 20,
    full: 9999,
  },

  glass: {
    blurIntensity: 20,
    tint: 'dark' as const,
    borderWidth: 1,
  },
} as const;

/** Format INR with Indian grouping, preserving up to 2 decimal places when fractional. */
export function formatINR(amount: number, showSign = false): string {
  const rounded = Math.round(amount * 100) / 100;
  const abs = Math.abs(rounded);
  const formatted = abs.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });
  if (rounded < 0) return `-₹${formatted}`;
  if (showSign && rounded > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}
