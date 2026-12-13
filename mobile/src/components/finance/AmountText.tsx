import React from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { useHideBalances } from '@/hooks/useHideBalances';
import { formatINR, PlutoTheme } from '@/theme/tokens';

interface AmountTextProps {
  amount: number;
  showSign?: boolean;
  style?: StyleProp<TextStyle>;
  respectPrivacy?: boolean;
}

export function AmountText({
  amount,
  showSign = false,
  style,
  respectPrivacy = true,
}: AmountTextProps) {
  const { hidden } = useHideBalances();
  const isMasked = respectPrivacy && hidden;

  return (
    <Text
      style={[styles.tabular, style, isMasked && styles.masked]}
      accessibilityLabel={isMasked ? 'Hidden amount' : undefined}
    >
      {isMasked ? '₹ ••••' : formatINR(amount, showSign)}
    </Text>
  );
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: PlutoTheme.typography.amount.fontVariant,
  },
  masked: {
    opacity: 0.6,
    letterSpacing: 1.5,
  },
});
