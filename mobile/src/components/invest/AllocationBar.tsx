import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PlutoTheme } from '@/theme/tokens';
import type { InvestmentCategory } from '@/types/finance';

export interface AllocationSlice {
  category: InvestmentCategory;
  color: string;
  ratio: number;
  pct: number;
}

interface AllocationBarProps {
  slices: AllocationSlice[];
}

export function AllocationBar({ slices }: AllocationBarProps) {
  if (slices.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>ALLOCATION</Text>

      <View style={styles.stackedBar}>
        {slices.map((cat) => (
          <View
            key={cat.category}
            style={{
              flex: cat.ratio,
              height: '100%',
              backgroundColor: cat.color,
            }}
          />
        ))}
      </View>

      <View style={styles.legendGrid}>
        {slices.map((cat) => (
          <View key={cat.category} style={styles.legendItem}>
            <View style={styles.legendLeft}>
              <View
                style={[styles.legendSquare, { backgroundColor: cat.color }]}
              />
              <Text style={styles.legendName} numberOfLines={1}>
                {cat.category}
              </Text>
            </View>
            <Text style={styles.legendPct}>{cat.pct}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  stackedBar: {
    height: 8,
    width: '100%',
    flexDirection: 'row',
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.surfaceHigh,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 20,
    rowGap: 8,
    marginTop: 6,
  },
  legendItem: {
    width: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  legendSquare: {
    width: 6,
    height: 6,
    flexShrink: 0,
  },
  legendName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 1,
  },
  legendPct: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textPrimary,
  },
});
