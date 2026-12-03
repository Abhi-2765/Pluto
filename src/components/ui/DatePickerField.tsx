import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Infinity as InfinityIcon,
  X,
} from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_FULL = [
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
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatCalendarDate(date: Date): string {
  const day = date.getDate();
  const dd = day < 10 ? `0${day}` : String(day);
  return `${dd} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

interface DatePickerFieldProps {
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  allowIndefinite?: boolean;
  allowClear?: boolean;
  layout?: 'stacked' | 'inline';
}

export function DatePickerField({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  allowIndefinite = false,
  allowClear = false,
  layout = 'stacked',
}: DatePickerFieldProps) {
  const initial = value ?? new Date(2026, 11, 1);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth());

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

  const openPicker = () => {
    void Haptics.selectionAsync();
    const base = value ?? new Date(2026, 11, 1);
    setYear(base.getFullYear());
    setMonth(base.getMonth());
    setOpen(true);
  };

  const changeMonth = (delta: number) => {
    void Haptics.selectionAsync();
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  const handleSelect = (day: number) => {
    void Haptics.selectionAsync();
    onChange(new Date(year, month, day));
    setOpen(false);
  };

  const isInline = layout === 'inline';

  return (
    <View style={isInline ? styles.inlineField : styles.field}>
      <Text style={isInline ? styles.inlineLabel : styles.fieldLabel}>
        {label}
      </Text>
      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [
          isInline ? styles.inlineTrigger : styles.trigger,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={
            value || allowIndefinite ? styles.valueText : styles.placeholderText
          }
        >
          {value
            ? formatCalendarDate(value)
            : allowIndefinite
              ? 'Indefinite'
              : placeholder}
        </Text>
        {allowIndefinite && !value ? (
          <InfinityIcon
            size={isInline ? 16 : 18}
            color={PlutoTheme.colors.green}
            strokeWidth={1.75}
          />
        ) : (
          <Calendar
            size={isInline ? 16 : 18}
            color={PlutoTheme.colors.textSecondary}
            strokeWidth={1.75}
          />
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
          />
          <View style={styles.calendarCard}>
            <View style={styles.calHeader}>
              <View style={styles.monthNav}>
                <Pressable
                  onPress={() => changeMonth(-1)}
                  hitSlop={10}
                  style={styles.navBtn}
                >
                  <ChevronLeft
                    size={16}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                </Pressable>
                <Text style={styles.monthTitle}>
                  {MONTH_FULL[month]} {year}
                </Text>
                <Pressable
                  onPress={() => changeMonth(1)}
                  hitSlop={10}
                  style={styles.navBtn}
                >
                  <ChevronRight
                    size={16}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                </Pressable>
              </View>

              <Pressable
                onPress={() => setOpen(false)}
                hitSlop={10}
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

            <View style={styles.grid}>
              <View style={styles.weekRow}>
                {WEEKDAYS.map((w, idx) => (
                  <View key={`${w}-${idx}`} style={styles.weekCell}>
                    <Text style={styles.weekLabel}>{w}</Text>
                  </View>
                ))}
              </View>

              {rows.map((week, rIdx) => (
                <View key={`row-${rIdx}`} style={styles.weekRow}>
                  {week.map((day, cIdx) => {
                    if (day === null) {
                      return (
                        <View key={`blank-${rIdx}-${cIdx}`} style={styles.dayCell} />
                      );
                    }

                    const isSelected =
                      value !== null &&
                      value.getFullYear() === year &&
                      value.getMonth() === month &&
                      value.getDate() === day;

                    return (
                      <Pressable
                        key={`${year}-${month}-${day}`}
                        onPress={() => handleSelect(day)}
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
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            {allowIndefinite || (allowClear && value) ? (
              <>
                <Divider />
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onChange(null);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.indefiniteBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  {allowIndefinite ? (
                    <InfinityIcon
                      size={18}
                      color={PlutoTheme.colors.green}
                      strokeWidth={1.75}
                    />
                  ) : (
                    <X
                      size={16}
                      color={PlutoTheme.colors.textSecondary}
                      strokeWidth={1.75}
                    />
                  )}
                  <Text
                    style={[
                      styles.indefiniteText,
                      !allowIndefinite && styles.clearText,
                    ]}
                  >
                    {allowIndefinite
                      ? 'Indefinite (No end date)'
                      : 'Clear date'}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    gap: 6,
  },
  inlineField: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  fieldLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  inlineLabel: {
    width: 104,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: '#9A9A9A',
  },
  trigger: {
    height: 48,
    backgroundColor: PlutoTheme.colors.canvas,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inlineTrigger: {
    minHeight: 36,
    backgroundColor: 'rgba(32, 32, 36, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderTopColor: 'rgba(255, 255, 255, 0.26)',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  valueText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textPrimary,
  },
  placeholderText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  pressed: {
    opacity: 0.75,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.76)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  calendarCard: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    overflow: 'hidden',
  },
  calHeader: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1F1F21',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
    minWidth: 124,
    textAlign: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    padding: 12,
    gap: 4,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 4,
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
    color: PlutoTheme.colors.textSecondary,
  },
  dayCell: {
    flex: 1,
    height: 40,
    borderRadius: 8,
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
    fontSize: PlutoTheme.typography.secondary.fontSize,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  dayTextSelected: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.green,
  },
  indefiniteBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  indefiniteText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.green,
  },
  clearText: {
    color: PlutoTheme.colors.textSecondary,
  },
});
