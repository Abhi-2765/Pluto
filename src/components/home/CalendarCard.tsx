import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';

import { AmountText } from '@/components/ui/AmountText';
import { Divider } from '@/components/ui/Divider';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction, DayActivity } from '@/types/finance';

interface CalendarCardProps {
  activities: Record<string, DayActivity>;
  initialYear?: number;
  initialMonth?: number; // 0-indexed (11 = December)
  initialDay?: number;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

const EMPTY_ITEMS: ActivityTransaction[] = [
  {
    id: 'empty-day',
    title: 'No transactions',
    meta: 'Zero spend day',
    amount: 0,
    tone: 'neutral',
  },
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function getDotColors(activity?: DayActivity): string[] {
  if (!activity) return [];
  const all = [...activity.items, ...activity.more];
  const colors: string[] = [];
  if (all.some((t) => t.tone === 'income')) colors.push(PlutoTheme.colors.green);
  if (all.some((t) => t.tone === 'expense')) colors.push(PlutoTheme.colors.red);
  if (all.some((t) => t.tone === 'investment')) colors.push(PlutoTheme.colors.gold);
  if (all.some((t) => t.tone === 'transfer')) colors.push(PlutoTheme.colors.blue);
  return colors.slice(0, 2);
}

export function CalendarCard({
  activities,
  initialYear = 2026,
  initialMonth = 11,
  initialDay = 2,
}: CalendarCardProps) {
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [expanded, setExpanded] = useState(false);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const leadingBlanks = (firstDay + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = leadingBlanks + daysInMonth;
    const trailingBlanks = (7 - (totalCells % 7)) % 7;

    const list: (number | null)[] = [];
    for (let i = 0; i < leadingBlanks; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    for (let i = 0; i < trailingBlanks; i++) list.push(null);
    return list;
  }, [year, month]);

  const rows = useMemo(() => {
    const chunked: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      chunked.push(cells.slice(i, i + 7));
    }
    return chunked;
  }, [cells]);

  const selectedKey = `${year}-${pad2(month + 1)}-${pad2(selectedDay)}`;
  const activeData = activities[selectedKey];
  const spent = activeData ? -Math.abs(activeData.spent) : 0;
  const income = activeData ? Math.abs(activeData.income) : 0;
  const items = activeData?.items.length ? activeData.items : EMPTY_ITEMS;
  const moreItems = activeData?.more ?? [];

  const changeMonth = (delta: number) => {
    void Haptics.selectionAsync();
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
    setSelectedDay(1);
    setExpanded(false);
  };

  const handleSelectDay = (day: number) => {
    void Haptics.selectionAsync();
    setSelectedDay(day);
    setExpanded(false);
  };

  return (
    <View style={styles.card}>
      {/* 1. Calendar Month Header */}
      <View style={styles.monthHeader}>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[month]} {year}
        </Text>
        <View style={styles.monthNav}>
          <Pressable
            onPress={() => changeMonth(-1)}
            accessibilityLabel="Previous month"
            accessibilityRole="button"
            hitSlop={10}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          >
            <ChevronLeft
              size={14}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Pressable
            onPress={() => changeMonth(1)}
            accessibilityLabel="Next month"
            accessibilityRole="button"
            hitSlop={10}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          >
            <ChevronRight
              size={14}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          </Pressable>
        </View>
      </View>

      <Divider />

      {/* 2. 7-Column Calendar Grid */}
      <View style={styles.gridWrapper}>
        <View style={styles.weekRow}>
          {WEEKDAYS.map((dayLabel, idx) => (
            <View key={`${dayLabel}-${idx}`} style={styles.weekCell}>
              <Text style={styles.weekLabel}>{dayLabel}</Text>
            </View>
          ))}
        </View>

        {rows.map((week, rIdx) => (
          <View key={`week-${rIdx}`} style={styles.weekRow}>
            {week.map((day, cIdx) => {
              if (day === null) {
                return <View key={`blank-${rIdx}-${cIdx}`} style={styles.dayCell} />;
              }

              const isSelected = day === selectedDay;
              const dateKey = `${year}-${pad2(month + 1)}-${pad2(day)}`;
              const dots = getDotColors(activities[dateKey]);

              return (
                <Pressable
                  key={dateKey}
                  onPress={() => handleSelectDay(day)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.dayCell,
                    isSelected && styles.dayCellSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isSelected && styles.dayTextSelected,
                    ]}
                  >
                    {day}
                  </Text>
                  <View style={styles.dotsRow}>
                    {dots.map((dotColor, dIdx) => (
                      <View
                        key={`${dateKey}-dot-${dIdx}`}
                        style={[styles.dot, { backgroundColor: dotColor }]}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Divider />

      {/* 3. Integrated Daily Summary (Spent / Income) */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>SPENT</Text>
          <AmountText amount={spent} style={[styles.summaryValue, styles.spentColor]} />
        </View>
        <Divider vertical />
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>INCOME</Text>
          <AmountText
            amount={income}
            showSign={income > 0}
            style={[styles.summaryValue, styles.incomeColor]}
          />
        </View>
      </View>

      <Divider />

      {/* 4. Selected Date Transactions + View More */}
      <View style={styles.txSection}>
        {items.map((item, idx) => (
          <View key={item.id}>
            {idx > 0 ? <Divider /> : null}
            <TransactionRow item={item} />
          </View>
        ))}

        {expanded &&
          moreItems.map((item) => (
            <View key={item.id}>
              <Divider />
              <TransactionRow item={item} />
            </View>
          ))}

        {moreItems.length > 0 ? (
          <>
            <Divider />
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setExpanded((prev) => !prev);
              }}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={({ pressed }) => [styles.viewMoreBtn, pressed && styles.pressed]}
            >
              <Text style={styles.viewMoreText}>
                {expanded ? 'Show less' : 'View more'}
              </Text>
              <ChevronDown
                size={16}
                color={PlutoTheme.colors.green}
                strokeWidth={1.75}
                style={expanded ? styles.rotated : undefined}
              />
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 0,
    backgroundColor: '#0E0E10',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.none,
    overflow: 'hidden',
  },
  monthHeader: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textPrimary,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1F1F21',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridWrapper: {
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  weekCell: {
    flex: 1,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  dayCell: {
    flex: 1,
    height: 48,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    borderColor: PlutoTheme.colors.green,
    backgroundColor: '#161618',
  },
  dayText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  dayTextSelected: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.green,
  },
  dotsRow: {
    height: 6,
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: PlutoTheme.radii.full,
  },
  summaryRow: {
    flexDirection: 'row',
  },
  summaryCol: {
    flex: 1,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: 12,
  },
  summaryLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  summaryValue: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
    marginTop: 4,
  },
  spentColor: {
    color: PlutoTheme.colors.red,
  },
  incomeColor: {
    color: PlutoTheme.colors.green,
  },
  txSection: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
  viewMoreBtn: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: PlutoTheme.spacing.minTouchTarget,
  },
  viewMoreText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.green,
  },
  rotated: {
    transform: [{ rotate: '180deg' }],
  },
  pressed: {
    opacity: 0.7,
  },
});
