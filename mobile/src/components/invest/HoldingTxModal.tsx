import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import {
  HeroAmountInput,
  parseRuledAmount,
  RuledDateRow,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetDeleteButton,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { useAccounts } from '@/hooks/useAccounts';
import type { HoldingTxInput } from '@/hooks/useInvestments';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type {
  HoldingTransaction,
  HoldingTxType,
  InvestmentItem,
} from '@/types/finance';

const TX_TYPES: readonly HoldingTxType[] = ['Buy', 'SIP', 'Sell'];
const NO_ACCOUNT_OPTION = 'None (log only)';

interface HoldingTxModalProps {
  visible: boolean;
  transaction: HoldingTransaction | null;
  initialType?: HoldingTxType;
  holdings?: InvestmentItem[];
  onClose: () => void;
  onCreate: (input: HoldingTxInput, holdingId?: string) => void;
  onUpdate: (txId: string, input: HoldingTxInput) => void;
  onDelete: (txId: string) => void;
}

export function HoldingTxModal({
  visible,
  transaction,
  initialType = 'Buy',
  holdings,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: HoldingTxModalProps) {
  const { accounts } = useAccounts();
  const isEditing = transaction !== null;

  const [selectedHoldingId, setSelectedHoldingId] = useState<string>('');
  const [amountText, setAmountText] = useState('');
  const [txType, setTxType] = useState<HoldingTxType>(initialType);
  const [txDate, setTxDate] = useState<Date | null>(() => new Date());
  const [accountChoice, setAccountChoice] = useState<string>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const accountOptions = useMemo(
    () => [...accounts.map((a) => a.name), NO_ACCOUNT_OPTION],
    [accounts]
  );
  const holdingOptions = useMemo(
    () => (holdings ?? []).map((h) => h.name),
    [holdings]
  );

  useEffect(() => {
    if (!visible) return;
    const primary = accounts.find((a) => a.isPrimary) ?? accounts[0];
    if (transaction) {
      setAmountText(
        transaction.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      );
      setTxType(transaction.type);
      setNote(transaction.note ?? '');
      const linked = transaction.accountId
        ? accounts.find((a) => a.id === transaction.accountId)
        : undefined;
      setAccountChoice(linked?.name ?? NO_ACCOUNT_OPTION);
    } else {
      setSelectedHoldingId(holdings?.[0]?.id ?? '');
      setAmountText('');
      setTxType(initialType);
      setTxDate(new Date());
      setNote('');
      setAccountChoice(primary?.name ?? NO_ACCOUNT_OPTION);
    }
    setError('');
    setConfirmDeleteOpen(false);
  }, [visible, transaction, initialType, holdings, accounts]);

  const parsedAmount = useMemo(() => parseRuledAmount(amountText), [amountText]);
  const isSell = txType === 'Sell';

  const handleSave = () => {
    if (holdings && !isEditing && !selectedHoldingId) {
      setError('Select a holding');
      return;
    }
    if (parsedAmount <= 0) {
      setError('Enter a valid amount');
      return;
    }

    const chosenAccount =
      accountChoice !== NO_ACCOUNT_OPTION
        ? accounts.find((a) => a.name === accountChoice)
        : undefined;

    const dateLabel =
      transaction && !txDate
        ? transaction.dateLabel
        : txDate
          ? formatCalendarDate(txDate)
          : '04 Dec 2026';

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const payload: HoldingTxInput = {
      dateLabel,
      type: txType,
      amount: parsedAmount,
      accountId: chosenAccount?.id,
      note: note.trim() || undefined,
    };

    if (isEditing) {
      onUpdate(transaction.id, payload);
    } else {
      onCreate(payload, selectedHoldingId || undefined);
    }
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={isEditing ? 'Edit transaction' : 'Add transaction'}
      onClose={onClose}
      onRequestClose={() => {
        if (confirmDeleteOpen) {
          setConfirmDeleteOpen(false);
        } else {
          onClose();
        }
      }}
      overlayModal={
        <ConfirmModal
          visible={confirmDeleteOpen}
          title="Delete transaction?"
          message="This will remove the transaction and update your invested total and linked account balance."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            if (!transaction) return;
            setConfirmDeleteOpen(false);
            onDelete(transaction.id);
            onClose();
          }}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      }
    >
      <HeroAmountInput
        value={amountText}
        onChangeText={(v) => {
          setAmountText(v);
          if (error) setError('');
        }}
        accentColor={isSell ? PlutoTheme.colors.red : undefined}
        hint={
          isSell && parsedAmount > 0 && accountChoice !== NO_ACCOUNT_OPTION
            ? `Adds +${formatINR(parsedAmount)} to ${accountChoice}`
            : undefined
        }
        hintColor={PlutoTheme.colors.green}
      />

      {holdings && holdings.length > 0 && !isEditing ? (
        <RuledDropdownRow
          label="Holding"
          menuTitle="SELECT HOLDING"
          options={holdingOptions}
          value={
            holdings.find((h) => h.id === selectedHoldingId)?.name ??
            holdingOptions[0]
          }
          onChange={(name) => {
            const match = holdings.find((h) => h.name === name);
            if (match) setSelectedHoldingId(match.id);
          }}
        />
      ) : null}

      <RuledDropdownRow
        label="Type"
        menuTitle="TRANSACTION TYPE"
        options={TX_TYPES}
        value={txType}
        onChange={(val) => {
          const next = val as HoldingTxType;
          setTxType(next);
          if (
            next === 'Sell' &&
            accountChoice === NO_ACCOUNT_OPTION &&
            accounts.length > 0
          ) {
            const primary = accounts.find((a) => a.isPrimary) ?? accounts[0];
            setAccountChoice(primary.name);
          }
        }}
      />

      <RuledDropdownRow
        label={isSell ? 'Credit to' : 'Account'}
        menuTitle={isSell ? 'WHERE SHOULD PROCEEDS GO?' : 'DEBIT ACCOUNT'}
        options={accountOptions}
        value={accountChoice}
        onChange={setAccountChoice}
      />

      <RuledDateRow label="Date" value={txDate} onChange={setTxDate} />

      <RuledInputRow
        label="Note"
        value={note}
        onChangeText={setNote}
        placeholder={isSell ? 'Partial redemption' : 'Optional note'}
      />

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={isEditing ? 'Save changes' : 'Save transaction'}
        onPress={handleSave}
      />

      {isEditing ? (
        <SheetDeleteButton
          label="Delete transaction"
          onPress={() => {
            void Haptics.selectionAsync();
            setConfirmDeleteOpen(true);
          }}
        />
      ) : null}
    </RuledSheet>
  );
}
