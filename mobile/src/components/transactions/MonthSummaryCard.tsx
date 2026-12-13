import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

interface MonthSummaryCardProps {
  label: string;
  spent: number;
  income: number;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function MonthSummaryCard({
  label,
  spent,
  income,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: MonthSummaryCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            if (!canPrev) return;
            void Haptics.selectionAsync();
            onPrev();
          }}
          disabled={!canPrev}
          accessibilityLabel="Previous month"
          accessibilityRole="button"
          hitSlop={10}
          style={({ pressed }) => [
            styles.navBtn,
            !canPrev && styles.disabled,
            pressed && canPrev && styles.pressed,
          ]}
        >
          <ChevronLeft
            size={16}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>

        <Text style={styles.monthLabel}>{label}</Text>

        <Pressable
          onPress={() => {
            if (!canNext) return;
            void Haptics.selectionAsync();
            onNext();
          }}
          disabled={!canNext}
          accessibilityLabel="Next month"
          accessibilityRole="button"
          hitSlop={10}
          style={({ pressed }) => [
            styles.navBtn,
            !canNext && styles.disabled,
            pressed && canNext && styles.pressed,
          ]}
        >
          <ChevronRight
            size={16}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>
      </View>

      <Divider />

      <View style={styles.totalsRow}>
        <View style={styles.totalItem}>
          <ArrowDown
            size={16}
            color={PlutoTheme.colors.red}
            strokeWidth={2}
          />
          <AmountText amount={spent} style={styles.spentAmount} />
        </View>

        <View style={styles.totalItem}>
          <ArrowUp
            size={16}
            color={PlutoTheme.colors.green}
            strokeWidth={2}
          />
          <AmountText amount={income} style={styles.incomeAmount} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    paddingHorizontal: PlutoTheme.spacing.md,
    paddingVertical: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  navBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  totalsRow: {
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spentAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.red,
  },
  incomeAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.green,
  },
  disabled: {
    opacity: 0.25,
  },
  pressed: {
    opacity: 0.65,
  },
});
