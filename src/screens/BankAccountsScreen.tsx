import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Landmark } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AccountModal } from '@/components/accounts/AccountModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/ui/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { useAccounts } from '@/hooks/useAccounts';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';
import type { BankAccount } from '@/types/finance';

export function BankAccountsScreen() {
  const {
    accounts,
    totalBalance,
    createAccount,
    updateAccount,
    deleteAccount,
  } = useAccounts();
  const { registerHandler } = useQuickAdd();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(
    null
  );

  const openCreateModal = useCallback(() => {
    setEditingAccount(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((account: BankAccount) => {
    void Haptics.selectionAsync();
    setEditingAccount(account);
    setModalOpen(true);
  }, []);

  useEffect(() => {
    return registerHandler('bank-account', openCreateModal);
  }, [registerHandler, openCreateModal]);

  return (
    <ScreenContainer showFloatingAdd>
      <TopBar title="BANK ACCOUNTS" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Total Liquid Balance Hero Chip */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="liquidGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.10" />
                <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#liquidGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <Text style={styles.heroLabel}>TOTAL LIQUID BALANCE</Text>
            <AmountText amount={totalBalance} style={styles.heroAmount} />
          </GlassCard>
        </View>

        {/* Individual Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>ACCOUNTS</Text>
            {accounts.length > 0 ? (
              <Text style={styles.sectionHint}>TAP TO EDIT</Text>
            ) : null}
          </View>

          {accounts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Landmark
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={styles.emptyTitle}>No accounts yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the button below to add your first account.
              </Text>
            </View>
          ) : (
            <View>
              {accounts.map((account) => (
                <View key={account.id}>
                  <Pressable
                    onPress={() => openEditModal(account)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${account.name}`}
                    style={({ pressed }) => [
                      styles.accountRow,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View style={styles.rowLeft}>
                      <Text style={styles.accountName} numberOfLines={1}>
                        {account.name}
                      </Text>
                      <View style={styles.metaRow}>
                        <Text style={styles.accountKind} numberOfLines={1}>
                          {account.kind}
                        </Text>
                        {account.isPrimary ? (
                          <Text style={styles.primaryTag}>· Primary</Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.rowRight}>
                      <AmountText
                        amount={account.balance}
                        style={styles.accountBalance}
                      />
                      <ChevronRight
                        size={16}
                        color={PlutoTheme.colors.textSecondary}
                        strokeWidth={1.75}
                      />
                    </View>
                  </Pressable>
                  <Divider />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <AccountModal
        visible={modalOpen}
        account={editingAccount}
        onClose={() => setModalOpen(false)}
        onCreate={createAccount}
        onUpdate={updateAccount}
        onDelete={deleteAccount}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: PlutoTheme.spacing.lg,
  },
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
    gap: PlutoTheme.spacing.xs,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  section: {
    gap: PlutoTheme.spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  sectionHint: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  accountRow: {
    minHeight: 68,
    paddingVertical: PlutoTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  accountName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountKind: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 1,
  },
  primaryTag: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.green,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  accountBalance: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  emptyBox: {
    paddingVertical: PlutoTheme.spacing.xl,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
    marginTop: 4,
  },
  emptySubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
});
