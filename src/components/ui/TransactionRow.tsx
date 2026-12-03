import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  ArrowUp,
  Car,
  Coffee,
  Fuel,
  ShoppingBag,
  Tv,
  Wifi,
} from 'lucide-react-native';

import { AmountText } from '@/components/ui/AmountText';
import { PlutoTheme } from '@/theme/tokens';
import type {
  ActivityTransaction,
  TransactionIconKey,
  TransactionTone,
} from '@/types/finance';

const TONE_COLOR: Record<TransactionTone, string> = {
  expense: PlutoTheme.colors.red,
  income: PlutoTheme.colors.green,
  transfer: PlutoTheme.colors.blue,
  investment: PlutoTheme.colors.gold,
  neutral: PlutoTheme.colors.textSecondary,
};

const ICON_MAP: Record<
  TransactionIconKey,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  coffee: Coffee,
  bag: ShoppingBag,
  transfer: ArrowRight,
  income: ArrowUp,
  fuel: Fuel,
  car: Car,
  tv: Tv,
  wifi: Wifi,
};

interface TransactionRowProps {
  item: ActivityTransaction;
}

export function TransactionRow({ item }: TransactionRowProps) {
  const Icon = item.icon ? ICON_MAP[item.icon] : null;
  const iconColor =
    item.tone === 'income'
      ? PlutoTheme.colors.green
      : item.tone === 'transfer'
        ? PlutoTheme.colors.blue
        : PlutoTheme.colors.textSecondary;

  return (
    <View style={styles.row}>
      <View style={styles.leftRow}>
        {Icon ? (
          <Icon size={20} color={iconColor} strokeWidth={1.75} />
        ) : null}
        <View style={styles.leftText}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            {item.badge ? (
              <Text style={styles.badge}>{item.badge}</Text>
            ) : null}
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {item.meta}
          </Text>
        </View>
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
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  leftText: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  badge: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.caption.fontSize,
    lineHeight: PlutoTheme.typography.caption.lineHeight,
    color: PlutoTheme.colors.textSecondary,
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
