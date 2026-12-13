import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { PlutoTheme } from '@/theme/tokens';

interface PortfolioHeroCardProps {
  totalInvested: number;
  holdingsCount: number;
  activeSipCount: number;
  nextSipLabel?: string | null;
}

export function PortfolioHeroCard({
  totalInvested,
  holdingsCount,
  activeSipCount,
  nextSipLabel,
}: PortfolioHeroCardProps) {
  return (
    <View style={styles.heroWrap}>
      <Svg
        width="100%"
        height="100%"
        style={styles.heroGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="investGlow" cx="30%" cy="35%" r="68%">
            <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.09" />
            <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#investGlow)" />
      </Svg>

      <GlassCard contentStyle={styles.heroCard}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroLabel}>TOTAL INVESTED</Text>
          <Text style={styles.holdingsCount}>
            {holdingsCount} {holdingsCount === 1 ? 'holding' : 'holdings'}
          </Text>
        </View>

        <AmountText amount={totalInvested} style={styles.heroAmount} />

        <Divider style={styles.heroDivider} />

        <View style={styles.heroFooter}>
          <Text style={styles.footerMuted}>
            {activeSipCount} active {activeSipCount === 1 ? 'SIP' : 'SIPs'}
          </Text>
          <Text style={styles.footerAccent}>
            {activeSipCount > 0
              ? nextSipLabel
                ? `Next SIP · ${nextSipLabel}`
                : `${activeSipCount} active`
              : 'No active SIPs'}
          </Text>
        </View>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    position: 'relative',
  },
  heroGlow: {
    position: 'absolute',
    top: -18,
    left: -18,
    right: -18,
    bottom: -18,
  },
  heroCard: {
    gap: PlutoTheme.spacing.xs,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  holdingsCount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  heroDivider: {
    marginTop: PlutoTheme.spacing.md,
    marginBottom: PlutoTheme.spacing.sm,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerMuted: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  footerAccent: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.green,
  },
});
