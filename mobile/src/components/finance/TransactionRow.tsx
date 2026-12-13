import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountText } from '@/components/finance/AmountText';
import { CategoryBadge } from '@/components/finance/CategoryIcon';
import { SYSTEM_TX_META } from '@/theme/visuals';
import { PlutoTheme } from '@/theme/tokens';
import type {
  ActivityTransaction,
  CategoryIconName,
  TransactionTone,
} from '@/types/finance';

const TONE_COLOR: Record<TransactionTone, string> = {
  expense: PlutoTheme.colors.red,
  income: PlutoTheme.colors.green,
  transfer: PlutoTheme.colors.blue,
  investment: PlutoTheme.colors.gold,
  neutral: PlutoTheme.colors.textSecondary,
};

const TONE_DEFAULT_EMOJI: Record<TransactionTone, string> = {
  expense: SYSTEM_TX_META.expense.emoji,
  income: SYSTEM_TX_META.income.emoji,
  transfer: SYSTEM_TX_META.transfer.emoji,
  investment: '📈',
  neutral: '•',
};

interface TransactionRowProps {
  item: ActivityTransaction;
  icon?: CategoryIconName;
}

export function TransactionRow({ item, icon }: TransactionRowProps) {
  const isPlaceholder = item.tone === 'neutral' && !item.emoji;
  const resolvedEmoji = item.emoji ?? TONE_DEFAULT_EMOJI[item.tone];
  const isInvestment = item.tone === 'investment' || item.kind === 'investment';
  const accentColor = isInvestment
    ? PlutoTheme.colors.gold
    : item.categoryColor ?? TONE_COLOR[item.tone];

  const subtitle = (
    item.categoryName ??
    item.meta.split(' · ')[0] ??
    ''
  ).trim();

  return (
    <View style={styles.row}>
      <View style={styles.leftRow}>
        {!isPlaceholder ? (
          <CategoryBadge
            icon={icon}
            emoji={resolvedEmoji}
            color={accentColor}
            size={42}
            emojiSize={20}
          />
        ) : null}

        <View style={styles.leftText}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          {subtitle ? (
            <Text style={styles.meta} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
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
