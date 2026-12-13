import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Plus } from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { PlutoTheme } from '@/theme/tokens';
import type { BankAccount } from '@/types/finance';

interface AccountChipProps {
  accounts: BankAccount[];
}

const CARD_WIDTH = 256;
const CARD_GAP = 12;

export function AccountChip({ accounts }: AccountChipProps) {
  const { width } = useWindowDimensions();
  const isEmpty = accounts.length === 0;
  const fullCardWidth = Math.max(256, width - PlutoTheme.spacing.screenPadding * 2);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionHeading}>ACCOUNTS</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + CARD_GAP}
        snapToAlignment="start"
        scrollEnabled={!isEmpty}
        contentContainerStyle={[
          styles.scrollContent,
          isEmpty && styles.scrollContentEmpty,
        ]}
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

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            router.push('/bank-accounts');
          }}
          accessibilityRole="button"
          accessibilityLabel="Add account"
          style={({ pressed }) => [
            styles.addCard,
            isEmpty && { width: fullCardWidth, minHeight: 108 },
            pressed && styles.addCardPressed,
          ]}
        >
          <Plus
            size={20}
            color={PlutoTheme.colors.textSecondary}
            strokeWidth={1.75}
          />
          <Text style={styles.addCardLabel}>
            {isEmpty ? 'Add your first bank account' : 'Add account'}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: PlutoTheme.spacing.lg,
  },
  sectionHeading: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textSecondary,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    marginBottom: 10,
  },
  scrollContent: {
    paddingLeft: 0,
    paddingRight: PlutoTheme.spacing.screenPadding,
    gap: CARD_GAP,
  },
  scrollContentEmpty: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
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
  addCard: {
    width: CARD_WIDTH,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: PlutoTheme.colors.glassBorder,
    borderRadius: PlutoTheme.radii.glass,
    padding: PlutoTheme.spacing.screenPadding,
    alignItems: 'center',
    justifyContent: 'center',
    gap: PlutoTheme.spacing.sm,
  },
  addCardPressed: {
    opacity: 0.65,
  },
  addCardLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
});
