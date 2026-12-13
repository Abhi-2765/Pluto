import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Landmark } from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PlutoTheme } from '@/theme/tokens';
import type { GoalItem } from '@/types/finance';

interface GoalChipProps {
  goal: GoalItem;
}

export function GoalChip({ goal }: GoalChipProps) {
  const ratio = goal.target > 0 ? goal.saved / goal.target : 0;
  const pct = Math.min(100, Math.round(ratio * 100));

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.name} numberOfLines={1}>
          {goal.name}
        </Text>
        <View style={styles.targetPill}>
          <Text style={styles.targetText}>TARGET · {goal.targetDate}</Text>
        </View>
      </View>

      <View style={styles.amountRow}>
        <View style={styles.savedWrap}>
          <AmountText amount={goal.saved} style={styles.savedAmount} />
          <Text style={styles.ofText}>of </Text>
          <AmountText amount={goal.target} style={styles.targetAmount} />
        </View>

        <Text style={styles.pctText}>{pct}%</Text>
      </View>

      <ProgressBar progress={ratio} color={PlutoTheme.colors.gold} height={6} />

      <View style={styles.whereRow}>
        <View style={styles.whereLeft}>
          <Landmark
            size={14}
            color={PlutoTheme.colors.textSecondary}
            strokeWidth={1.75}
          />
          <Text style={styles.whereText} numberOfLines={1}>
            {goal.whereSaving}
          </Text>
        </View>

        {goal.monthlyPace ? (
          <View style={styles.paceWrap}>
            <AmountText amount={goal.monthlyPace} style={styles.paceAmount} />
            <Text style={styles.paceSuffix}>/mo</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    padding: PlutoTheme.spacing.md,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  name: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  targetPill: {
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: PlutoTheme.radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  targetText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.9,
    color: PlutoTheme.colors.textSecondary,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  savedWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  savedAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: PlutoTheme.colors.gold,
  },
  ofText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    marginLeft: 6,
  },
  targetAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  pctText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.gold,
  },
  whereRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 2,
  },
  whereLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  whereText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 1,
  },
  paceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  paceAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textPrimary,
  },
  paceSuffix: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
});
