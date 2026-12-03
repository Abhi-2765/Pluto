import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountText } from '@/components/ui/AmountText';
import { PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction, TransactionTone } from '@/types/finance';

const TONE_COLOR: Record<TransactionTone, string> = {
  expense: PlutoTheme.colors.red,
  income: PlutoTheme.colors.green,
  transfer: PlutoTheme.colors.blue,
  investment: PlutoTheme.colors.gold,
  neutral: PlutoTheme.colors.textSecondary,
};

interface TransactionRowProps {
  item: ActivityTransaction;
}

export function TransactionRow({ item }: TransactionRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.meta}
        </Text>
      </View>
      <AmountText
        amount={item.amount}
        showSign={item.showSign}
        style={[styles.amount, { color: TONE_COLOR[item.tone] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: PlutoTheme.spacing.rowHeight,
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
  },
  meta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
    marginTop: 2,
  },
  amount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    flexShrink: 0,
  },
});
