import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountText } from '@/components/ui/AmountText';
import { CategoryBadge, withHexAlpha } from '@/components/ui/CategoryIcon';
import { SYSTEM_TX_META } from '@/data/mockCategories';
import { PlutoTheme } from '@/theme/tokens';
import type {
  ActivityTransaction,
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
}

export function TransactionRow({ item }: TransactionRowProps) {
  const isPlaceholder = item.tone === 'neutral' && !item.emoji;
  const resolvedEmoji = item.emoji ?? TONE_DEFAULT_EMOJI[item.tone];
  const accentColor = item.categoryColor ?? TONE_COLOR[item.tone];

  const metaLine =
    item.note &&
    item.note.trim().length > 0 &&
    !item.meta.toLowerCase().includes(item.note.trim().toLowerCase()) &&
    item.title.toLowerCase() !== item.note.trim().toLowerCase()
      ? `${item.meta} · ${item.note.trim()}`
      : item.meta;

  return (
    <View style={styles.row}>
      <View style={styles.leftRow}>
        {!isPlaceholder ? (
          <CategoryBadge
            emoji={resolvedEmoji}
            color={accentColor}
            size={42}
            emojiSize={20}
          />
        ) : null}

        <View style={styles.leftText}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            {item.badge ? (
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: withHexAlpha(accentColor, 0.12),
                    borderColor: withHexAlpha(accentColor, 0.25),
                  },
                ]}
              >
                <Text style={[styles.badgeText, { color: accentColor }]}>
                  {item.badge}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {metaLine}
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
    alignItems: 'center',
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
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 0,
  },
  badgeText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    lineHeight: 13,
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
