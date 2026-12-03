import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';

import {
  DatePickerField,
  formatCalendarDate,
} from '@/components/ui/DatePickerField';
import { Divider } from '@/components/ui/Divider';
import { FilterDropdown } from '@/components/ui/FilterDropdown';
import {
  type PickerOption,
  SearchablePickerField,
} from '@/components/ui/SearchablePickerField';
import { MOCK_ACCOUNTS } from '@/data/mockHome';
import { PlutoTheme } from '@/theme/tokens';
import type { BudgetItem, BudgetRecurrence, GoalItem } from '@/types/finance';

const SAVING_SOURCES: PickerOption[] = [
  ...MOCK_ACCOUNTS.map((acc) => ({
    id: `acc-${acc.id}`,
    label: `${acc.name} · ${acc.kind}`,
    group: 'ACCOUNT',
  })),
  { id: 'inv-1', label: 'Parag Parikh Flexi Cap', group: 'INVESTMENT' },
  { id: 'inv-2', label: 'Nifty 50 Index · SIP', group: 'INVESTMENT' },
  { id: 'inv-3', label: 'ICICI RD · Auto-sweep', group: 'INVESTMENT' },
  { id: 'inv-4', label: 'PPF · Debt', group: 'INVESTMENT' },
  { id: 'inv-5', label: 'Sovereign Gold Bond', group: 'INVESTMENT' },
];

const RECURRENCES: BudgetRecurrence[] = [
  'One-time',
  'Weekly',
  'Monthly',
  'Quarterly',
  'Yearly',
];

interface CreatePlanModalProps {
  visible: boolean;
  mode: 'budget' | 'goal';
  onClose: () => void;
  onCreateBudget: (budget: BudgetItem) => void;
  onCreateGoal: (goal: GoalItem) => void;
}

