import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { LedgerFilter } from '@/components/transactions/LedgerFilter';
import { MonthSummaryCard } from '@/components/transactions/MonthSummaryCard';
import { SpendingPieCard } from '@/components/transactions/SpendingPieCard';
import { Divider } from '@/components/ui/Divider';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { useAccounts } from '@/hooks/useAccounts';
import { PlutoTheme } from '@/theme/tokens';
import type { LedgerFilterOption, TransactionKind } from '@/types/finance';

const FILTER_TO_KIND: Record<
  Exclude<LedgerFilterOption, 'All'>,
  TransactionKind
> = {
  Expenses: 'expense',
  Income: 'income',
  Transfers: 'transfer',
  'Lent & Borrowed': 'lending',
};

export function TransactionsScreen() {
  const { monthTransactions } = useAccounts();
  const [monthIdx, setMonthIdx] = useState(1); // December 2026
  const [filter, setFilter] = useState<LedgerFilterOption>('All');

  const currentMonth = monthTransactions[monthIdx];

  const filteredGroups = useMemo(() => {
    if (filter === 'All') return currentMonth.groups;
    const targetKind = FILTER_TO_KIND[filter];
    return currentMonth.groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.kind === targetKind),
      }))
      .filter((group) => group.items.length > 0);
  }, [currentMonth.groups, filter]);

  return (
    <ScreenContainer>
      <TopBar title="TRANSACTIONS" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <MonthSummaryCard
          label={currentMonth.label}
          spent={currentMonth.spent}
          income={currentMonth.income}
          canPrev={monthIdx > 0}
          canNext={monthIdx < monthTransactions.length - 1}
          onPrev={() => setMonthIdx((i) => Math.max(0, i - 1))}
          onNext={() =>
            setMonthIdx((i) =>
              Math.min(monthTransactions.length - 1, i + 1)
            )
          }
        />

        <SpendingPieCard categories={currentMonth.categories} />

        <LedgerFilter value={filter} onChange={setFilter} />

        {filteredGroups.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No matching transactions</Text>
          </View>
        ) : (
          filteredGroups.map((group) => (
            <View key={group.label} style={styles.group}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              {group.items.map((item) => (
                <View key={item.id}>
                  <TransactionRow item={item} />
                  <Divider />
                </View>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: 20,
  },
  group: {
    gap: 2,
  },
  groupLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textSecondary,
    marginBottom: 4,
  },
  emptyBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
});
