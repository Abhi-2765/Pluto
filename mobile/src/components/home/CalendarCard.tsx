import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { TransactionRow } from '@/components/finance/TransactionRow';
import { PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction, DayActivity } from '@/types/finance';
import {
  buildMonthGrid,
  getTodayDate,
  MONTH_FULL,
  pad2,
  toDateKey,
  WEEKDAYS,
} from '@/utils/ledger';

interface CalendarCardProps {
  activities: Record<string, DayActivity>;
  initialYear?: number;
  initialMonth?: number;
  initialDay?: number;
}

const EMPTY_ITEMS: ActivityTransaction[] = [
  {
    id: 'empty-day',
    title: 'No transactions',
    meta: 'Zero spend day',
    amount: 0,
    tone: 'neutral',
  },
];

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
  initialYear,
  initialMonth,
  initialDay,
}: CalendarCardProps) {
  const [today, setToday] = useState<Date>(getTodayDate);
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();
  const todayKey = toDateKey(today);
  const prevTodayKeyRef = useRef(todayKey);

  const [year, setYear] = useState(initialYear ?? todayYear);
  const [month, setMonth] = useState(initialMonth ?? todayMonth);
  const [selectedDay, setSelectedDay] = useState(initialDay ?? todayDay);

  const selectedKey = `${year}-${pad2(month + 1)}-${pad2(selectedDay)}`;

  useFocusEffect(
    useCallback(() => {
      const fresh = getTodayDate();
      const freshKey = toDateKey(fresh);
      setToday(fresh);
      if (freshKey !== prevTodayKeyRef.current) {
        if (selectedKey === prevTodayKeyRef.current) {
          setYear(fresh.getFullYear());
          setMonth(fresh.getMonth());
          setSelectedDay(fresh.getDate());
        }
        prevTodayKeyRef.current = freshKey;
      }
    }, [selectedKey])
  );

  const { rows } = useMemo(() => buildMonthGrid(year, month), [year, month]);

  const activeData = activities[selectedKey];
  const spent = activeData ? -Math.abs(activeData.spent) : 0;
  const income = activeData ? Math.abs(activeData.income) : 0;
  const allItems = useMemo(
    () => (activeData ? [...activeData.items, ...activeData.more] : []),
    [activeData]
  );
  const items = allItems.length > 0 ? allItems.slice(0, 3) : EMPTY_ITEMS;
  const hasActivity = allItems.length > 0;

  const canNextMonth =
    year < todayYear || (year === todayYear && month < todayMonth);

  const changeMonth = (delta: number) => {
    if (delta > 0 && !canNextMonth) return;
    void Haptics.selectionAsync();
    const next = new Date(year, month + delta, 1);
    const nextY = next.getFullYear();
    const nextM = next.getMonth();
    setYear(nextY);
    setMonth(nextM);
    if (nextY === todayYear && nextM === todayMonth) {
      setSelectedDay(todayDay);
    } else {
      setSelectedDay(1);
    }
  };

  const handleSelectDay = (day: number) => {
    void Haptics.selectionAsync();
    setSelectedDay(day);
  };

  const handleViewMore = () => {
    void Haptics.selectionAsync();
    router.push({
      pathname: '/(tabs)/transactions',
      params: {
        monthKey: selectedKey.slice(0, 7),
        dateKey: selectedKey,
      },
    });
  };

  return (
    <View style={styles.card}>
      {/* 1. Calendar Month Header */}
      <View style={styles.monthHeader}>
        <Text style={styles.monthTitle}>
          {MONTH_FULL[month]} {year}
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
            disabled={!canNextMonth}
            accessibilityLabel="Next month"
            accessibilityRole="button"
            hitSlop={10}
            style={({ pressed }) => [
              styles.navBtn,
              !canNextMonth && styles.navBtnDisabled,
              pressed && canNextMonth && styles.pressed,
            ]}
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

              const dateKey = `${year}-${pad2(month + 1)}-${pad2(day)}`;
              const isSelected = day === selectedDay;
              const isToday = dateKey === todayKey;
              const isFuture = dateKey > todayKey;
              const dots = isFuture ? [] : getDotColors(activities[dateKey]);

              return (
                <Pressable
                  key={dateKey}
                  disabled={isFuture}
                  onPress={() => handleSelectDay(day)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: isFuture }}
                  style={[
                    styles.dayCell,
                    isToday && !isSelected && styles.dayCellToday,
                    isSelected && styles.dayCellSelected,
                    isFuture && styles.dayCellFuture,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isToday && !isSelected && styles.dayTextToday,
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

        {hasActivity ? (
          <>
            <Divider />
            <Pressable
              onPress={handleViewMore}
              accessibilityRole="button"
              accessibilityLabel="View day transactions"
              style={({ pressed }) => [styles.viewMoreBtn, pressed && styles.pressed]}
            >
              <Text style={styles.viewMoreText}>View more</Text>
              <ChevronRight
                size={16}
                color={PlutoTheme.colors.green}
                strokeWidth={1.75}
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
  navBtnDisabled: {
    opacity: 0.25,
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
  dayCellToday: {
    borderColor: PlutoTheme.colors.blue,
    backgroundColor: 'rgba(47, 107, 255, 0.14)',
  },
  dayCellSelected: {
    borderColor: PlutoTheme.colors.green,
    backgroundColor: '#161618',
  },
  dayCellFuture: {
    opacity: 0.26,
  },
  dayText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  dayTextToday: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textPrimary,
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
  pressed: {
    opacity: 0.7,
  },
});
