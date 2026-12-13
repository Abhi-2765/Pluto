import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Eye, EyeOff, Landmark, Pencil } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AccountModal } from '@/components/accounts/AccountModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { TransactionRow } from '@/components/finance/TransactionRow';
import { useAccounts } from '@/hooks/useAccounts';
import { useHideBalances } from '@/hooks/useHideBalances';
import { PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction } from '@/types/finance';

interface AccountTxGroup {
  key: string;
  label: string;
  items: ActivityTransaction[];
}

export function AccountDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    accounts,
    monthTransactions,
    createAccount,
    updateAccount,
    deleteAccount,
  } = useAccounts();
  const { hidden, toggleHidden } = useHideBalances();

  const [editModalOpen, setEditModalOpen] = useState(false);

  const account = useMemo(
    () => accounts.find((acc) => acc.id === id) ?? null,
    [accounts, id]
  );

  const { txGroups, totalTxCount } = useMemo(() => {
    if (!account) {
      return { txGroups: [] as AccountTxGroup[], totalTxCount: 0 };
    }

    const groups: AccountTxGroup[] = [];
    let count = 0;

    for (let mIdx = monthTransactions.length - 1; mIdx >= 0; mIdx--) {
      const month = monthTransactions[mIdx];
      for (const group of month.groups) {
        const matched = group.items.filter(
          (tx) =>
            tx.accountId === account.id ||
            (tx.kind === 'transfer' &&
              (tx.title.endsWith(` → ${account.name}`) ||
                tx.title.startsWith(`${account.name} → `)))
        );
        if (matched.length > 0) {
          count += matched.length;
          groups.push({
            key: `${month.key}-${group.label}`,
            label: group.label,
            items: matched,
          });
        }
      }
    }

    return { txGroups: groups, totalTxCount: count };
  }, [account, monthTransactions]);

  const headerBar = (
    <View style={styles.topBar}>
      <View style={styles.topBarLeft}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <ArrowLeft
            size={20}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>
        <Text style={styles.topBarTitle}>ACCOUNT</Text>
      </View>

      <View style={styles.topBarActions}>
        <Pressable
          onPress={toggleHidden}
          accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
          accessibilityRole="button"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          {hidden ? (
            <EyeOff
              size={20}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          ) : (
            <Eye
              size={20}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          )}
        </Pressable>

        {account ? (
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setEditModalOpen(true);
            }}
            accessibilityLabel="Edit account"
            accessibilityRole="button"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Pencil
              size={20}
              color={PlutoTheme.colors.textPrimary}
              strokeWidth={1.75}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  if (!account) {
    return (
      <ScreenContainer>
        {headerBar}
        <View style={styles.notFoundBox}>
          <Text style={styles.notFoundText}>Account not found</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {headerBar}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Account Hero Card */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="accountGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.10" />
                <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#accountGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <View style={styles.heroMetaRow}>
              <View style={styles.heroKindWrap}>
                <Text style={styles.heroKind}>
                  {account.kind.toUpperCase()}
                </Text>
                {account.isPrimary ? (
                  <Text style={styles.primaryTag}>· PRIMARY</Text>
                ) : null}
              </View>
              <Text style={styles.txnCount}>
                {totalTxCount} {totalTxCount === 1 ? 'txn' : 'txns'}
              </Text>
            </View>

            <Text style={styles.accountName} numberOfLines={1}>
              {account.name}
            </Text>
            <AmountText amount={account.balance} style={styles.heroAmount} />
          </GlassCard>
        </View>

        {/* Associated Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>TRANSACTIONS</Text>

          {txGroups.length === 0 ? (
            <View style={styles.emptyBox}>
              <Landmark
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={styles.emptyTitle}>No transactions yet</Text>
              <Text style={styles.emptySubtitle}>
                Expenses, income, and transfers using this account will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.groupsWrap}>
              {txGroups.map((group) => (
                <View key={group.key} style={styles.groupBlock}>
                  <Text style={styles.groupLabel}>{group.label}</Text>
                  <View>
                    {group.items.map((item) => (
                      <View key={item.id}>
                        <TransactionRow item={item} />
                        <Divider />
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <AccountModal
        visible={editModalOpen}
        account={account}
        onClose={() => setEditModalOpen(false)}
        onCreate={createAccount}
        onUpdate={updateAccount}
        onDelete={(deletedId) => {
          deleteAccount(deletedId);
          router.back();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: PlutoTheme.spacing.md,
    paddingTop: PlutoTheme.spacing.sm,
    paddingBottom: PlutoTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: PlutoTheme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  backBtn: {
    width: PlutoTheme.spacing.minTouchTarget,
    height: PlutoTheme.spacing.minTouchTarget,
    marginLeft: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textPrimary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: -10,
  },
  iconBtn: {
    width: PlutoTheme.spacing.minTouchTarget,
    height: PlutoTheme.spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.65,
  },
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: PlutoTheme.spacing.lg,
  },
  notFoundText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 60,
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
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroKindWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroKind: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  primaryTag: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.green,
  },
  txnCount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.caption.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  accountName: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
    color: PlutoTheme.colors.textPrimary,
    marginTop: 2,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  section: {
    gap: PlutoTheme.spacing.sm,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  groupsWrap: {
    gap: PlutoTheme.spacing.md,
  },
  groupBlock: {
    gap: PlutoTheme.spacing.xs,
  },
  groupLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.caption.fontSize,
    lineHeight: PlutoTheme.typography.caption.lineHeight,
    color: PlutoTheme.colors.textSecondary,
    marginTop: 4,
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
    maxWidth: 280,
  },
});
