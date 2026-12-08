import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useAccounts } from '@/hooks/useAccounts';
import { formatINR, PlutoTheme } from '@/theme/tokens';

export type InsightKind = 'reports' | 'spending-trends' | 'savings-rate';

interface InsightsModalProps {
  visible: boolean;
  kind: InsightKind | null;
  onClose: () => void;
}

const TITLE_MAP: Record<InsightKind, string> = {
  reports: 'Monthly Reports',
  'spending-trends': 'Spending Trends',
  'savings-rate': 'Savings Rate',
};

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

export function InsightsModal({ visible, kind, onClose }: InsightsModalProps) {
  const { dayActivities } = useAccounts();

  const { monthlyRows, categoryRows, avgSavingsRate } = useMemo(() => {
    const monthMap = new Map<
      string,
      { income: number; expense: number; net: number }
    >();
    const catMap = new Map<string, { amount: number; color: string }>();
    let totalExpense = 0;

    for (const [dateKey, day] of Object.entries(dayActivities)) {
      const monthKey = dateKey.slice(0, 7);
      const entry = monthMap.get(monthKey) ?? { income: 0, expense: 0, net: 0 };

      for (const tx of [...day.items, ...day.more]) {
        if (tx.kind === 'transfer' || tx.tone === 'transfer') continue;
        if (tx.amount >= 0) {
          entry.income += tx.amount;
        } else {
          const abs = Math.abs(tx.amount);
          entry.expense += abs;
          totalExpense += abs;
          const catName = tx.categoryName || 'Other';
          const prev = catMap.get(catName) ?? {
            amount: 0,
            color: tx.categoryColor ?? PlutoTheme.colors.red,
          };
          prev.amount += abs;
          catMap.set(catName, prev);
        }
      }
      entry.net = entry.income - entry.expense;
      monthMap.set(monthKey, entry);
    }

    const months = Array.from(monthMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 6)
      .map(([monthKey, vals]) => {
        const rate =
          vals.income > 0
            ? Math.round(((vals.income - vals.expense) / vals.income) * 100)
            : 0;
        return { monthKey, ...vals, rate };
      });

    const categories = Array.from(catMap.entries())
      .map(([name, info]) => ({
        name,
        amount: info.amount,
        color: info.color,
        share: totalExpense > 0 ? Math.round((info.amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);

    const incomeMonths = months.filter((m) => m.income > 0);
    const avgRate =
      incomeMonths.length > 0
        ? Math.round(
            incomeMonths.reduce((s, m) => s + m.rate, 0) / incomeMonths.length
          )
        : 0;

    return {
      monthlyRows: months,
      categoryRows: categories,
      avgSavingsRate: avgRate,
    };
  }, [dayActivities]);

  if (!kind) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close"
        >
          <BlurView intensity={18} tint="dark" style={StyleSheet.absoluteFill} />
        </Pressable>

        <View style={styles.card}>
          <BlurView intensity={36} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.header}>
            <Text style={styles.title}>{TITLE_MAP[kind]}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.closeBtn}
            >
              <X
                size={18}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
            </Pressable>
          </View>
          <Divider />

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {kind === 'reports' && (
              <>
                {monthlyRows.length === 0 ? (
                  <Text style={styles.empty}>
                    Log transactions to generate monthly cashflow reports.
                  </Text>
                ) : (
                  monthlyRows.map((row) => (
                    <View key={row.monthKey} style={styles.reportRow}>
                      <Text style={styles.monthLabel}>
                        {formatMonthLabel(row.monthKey)}
                      </Text>
                      <View style={styles.reportNums}>
                        <Text style={styles.metaText}>
                          In {formatINR(row.income)} · Out{' '}
                          {formatINR(row.expense)}
                        </Text>
                        <Text
                          style={[
                            styles.netText,
                            {
                              color:
                                row.net >= 0
                                  ? PlutoTheme.colors.green
                                  : PlutoTheme.colors.red,
                            },
                          ]}
                        >
                          {formatINR(row.net, true)}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </>
            )}

            {kind === 'spending-trends' && (
              <>
                {categoryRows.length === 0 ? (
                  <Text style={styles.empty}>
                    No expenses recorded yet to analyze category trends.
                  </Text>
                ) : (
                  categoryRows.map((cat) => (
                    <View key={cat.name} style={styles.trendRow}>
                      <View style={styles.trendTop}>
                        <Text style={styles.monthLabel}>{cat.name}</Text>
                        <Text style={styles.metaText}>
                          {formatINR(cat.amount)} ({cat.share}%)
                        </Text>
                      </View>
                      <ProgressBar
                        progress={cat.share / 100}
                        color={cat.color}
                      />
                    </View>
                  ))
                )}
              </>
            )}

            {kind === 'savings-rate' && (
              <>
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatLabel}>AVG SAVINGS RATE</Text>
                  <Text
                    style={[
                      styles.heroStatVal,
                      {
                        color:
                          avgSavingsRate >= 20
                            ? PlutoTheme.colors.green
                            : PlutoTheme.colors.amber,
                      },
                    ]}
                  >
                    {avgSavingsRate}%
                  </Text>
                </View>
                <Divider />
                {monthlyRows.length === 0 ? (
                  <Text style={styles.empty}>
                    Add income and expenses to track your monthly savings rate.
                  </Text>
                ) : (
                  monthlyRows.map((row) => (
                    <View key={row.monthKey} style={styles.trendRow}>
                      <View style={styles.trendTop}>
                        <Text style={styles.monthLabel}>
                          {formatMonthLabel(row.monthKey)}
                        </Text>
                        <Text
                          style={[
                            styles.netText,
                            {
                              color:
                                row.rate >= 20
                                  ? PlutoTheme.colors.green
                                  : row.rate >= 0
                                    ? PlutoTheme.colors.amber
                                    : PlutoTheme.colors.red,
                            },
                          ]}
                        >
                          {row.rate}%
                        </Text>
                      </View>
                      <ProgressBar
                        progress={Math.max(0, Math.min(1, row.rate / 100))}
                        color={
                          row.rate >= 20
                            ? PlutoTheme.colors.green
                            : PlutoTheme.colors.amber
                        }
                      />
                    </View>
                  ))
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: PlutoTheme.spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '78%',
    overflow: 'hidden',
    backgroundColor: 'rgba(22, 22, 24, 0.85)',
    borderRadius: PlutoTheme.radii.glass,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
  },
  header: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  body: {
    maxHeight: 420,
  },
  bodyContent: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: 14,
  },
  empty: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 16,
  },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  reportNums: {
    alignItems: 'flex-end',
    gap: 2,
  },
  monthLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  metaText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  netText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  trendRow: {
    gap: 6,
  },
  trendTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroStat: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  heroStatLabel: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  heroStatVal: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 32,
    fontVariant: ['tabular-nums'],
  },
});
