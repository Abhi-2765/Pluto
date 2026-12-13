import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
  const { width: screenWidth } = useWindowDimensions();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const { hidden } = useHideBalances();

  useEffect(() => {
    setSelectedIdx(null);
  }, [categories]);

  const totalSpent = useMemo(
    () => categories.reduce((sum, c) => sum + c.amount, 0),
    [categories]
  );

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

  const outerDiameter = Math.round(screenWidth * 0.85);
  const outerRadius = outerDiameter / 2;
  const innerRadius = Math.round(outerRadius * 0.64);

  const pieData = categories.map((cat, idx) => {
    const isDimmed = selectedIdx !== null && selectedIdx !== idx;
    return {
      value: cat.pct,
      color: isDimmed ? `${cat.color}40` : cat.color,
      focused: selectedIdx === idx,
      onPress: () => toggleIndex(idx),
    };
  });

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {activeSlice ? (
          <View style={styles.pill}>
            <View
              style={[styles.pillDot, { backgroundColor: activeSlice.color }]}
            />
            <Text style={styles.pillTextActive}>
              {activeSlice.label} · {activeSlice.pct}%
            </Text>
          </View>
        ) : (
          <Text style={styles.hintText}>Tap a slice</Text>
        )}
      </View>

      <View style={styles.pieContainer}>
        <PieChart
          donut
          data={pieData}
          radius={outerRadius}
          innerRadius={innerRadius}
          innerCircleColor={PlutoTheme.colors.canvas}
          innerCircleBorderWidth={1}
          innerCircleBorderColor="rgba(255, 255, 255, 0.08)"
          focusOnPress
          extraRadius={6}
          strokeWidth={3}
          strokeColor={PlutoTheme.colors.canvas}
          centerLabelComponent={() => (
            <View style={styles.centerLabel}>
              {activeSlice ? (
                <>
                  <Text style={styles.centerCaption} numberOfLines={1}>
                    {activeSlice.label.toUpperCase()}
                  </Text>
                  <Text style={styles.centerAmount} numberOfLines={1}>
                    {hidden ? '₹ ••••' : formatINR(activeSlice.amount)}
                  </Text>
                  <Text
                    style={[styles.centerSub, { color: activeSlice.color }]}
                  >
                    {activeSlice.pct}% of spend
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.centerCaption}>TOTAL SPENT</Text>
                  <Text style={styles.centerAmount} numberOfLines={1}>
                    {hidden ? '₹ ••••' : formatINR(totalSpent)}
                  </Text>
                  <Text style={styles.centerSubMuted}>
                    {categories.length}{' '}
                    {categories.length === 1 ? 'category' : 'categories'}
                  </Text>
                </>
              )}
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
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
  hintText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 11,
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
    paddingVertical: 8,
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 4,
  },
  centerCaption: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
  centerAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
    color: PlutoTheme.colors.textPrimary,
    textAlign: 'center',
  },
  centerSub: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
  },
  centerSubMuted: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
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
