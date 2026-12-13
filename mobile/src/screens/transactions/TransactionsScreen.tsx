import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { Receipt, X } from 'lucide-react-native';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { LedgerFilter } from '@/components/transactions/LedgerFilter';
import { MonthSummaryCard } from '@/components/transactions/MonthSummaryCard';
import { SpendingPieCard } from '@/components/transactions/SpendingPieCard';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { TransactionRow } from '@/components/finance/TransactionRow';
import { useAccounts } from '@/hooks/useAccounts';
import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryIconName,
  LedgerFilterOption,
  TransactionKind,
} from '@/types/finance';
import {
  computeCategorySlices,
  CURRENT_MONTH_KEY,
  formatGroupLabel,
  formatMonthLabel,
} from '@/utils/ledger';

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || 2026;
  const m = (Number(mStr) || 1) - 1;
  const next = new Date(y, m + delta, 1);
  const mm = String(next.getMonth() + 1).padStart(2, '0');
  return `${next.getFullYear()}-${mm}`;
}

const FILTER_TO_KIND: Record<
  Exclude<LedgerFilterOption, 'All'>,
  TransactionKind
> = {
  Expenses: 'expense',
  Income: 'income',
  Investments: 'investment',
  Transfers: 'transfer',
  'Lent & Borrowed': 'lending',
};

export function TransactionsScreen() {
  const params = useLocalSearchParams<{ monthKey?: string; dateKey?: string }>();
  const { monthTransactions, categories } = useAccounts();

  const categoryIconMap = useMemo(() => {
    const map = new Map<string, CategoryIconName>();
    for (const c of categories) {
      if (c.icon) {
        map.set(c.id, c.icon);
        map.set(c.name.toLowerCase(), c.icon);
      }
    }
    return map;
  }, [categories]);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    () => params.monthKey ?? CURRENT_MONTH_KEY
  );
  const [filter, setFilter] = useState<LedgerFilterOption>('All');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  useEffect(() => {
    if (params.monthKey) {
      setSelectedMonthKey(params.monthKey);
    }
    if (params.dateKey) {
      setSelectedDateKey(params.dateKey);
    }
  }, [params.monthKey, params.dateKey]);

  const maxMonthKey = useMemo(() => {
    let max = CURRENT_MONTH_KEY;
    for (const m of monthTransactions) {
      if (m.key > max) max = m.key;
    }
    return max;
  }, [monthTransactions]);

  const currentMonth = useMemo(() => {
    const found = monthTransactions.find((m) => m.key === selectedMonthKey);
    if (found) return found;
    return {
      key: selectedMonthKey,
      label: formatMonthLabel(selectedMonthKey),
      spent: 0,
      income: 0,
      categories: [],
      groups: [],
    };
  }, [monthTransactions, selectedMonthKey]);

  const targetDateLabel = selectedDateKey
    ? formatGroupLabel(selectedDateKey)
    : null;

  const filteredGroups = useMemo(() => {
    const byDate = targetDateLabel
      ? currentMonth.groups.filter((g) => g.label === targetDateLabel)
      : currentMonth.groups;

    if (filter === 'All') return byDate;
    const targetKind = FILTER_TO_KIND[filter];
    return byDate
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.kind === targetKind),
      }))
      .filter((group) => group.items.length > 0);
  }, [currentMonth.groups, filter, targetDateLabel]);

  const { chartTitle, chartEmpty, chartCategories } = useMemo(() => {
    if (filter === 'Income') {
      return {
        chartTitle: 'INCOME BY CATEGORY',
        chartEmpty: 'No income recorded for this month',
        chartCategories: computeCategorySlices(currentMonth.groups, 'income'),
      };
    }
    if (filter === 'Investments') {
      return {
        chartTitle: 'INVESTMENTS BY CATEGORY',
        chartEmpty: 'No investments recorded for this month',
        chartCategories: computeCategorySlices(
          currentMonth.groups,
          'investment'
        ),
      };
    }
    return {
      chartTitle: 'SPENDING BY CATEGORY',
      chartEmpty: 'No spending recorded for this month',
      chartCategories: currentMonth.categories,
    };
  }, [filter, currentMonth.groups, currentMonth.categories]);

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
          canPrev
          canNext={selectedMonthKey < maxMonthKey}
          onPrev={() => {
            setSelectedDateKey(null);
            setSelectedMonthKey((k) => shiftMonthKey(k, -1));
          }}
          onNext={() => {
            setSelectedDateKey(null);
            setSelectedMonthKey((k) => {
              const next = shiftMonthKey(k, 1);
              return next > maxMonthKey ? maxMonthKey : next;
            });
          }}
        />

        <SpendingPieCard
          categories={chartCategories}
          title={chartTitle}
          emptyMessage={chartEmpty}
        />

        <View style={styles.filterRow}>
          <View style={styles.filterFlex}>
            <LedgerFilter value={filter} onChange={setFilter} />
          </View>
          {targetDateLabel ? (
            <Pressable
              onPress={() => setSelectedDateKey(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Clear ${targetDateLabel} filter`}
              style={styles.dateChip}
            >
              <Text style={styles.dateChipText}>{targetDateLabel}</Text>
              <X size={13} color={PlutoTheme.colors.green} strokeWidth={2.5} />
            </Pressable>
          ) : null}
        </View>

        {filteredGroups.length === 0 ? (
          <EmptyState
            iconName="receipt"
            color={PlutoTheme.colors.textSecondary}
            title={
              currentMonth.groups.length === 0
                ? 'No transactions yet'
                : 'No matching transactions'
            }
            subtitle={
              currentMonth.groups.length === 0
                ? 'Your expenses, income, and transfers will appear here.'
                : 'Try clearing the day filter or switching the ledger filter.'
            }
            actionLabel={
              currentMonth.groups.length === 0 ? undefined : 'Clear filters'
            }
            onAction={
              currentMonth.groups.length === 0
                ? undefined
                : () => {
                    setSelectedDateKey(null);
                    setFilter('All');
                  }
            }
          />
        ) : (
          filteredGroups.map((group) => (
            <View key={group.label} style={styles.group}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              {group.items.map((item) => {
                const resolvedIcon =
                  (item.categoryId
                    ? categoryIconMap.get(item.categoryId)
                    : undefined) ??
                  (item.categoryName
                    ? categoryIconMap.get(item.categoryName.toLowerCase())
                    : undefined);
                return (
                  <View key={item.id}>
                    <Pressable
                      onPress={() =>
                        router.push(
                          `/transaction/${encodeURIComponent(item.id)}`
                        )
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`View ${item.title}`}
                      style={({ pressed }) => pressed && styles.rowPressed}
                    >
                      <TransactionRow item={item} icon={resolvedIcon} />
                    </Pressable>
                    <Divider />
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: 20,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filterFlex: {
    flex: 1,
  },
  dateChip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.green,
    backgroundColor: 'rgba(0, 229, 122, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateChipText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 11,
    color: PlutoTheme.colors.green,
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
  rowPressed: {
    opacity: 0.72,
  },
});
