import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { PieChart } from 'react-native-gifted-charts';

import { useHideBalances } from '@/hooks/useHideBalances';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { CategorySlice } from '@/types/finance';

interface SpendingPieCardProps {
  categories: CategorySlice[];
  title?: string;
  emptyMessage?: string;
}

export function SpendingPieCard({
  categories,
  title = 'SPENDING BY CATEGORY',
  emptyMessage = 'No spending recorded for this month',
}: SpendingPieCardProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const { hidden } = useHideBalances();

  useEffect(() => {
    setSelectedIdx(null);
  }, [categories]);

  const activeSlice =
    selectedIdx !== null ? categories[selectedIdx] ?? null : null;

  const toggleIndex = (idx: number) => {
    void Haptics.selectionAsync();
    setSelectedIdx((prev) => (prev === idx ? null : idx));
  };

  if (categories.length === 0) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{emptyMessage}</Text>
        </View>
      </View>
    );
  }

  const pieData = categories.map((cat, idx) => {
    const isDimmed = selectedIdx !== null && selectedIdx !== idx;
    return {
      value: cat.pct,
      color: isDimmed ? `${cat.color}55` : cat.color,
      focused: selectedIdx === idx,
      onPress: () => toggleIndex(idx),
    };
  });

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{title}</Text>

        <View style={styles.pill}>
          {activeSlice ? (
            <>
              <View
                style={[styles.pillDot, { backgroundColor: activeSlice.color }]}
              />
              <Text style={styles.pillTextActive}>
                {activeSlice.emoji ? `${activeSlice.emoji} ` : ''}
                {activeSlice.label} ·{' '}
                {hidden ? '₹ ••••' : formatINR(activeSlice.amount)} (
                {activeSlice.pct}%)
              </Text>
            </>
          ) : (
            <Text style={styles.pillTextMuted}>Tap slice for details</Text>
          )}
        </View>
      </View>

      <View style={styles.pieContainer}>
        <PieChart
          data={pieData}
          radius={84}
          focusOnPress
          extraRadius={6}
          strokeWidth={2}
          strokeColor={PlutoTheme.colors.canvas}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textSecondary,
  },
  pill: {
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderRadius: PlutoTheme.radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: PlutoTheme.radii.full,
  },
  pillTextMuted: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: PlutoTheme.colors.textSecondary,
  },
  pillTextActive: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textPrimary,
  },
  pieContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  emptyCard: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    padding: PlutoTheme.spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
});
