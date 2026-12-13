import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AmountText } from '@/components/finance/AmountText';
import { GlassCard } from '@/components/ui/GlassCard';
import { PlutoTheme } from '@/theme/tokens';
import { CATEGORY_META_MAP } from '@/theme/visuals';
import type { InvestmentItem } from '@/types/finance';

interface HoldingHeroCardProps {
  holding: InvestmentItem;
}

export function HoldingHeroCard({ holding }: HoldingHeroCardProps) {
  const meta = CATEGORY_META_MAP[holding.category];
  const Icon = meta.Icon;

  return (
    <View style={styles.heroWrap}>
      <Svg
        width="100%"
        height="100%"
        style={styles.heroGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="holdingGlow" cx="28%" cy="35%" r="68%">
            <Stop offset="0%" stopColor={meta.color} stopOpacity="0.10" />
            <Stop offset="100%" stopColor={meta.color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#holdingGlow)" />
      </Svg>

      <GlassCard contentStyle={styles.heroCard}>
        <View style={styles.heroCatRow}>
          <View style={styles.heroCatLeft}>
            <Icon size={16} color={meta.color} strokeWidth={1.75} />
            <Text style={styles.heroCatLabel}>
              {holding.category.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.txnCount}>
            {holding.transactions.length}{' '}
            {holding.transactions.length === 1 ? 'txn' : 'txns'}
          </Text>
        </View>

        <Text style={styles.holdingTitle}>{holding.name}</Text>
        <AmountText amount={holding.invested} style={styles.heroAmount} />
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
    gap: 6,
  },
  heroCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroCatLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroCatLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  txnCount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  holdingTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
    color: PlutoTheme.colors.textPrimary,
    marginTop: 2,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
});