export function CreatePlanModal({
  visible,
  mode,
  onClose,
  onCreateBudget,
  onCreateGoal,
}: CreatePlanModalProps) {
  const [type, setType] = useState<'budget' | 'goal'>(mode);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [recurrence, setRecurrence] = useState<BudgetRecurrence>('Monthly');
  const [startDate, setStartDate] = useState<Date | null>(
    () => new Date(2026, 11, 1)
  );
  const [endDate, setEndDate] = useState<Date | null>(
    () => new Date(2026, 11, 31)
  );
  const [savedSoFar, setSavedSoFar] = useState('');
  const [whereSaving, setWhereSaving] = useState('');
  const [targetDate, setTargetDate] = useState<Date | null>(
    () => new Date(2027, 11, 15)
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setType(mode);
      setError('');
    }
  }, [visible, mode]);

  const reset = () => {
    setName('');
    setAmount('');
    setRecurrence('Monthly');
    setStartDate(new Date(2026, 11, 1));
    setEndDate(new Date(2026, 11, 31));
    setSavedSoFar('');
    setWhereSaving('');
    setTargetDate(new Date(2027, 11, 15));
    setError('');
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const numericAmount = Number(amount.replace(/[^0-9]/g, ''));
    if (!trimmedName || !numericAmount) {
      setError('Enter a valid name and amount');
      return;
    }

    if (type === 'goal') {
      const savedNum = Number(savedSoFar.replace(/[^0-9]/g, '')) || 0;
      if (numericAmount <= savedNum) {
        setError('Target must be greater than saved amount');
        return;
      }

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCreateGoal({
        id: `g-${Date.now()}`,
        name: trimmedName,
        saved: savedNum,
        target: numericAmount,
        whereSaving: whereSaving.trim() || 'HDFC Savings',
        targetDate: targetDate
          ? formatCalendarDate(targetDate).toUpperCase()
          : 'DEC 2027',
      });
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const startStr = startDate ? formatCalendarDate(startDate) : undefined;
      const endStr = endDate ? formatCalendarDate(endDate) : 'Indefinite';
      onCreateBudget({
        id: `b-${Date.now()}`,
        name: trimmedName,
        recurrence,
        periodLabel: startStr
          ? endDate
            ? `${startStr} – ${endStr}`
            : `From ${startStr} · Ongoing`
          : 'DEC 2026',
        startDate: startStr,
        endDate: endStr,
        spent: 0,
        limit: numericAmount,
      });
    }

    reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable style={styles.scrim} onPress={onClose} />

        <View style={styles.sheet}>
          {/* Header with [Budget | Goal] switch pill */}
          <View style={styles.header}>
            <View style={styles.switchPill}>
              {(['budget', 'goal'] as const).map((item) => {
                const active = type === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setType(item);
                      setError('');
                    }}
                    style={[styles.switchBtn, active && styles.switchActive]}
                  >
                    <Text
                      style={[
                        styles.switchText,
                        active && styles.switchTextActive,
                      ]}
                    >
                      {item === 'budget' ? 'Budget' : 'Goal'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={onClose}
              accessibilityLabel="Close"
              style={styles.closeBtn}
            >
              <X
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
            </Pressable>
          </View>
          <Divider />

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.row2}>
              <View style={styles.flexField}>
                <Text style={styles.fieldLabel}>NAME</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={
                    type === 'budget' ? 'Groceries' : 'Emergency Fund'
                  }
                  placeholderTextColor={PlutoTheme.colors.textSecondary}
                  style={styles.input}
                />
              </View>

              <View style={styles.flexField}>
                <Text style={styles.fieldLabel}>
                  {type === 'budget' ? 'LIMIT (₹)' : 'TARGET (₹)'}
                </Text>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  placeholder="15000"
                  placeholderTextColor={PlutoTheme.colors.textSecondary}
                  style={styles.input}
                />
              </View>
            </View>

            {type === 'budget' ? (
              <>
                <FilterDropdown
                  label="RECURRENCE"
                  menuTitle="SELECT RECURRENCE"
                  options={RECURRENCES}
                  value={recurrence}
                  onChange={setRecurrence}
                  layout="stacked"
                  inlineMenu
                />

                <View style={styles.row2}>
                  <DatePickerField
                    label="START DATE"
                    value={startDate}
                    onChange={setStartDate}
                  />
                  <DatePickerField
                    label="END DATE"
                    value={endDate}
                    onChange={setEndDate}
                    allowIndefinite
                  />
                </View>
              </>
            ) : (
              <>
                <View style={styles.row2}>
                  <View style={styles.flexField}>
                    <Text style={styles.fieldLabel}>SAVED SO FAR (₹)</Text>
                    <TextInput
                      value={savedSoFar}
                      onChangeText={setSavedSoFar}
                      keyboardType="numeric"
                      placeholder="50000"
                      placeholderTextColor={PlutoTheme.colors.textSecondary}
                      style={styles.input}
                    />
                  </View>

                  <DatePickerField
                    label="TARGET DATE"
                    value={targetDate}
                    onChange={setTargetDate}
                  />
                </View>

                <SearchablePickerField
                  label="SAVING WHERE"
                  value={whereSaving}
                  options={SAVING_SOURCES}
                  onChange={setWhereSaving}
                />
              </>
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && styles.savePressed,
              ]}
            >
              <Text style={styles.saveText}>
                Create {type === 'budget' ? 'Budget' : 'Goal'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  sheet: {
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderTopLeftRadius: PlutoTheme.radii.nav,
    borderTopRightRadius: PlutoTheme.radii.nav,
    borderTopWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    maxHeight: '88%',
  },
  header: {
    paddingHorizontal: PlutoTheme.spacing.md,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  switchPill: {
    flexDirection: 'row',
    backgroundColor: PlutoTheme.colors.canvas,
    borderRadius: PlutoTheme.radii.full,
    padding: 3,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
  },
  switchBtn: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: PlutoTheme.radii.full,
  },
  switchActive: {
    backgroundColor: PlutoTheme.colors.surfaceHigh,
  },
  switchText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  switchTextActive: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -4,
  },
  body: {
    padding: PlutoTheme.spacing.md,
    gap: 12,
    paddingBottom: 28,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  flexField: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  input: {
    height: 46,
    backgroundColor: PlutoTheme.colors.canvas,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  errorText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.red,
  },
  saveBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  savePressed: {
    opacity: 0.85,
  },
  saveText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textOnGreen,
  },
});
