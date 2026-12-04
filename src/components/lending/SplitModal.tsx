import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { formatCalendarDate } from '@/components/ui/DatePickerField';
import {
  HeroAmountInput,
  parseRuledAmount,
  RuledDateRow,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { useAccounts } from '@/hooks/useAccounts';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type {
  LedgerFriend,
  LedgerGroup,
  SplitDirection,
} from '@/types/finance';
import { getTodayDate, getTodayLabel } from '@/utils/ledger';

export type SplitActionMode =
  | 'Lent (They owe)'
  | 'Borrowed (You owe)'
  | 'Settle up';

const SPLIT_MODES: readonly SplitActionMode[] = [
  'Lent (They owe)',
  'Borrowed (You owe)',
  'Settle up',
];
const TARGET_KINDS = ['Friend', 'Group'] as const;
const NO_ACCOUNT_OPTION = 'None (log only)';

export interface SplitSubmitPayload {
  targetKind: 'Friend' | 'Group';
  targetId: string;
  title: string;
  amount: number;
  direction: SplitDirection;
  dateLabel: string;
  accountId?: string;
  note?: string;
}

interface SplitModalProps {
  visible: boolean;
  friends: LedgerFriend[];
  groups: LedgerGroup[];
  initialTargetKind?: 'Friend' | 'Group';
  initialTargetId?: string;
  initialMode?: SplitActionMode;
  initialAmount?: number;
  onClose: () => void;
  onSubmit: (payload: SplitSubmitPayload) => void;
}

export function SplitModal({
  visible,
  friends,
  groups,
  initialTargetKind = 'Friend',
  initialTargetId,
  initialMode = 'Lent (They owe)',
  initialAmount,
  onClose,
  onSubmit,
}: SplitModalProps) {
  const { accounts } = useAccounts();

  const [amountText, setAmountText] = useState('');
  const [mode, setMode] = useState<SplitActionMode>(initialMode);
  const [targetKind, setTargetKind] = useState<'Friend' | 'Group'>(
    initialTargetKind
  );
  const [selectedName, setSelectedName] = useState('');
  const [accountChoice, setAccountChoice] = useState('');
  const [splitDate, setSplitDate] = useState<Date | null>(getTodayDate);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const accountOptions = useMemo(
    () => [...accounts.map((a) => a.name), NO_ACCOUNT_OPTION],
    [accounts]
  );

  const targetList = targetKind === 'Friend' ? friends : groups;
  const targetNames = useMemo(
    () =>
      targetList.length > 0
        ? targetList.map((item) => item.name)
        : [`No ${targetKind.toLowerCase()}s`],
    [targetList, targetKind]
  );

  useEffect(() => {
    if (!visible) return;
    const kind = initialTargetKind;
    const list = kind === 'Friend' ? friends : groups;
    const matched = initialTargetId
      ? list.find((item) => item.id === initialTargetId)
      : list[0];

    setTargetKind(kind);
    setSelectedName(matched?.name ?? list[0]?.name ?? '');
    setMode(initialMode);
    setAmountText(
      initialAmount && initialAmount > 0
        ? initialAmount.toLocaleString('en-IN')
        : ''
    );
    const primaryAcc = accounts.find((a) => a.isPrimary) ?? accounts[0];
    setAccountChoice(primaryAcc?.name ?? NO_ACCOUNT_OPTION);
    setSplitDate(getTodayDate());
    setNote('');
    setError('');
  }, [
    visible,
    initialTargetKind,
    initialTargetId,
    initialMode,
    initialAmount,
    friends,
    groups,
    accounts,
  ]);

  const parsedAmount = useMemo(() => parseRuledAmount(amountText), [amountText]);

  const matchedTarget = useMemo(
    () => targetList.find((item) => item.name === selectedName),
    [targetList, selectedName]
  );

  const handleKindChange = (nextKind: 'Friend' | 'Group') => {
    setTargetKind(nextKind);
    const nextList = nextKind === 'Friend' ? friends : groups;
    setSelectedName(nextList[0]?.name ?? '');
    if (error) setError('');
  };

  const handleSave = () => {
    if (parsedAmount <= 0) {
      setError('Enter a valid amount');
      return;
    }
    if (!matchedTarget) {
      setError(`Add a ${targetKind.toLowerCase()} first`);
      return;
    }

    const direction: SplitDirection =
      mode === 'Lent (They owe)'
        ? 'owed_to_you'
        : mode === 'Borrowed (You owe)'
          ? 'you_owe'
          : 'settlement';

    const chosenAccount =
      accountChoice !== NO_ACCOUNT_OPTION
        ? accounts.find((a) => a.name === accountChoice)
        : undefined;

    const defaultTitle =
      mode === 'Settle up'
        ? 'Settled up'
        : mode === 'Lent (They owe)'
          ? 'Split / Lent'
          : 'Split / Borrowed';

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSubmit({
      targetKind,
      targetId: matchedTarget.id,
      title: note.trim() || defaultTitle,
      amount: parsedAmount,
      direction,
      dateLabel: splitDate ? formatCalendarDate(splitDate) : getTodayLabel(),
      accountId: chosenAccount?.id,
      note: note.trim() || undefined,
    });
    onClose();
  };

  const hintText = useMemo(() => {
    if (!parsedAmount || accountChoice === NO_ACCOUNT_OPTION) return undefined;
    if (mode === 'Lent (They owe)') {
      return `Debits ${formatINR(parsedAmount)} from ${accountChoice}`;
    }
    if (mode === 'Borrowed (You owe)') {
      return `Credits +${formatINR(parsedAmount)} to ${accountChoice}`;
    }
    if (matchedTarget && matchedTarget.balance < 0) {
      return `Pays ${formatINR(parsedAmount)} from ${accountChoice}`;
    }
    return `Credits +${formatINR(parsedAmount)} to ${accountChoice}`;
  }, [parsedAmount, accountChoice, mode, matchedTarget]);

  return (
    <RuledSheet visible={visible} title="Add split" onClose={onClose}>
      <HeroAmountInput
        value={amountText}
        onChangeText={(v) => {
          setAmountText(v);
          if (error) setError('');
        }}
        accentColor={
          mode === 'Borrowed (You owe)' ? PlutoTheme.colors.red : undefined
        }
        hint={hintText}
        hintColor={
          mode === 'Lent (They owe)'
            ? PlutoTheme.colors.red
            : PlutoTheme.colors.green
        }
      />

      <RuledDropdownRow
        label="Type"
        menuTitle="SPLIT TYPE"
        options={SPLIT_MODES}
        value={mode}
        onChange={(v) => setMode(v as SplitActionMode)}
      />

      <RuledDropdownRow
        label="For"
        menuTitle="FRIEND OR GROUP"
        options={TARGET_KINDS}
        value={targetKind}
        onChange={(v) => handleKindChange(v as 'Friend' | 'Group')}
      />

      <RuledDropdownRow
        label={targetKind}
        menuTitle={`SELECT ${targetKind.toUpperCase()}`}
        options={targetNames}
        value={selectedName}
        onChange={setSelectedName}
      />

      <RuledDropdownRow
        label="Account"
        menuTitle="LINKED BANK ACCOUNT"
        options={accountOptions}
        value={accountChoice}
        onChange={setAccountChoice}
      />

      <RuledDateRow label="Date" value={splitDate} onChange={setSplitDate} />

      <RuledInputRow
        label="Note"
        value={note}
        onChangeText={setNote}
        placeholder="Dinner, Goa trip, rent..."
      />

      <RuledErrorText message={error} />

      <SheetSaveButton label="Save entry" onPress={handleSave} />
    </RuledSheet>
  );
}
