import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  HeroAmountInput,
  parseRuledAmount,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  RuledToggleRow,
  SheetDeleteButton,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import {
  ACCOUNT_NAME_MAX,
  ACCOUNT_TYPE_MAX,
  ACCOUNT_TYPE_PRESETS,
  type AccountInput,
} from '@/hooks/useAccounts';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { BankAccount } from '@/types/finance';

const TYPE_OPTIONS = [...ACCOUNT_TYPE_PRESETS, 'Custom'] as const;
type AccountTypeOption = (typeof TYPE_OPTIONS)[number];

interface AccountModalProps {
  visible: boolean;
  account: BankAccount | null;
  onClose: () => void;
  onCreate: (input: AccountInput) => void;
  onUpdate: (id: string, input: AccountInput) => void;
  onDelete: (id: string) => void;
}

export function AccountModal({
  visible,
  account,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: AccountModalProps) {
  const isEditing = account !== null;

  const [balanceText, setBalanceText] = useState('');
  const [typeChoice, setTypeChoice] = useState<AccountTypeOption>('Saving');
  const [customKind, setCustomKind] = useState('');
  const [name, setName] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (account) {
      setBalanceText(
        account.balance > 0 ? account.balance.toLocaleString('en-IN') : '0'
      );
      const matchedPreset = ACCOUNT_TYPE_PRESETS.find(
        (preset) => preset.toLowerCase() === account.kind.trim().toLowerCase()
      );
      if (matchedPreset) {
        setTypeChoice(matchedPreset);
        setCustomKind('');
      } else {
        setTypeChoice('Custom');
        setCustomKind(account.kind.slice(0, ACCOUNT_TYPE_MAX));
      }
      setName(account.name.slice(0, ACCOUNT_NAME_MAX));
      setIsPrimary(Boolean(account.isPrimary));
    } else {
      setBalanceText('');
      setTypeChoice('Saving');
      setCustomKind('');
      setName('');
      setIsPrimary(false);
    }
    setError('');
    setConfirmDeleteOpen(false);
  }, [visible, account]);

  const parsedBalance = useMemo(
    () => parseRuledAmount(balanceText),
    [balanceText]
  );

  const balanceDelta = isEditing ? parsedBalance - account.balance : 0;

  const handleSave = () => {
    const trimmedName = name.trim().slice(0, ACCOUNT_NAME_MAX);
    const resolvedKind = typeChoice === 'Custom' ? customKind : typeChoice;
    const trimmedKind = resolvedKind.trim().slice(0, ACCOUNT_TYPE_MAX);

    if (!trimmedName) {
      setError('Enter an account name');
      return;
    }
    if (!trimmedKind) {
      setError('Enter a custom account type');
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const payload: AccountInput = {
      name: trimmedName,
      kind: trimmedKind,
      balance: parsedBalance,
      isPrimary,
    };

    if (isEditing) {
      onUpdate(account.id, payload);
    } else {
      onCreate(payload);
    }
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={isEditing ? 'Edit account' : 'New account'}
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
          title="Delete account?"
          message={`Are you sure you want to delete "${
            account?.name ?? 'this account'
          }"? Existing transactions will be kept and marked as <${
            account?.name ?? 'Account'
          }|Deprecated>.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            if (!account) return;
            setConfirmDeleteOpen(false);
            onDelete(account.id);
            onClose();
          }}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      }
    >
      <HeroAmountInput
        value={balanceText}
        onChangeText={setBalanceText}
        hint={
          isEditing && balanceDelta !== 0
            ? `${formatINR(balanceDelta, true)} · Counts as ${
                balanceDelta > 0 ? 'an income' : 'an expense'
              } transaction`
            : undefined
        }
        hintColor={
          balanceDelta > 0 ? PlutoTheme.colors.green : PlutoTheme.colors.red
        }
      />

      <RuledInputRow
        label="Name"
        value={name}
        onChangeText={(text) => {
          setName(text.slice(0, ACCOUNT_NAME_MAX));
          if (error) setError('');
        }}
        maxLength={ACCOUNT_NAME_MAX}
        placeholder="HDFC Savings"
        suffix={`${name.length}/${ACCOUNT_NAME_MAX}`}
      />

      <RuledDropdownRow
        label="Type"
        menuTitle="ACCOUNT TYPE"
        options={TYPE_OPTIONS}
        value={typeChoice}
        onChange={(val) => {
          setTypeChoice(val as AccountTypeOption);
          if (error) setError('');
        }}
      />

      {typeChoice === 'Custom' ? (
        <RuledInputRow
          label="Custom"
          value={customKind}
          onChangeText={(text) => {
            setCustomKind(text.slice(0, ACCOUNT_TYPE_MAX));
            if (error) setError('');
          }}
          maxLength={ACCOUNT_TYPE_MAX}
          placeholder="Cash, Wallet, NRE"
          suffix={`${customKind.length}/${ACCOUNT_TYPE_MAX}`}
        />
      ) : null}

      <RuledToggleRow
        label="Primary"
        value={isPrimary}
        onValueChange={setIsPrimary}
        hint="Default quick account"
      />

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={isEditing ? 'Save changes' : 'Create account'}
        onPress={handleSave}
      />

      {isEditing ? (
        <SheetDeleteButton
          label="Delete account"
          onPress={() => {
            void Haptics.selectionAsync();
            setConfirmDeleteOpen(true);
          }}
        />
      ) : null}
    </RuledSheet>
  );
}
