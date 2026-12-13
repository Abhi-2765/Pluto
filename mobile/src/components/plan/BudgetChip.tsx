import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountText } from '@/components/finance/AmountText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PlutoTheme } from '@/theme/tokens';
import type { BudgetItem } from '@/types/finance';

interface BudgetChipProps {
  budget: BudgetItem;
}

export function BudgetChip({ budget }: BudgetChipProps) {
  const ratio = budget.limit > 0 ? budget.spent / budget.limit : 0;
  const remaining = budget.limit - budget.spent;
  const isOver = remaining < 0;
  const isWarning = !isOver && ratio >= 0.8;

  const barColor = isOver
    ? PlutoTheme.colors.red
    : isWarning
      ? PlutoTheme.colors.amber
      : PlutoTheme.colors.green;

  const deltaColor = isOver
    ? PlutoTheme.colors.red
    : isWarning
      ? PlutoTheme.colors.amber
      : PlutoTheme.colors.green;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.name} numberOfLines={1}>
          {budget.name}
        </Text>
        <View style={styles.periodPill}>
          <Text style={styles.periodText}>
            {budget.recurrence.toUpperCase()} · {budget.periodLabel}
          </Text>
        </View>
      </View>

      <View style={styles.amountRow}>
        <View style={styles.spentWrap}>
          <AmountText
            amount={budget.spent}
            style={[
              styles.spentAmount,
              isOver && { color: PlutoTheme.colors.red },
            ]}
          />
          <Text style={styles.ofText}>of </Text>
          <AmountText amount={budget.limit} style={styles.limitAmount} />
        </View>

        <View style={styles.deltaWrap}>
          <AmountText
            amount={Math.abs(remaining)}
            style={[styles.deltaText, { color: deltaColor }]}
          />
          <Text style={[styles.deltaSuffix, { color: deltaColor }]}>
            {isOver ? ' over' : ' left'}
          </Text>
        </View>
      </View>

      <ProgressBar progress={ratio} color={barColor} height={6} />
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
    gap: 12,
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
  periodPill: {
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: PlutoTheme.radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  periodText: {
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
  spentWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  spentAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: PlutoTheme.colors.textPrimary,
  },
  ofText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    marginLeft: 6,
  },
  limitAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  deltaWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  deltaText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  deltaSuffix: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
  },
});
