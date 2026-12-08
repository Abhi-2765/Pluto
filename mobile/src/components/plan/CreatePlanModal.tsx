import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { Divider } from '@/components/ui/Divider';
import {
  formatRuledDigits,
  parseRuledAmount,
  RuledDateRow,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import {
  type PickerOption,
  SearchablePickerField,
} from '@/components/ui/SearchablePickerField';
import { useAccounts } from '@/hooks/useAccounts';
import { useInvestments } from '@/hooks/useInvestments';
import type { NewBudgetInput, NewGoalInput } from '@/hooks/usePlan';
import type { BudgetRecurrence } from '@/types/finance';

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
  onCreateBudget: (budget: NewBudgetInput) => void;
  onCreateGoal: (goal: NewGoalInput) => void;
}

export function CreatePlanModal({
  visible,
  mode,
  onClose,
  onCreateBudget,
  onCreateGoal,
}: CreatePlanModalProps) {
  const { accounts } = useAccounts();
  const { investments } = useInvestments();
  const savingSources = useMemo<PickerOption[]>(
    () => [
      ...accounts.map((acc) => ({
        id: `acc-${acc.id}`,
        label: `${acc.name} · ${acc.kind}`,
        group: 'ACCOUNT',
      })),
      ...investments.map((inv) => ({
        id: `inv-${inv.id}`,
        label: `${inv.name} · ${inv.category}`,
        group: 'INVESTMENT',
      })),
    ],
    [accounts, investments]
  );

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
    const numericAmount = parseRuledAmount(amount);
    if (!trimmedName || !numericAmount) {
      setError('Enter a valid name and amount');
      return;
    }

    if (type === 'goal') {
      const savedNum = parseRuledAmount(savedSoFar);
      if (numericAmount <= savedNum) {
        setError('Target must be greater than saved amount');
        return;
      }

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCreateGoal({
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
    <RuledSheet
      visible={visible}
      title={type === 'budget' ? 'New Budget' : 'New Goal'}
      onClose={onClose}
    >
      <RuledInputRow
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder={type === 'budget' ? 'Groceries' : 'Emergency Fund'}
      />

      <RuledInputRow
        label={type === 'budget' ? 'Limit (₹)' : 'Target (₹)'}
        value={amount}
        onChangeText={(text) => setAmount(formatRuledDigits(text))}
        placeholder="15,000"
        keyboardType="numeric"
        tabular
      />

      {type === 'budget' ? (
        <>
          <RuledDropdownRow
            label="Recurrence"
            menuTitle="SELECT RECURRENCE"
            options={RECURRENCES}
            value={recurrence}
            onChange={(val) => setRecurrence(val as BudgetRecurrence)}
          />

          <RuledDateRow
            label="Start date"
            value={startDate}
            onChange={setStartDate}
          />

          <RuledDateRow
            label="End date"
            value={endDate}
            onChange={setEndDate}
            placeholder="Indefinite"
            allowClear
          />
        </>
      ) : (
        <>
          <RuledInputRow
            label="Saved so far (₹)"
            value={savedSoFar}
            onChangeText={(text) => setSavedSoFar(formatRuledDigits(text))}
            placeholder="50,000"
            keyboardType="numeric"
            tabular
          />

          <RuledDateRow
            label="Target date"
            value={targetDate}
            onChange={setTargetDate}
          />

          <View style={styles.pickerWrap}>
            <SearchablePickerField
              label="SAVING WHERE"
              value={whereSaving}
              options={savingSources}
              onChange={setWhereSaving}
            />
          </View>
          <Divider />
        </>
      )}

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={`Create ${type === 'budget' ? 'Budget' : 'Goal'}`}
        onPress={handleSave}
      />
    </RuledSheet>
  );
}

const styles = StyleSheet.create({
  pickerWrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
