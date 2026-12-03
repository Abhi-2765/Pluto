import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AmountText } from '@/components/ui/AmountText';
import { PlutoTheme } from '@/theme/tokens';
import type { BankAccount } from '@/types/finance';

interface AccountChipProps {
  accounts: BankAccount[];
}

const CARD_WIDTH = 256;
const CARD_GAP = 12;

export function AccountChip({ accounts }: AccountChipProps) {
  return (
    <View style={styles.section}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + CARD_GAP}
        snapToAlignment="start"
        contentContainerStyle={styles.scrollContent}
      >
        {accounts.map((account) => (
          <View key={account.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.bankName} numberOfLines={1}>
                {account.name}
              </Text>
              <Text style={styles.accountKind}>{account.kind}</Text>
            </View>
            <AmountText amount={account.balance} style={styles.balance} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: PlutoTheme.spacing.lg,
  },
  scrollContent: {
    paddingLeft: 0,
    paddingRight: PlutoTheme.spacing.screenPadding,
    gap: CARD_GAP,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    padding: PlutoTheme.spacing.screenPadding,
    justifyContent: 'space-between',
    gap: PlutoTheme.spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: PlutoTheme.spacing.sm,
  },
  bankName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  accountKind: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  balance: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.9,
    color: PlutoTheme.colors.gold,
  },
});
