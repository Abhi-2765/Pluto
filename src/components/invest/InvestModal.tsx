import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { CategoryBadge } from '@/components/ui/CategoryIcon';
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
import { INVESTMENT_CATEGORY_EMOJI } from '@/data/mockCategories';
import { INVESTMENT_CATEGORIES } from '@/data/mockInvest';
import { useAccounts } from '@/hooks/useAccounts';
import type { HoldingCreateInput } from '@/hooks/useInvestments';
import { PlutoTheme } from '@/theme/tokens';
import type { InvestmentCategory, InvestmentItem } from '@/types/finance';

const NAME_MAX = 28;
const SIP_FREQUENCIES = ['Weekly', 'Monthly', 'Quarterly', 'Yearly'] as const;
const CATEGORY_OPTIONS = INVESTMENT_CATEGORIES.map((c) => c.category);

export type InvestmentInput = HoldingCreateInput;

interface InvestModalProps {
  visible: boolean;
  holding: InvestmentItem | null;
  initialCategory?: InvestmentCategory;
  initialIsSip?: boolean;
  onClose: () => void;
  onCreate: (input: InvestmentInput, accountId?: string) => void;
  onUpdate: (id: string, input: InvestmentInput) => void;
  onDelete: (id: string) => void;
}

export function InvestModal({
  visible,
  holding,
  initialCategory,
  initialIsSip = false,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: InvestModalProps) {
  const { accounts } = useAccounts();
  const isEditing = holding !== null;

  const [amountText, setAmountText] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InvestmentCategory>('Mutual Funds');
  const [isSip, setIsSip] = useState(false);
  const [sipAmountText, setSipAmountText] = useState('');
  const [sipFrequency, setSipFrequency] =
    useState<(typeof SIP_FREQUENCIES)[number]>('Monthly');
  const [logTransaction, setLogTransaction] = useState(true);
  const [accountName, setAccountName] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (holding) {
      setAmountText(
        holding.invested.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      );
      setName(holding.name.slice(0, NAME_MAX));
      setCategory(holding.category);
      setIsSip(Boolean(holding.isSip));
      setSipAmountText(
        holding.sipAmount ? String(holding.sipAmount) : ''
      );
      setSipFrequency(holding.sipFrequency ?? 'Monthly');
      setLogTransaction(false);
    } else {
      setAmountText('');
      setName('');
      setCategory(initialCategory ?? 'Mutual Funds');
      setIsSip(Boolean(initialIsSip));
      setSipAmountText('');
      setSipFrequency('Monthly');
      setLogTransaction(true);
    }
    const primaryAcc = accounts.find((a) => a.isPrimary) ?? accounts[0];
    setAccountName(primaryAcc?.name ?? 'No account');
    setError('');
    setConfirmDeleteOpen(false);
  }, [visible, holding, initialCategory, initialIsSip, accounts]);

  const parsedAmount = useMemo(() => parseRuledAmount(amountText), [amountText]);
  const parsedSipAmount = useMemo(
    () => parseRuledAmount(sipAmountText),
    [sipAmountText]
  );
  const accountOptions = useMemo(
    () => (accounts.length > 0 ? accounts.map((a) => a.name) : ['No account']),
    [accounts]
  );

  const catMeta = INVESTMENT_CATEGORY_EMOJI[category];

  const handleSave = () => {
    const trimmedName = name.trim().slice(0, NAME_MAX);
    if (!trimmedName) {
      setError('Enter an investment name');
      return;
    }
    if (parsedAmount <= 0) {
      setError('Enter invested amount');
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const payload: InvestmentInput = {
      name: trimmedName,
      category,
      invested: parsedAmount,
      isSip,
      sipAmount: isSip ? parsedSipAmount || parsedAmount : undefined,
      sipStatus: isSip ? (holding?.sipStatus ?? 'Active') : undefined,
      sipFrequency: isSip ? sipFrequency : undefined,
      nextSipLabel: isSip ? (holding?.nextSipLabel ?? 'Next cycle') : undefined,
    };

    if (isEditing) {
      onUpdate(holding.id, payload);
    } else {
      const chosenAccount = logTransaction
        ? accounts.find((a) => a.name === accountName)
        : undefined;
      onCreate(payload, chosenAccount?.id);
    }
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={
        isEditing
          ? 'Edit investment'
          : initialIsSip
            ? 'Add SIP'
            : 'Add investment'
      }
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
          title="Delete investment?"
          message={`Are you sure you want to remove "${
            holding?.name ?? 'this holding'
          }" from your portfolio?`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            if (!holding) return;
            setConfirmDeleteOpen(false);
            onDelete(holding.id);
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
        leftSlot={
          <CategoryBadge
            icon={catMeta.icon}
            emoji={catMeta.emoji}
            color={PlutoTheme.colors.gold}
            size={56}
            emojiSize={26}
          />
        }
      />

      <RuledInputRow
        label="Name"
        value={name}
        onChangeText={(text) => {
          setName(text.slice(0, NAME_MAX));
          if (error) setError('');
        }}
        maxLength={NAME_MAX}
        placeholder="Parag Parikh Flexi Cap"
        suffix={`${name.length}/${NAME_MAX}`}
      />

      <RuledDropdownRow
        label="Category"
        menuTitle="INVESTMENT CATEGORY"
        options={CATEGORY_OPTIONS}
        value={category}
        onChange={(v) => setCategory(v as InvestmentCategory)}
      />

      <RuledToggleRow
        label="SIP"
        value={isSip}
        onValueChange={setIsSip}
        hint="Recurring SIP"
      />

      {isSip ? (
        <>
          <RuledInputRow
            label="SIP amount"
            value={sipAmountText}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^0-9.]/g, '');
              const parts = cleaned.split('.');
              const normalized =
                parts.length > 1
                  ? `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`
                  : cleaned;
              setSipAmountText(normalized);
            }}
            keyboardType="decimal-pad"
            placeholder="₹ 10,000"
            tabular
          />
          <RuledDropdownRow
            label="Frequency"
            menuTitle="SIP FREQUENCY"
            options={SIP_FREQUENCIES}
            value={sipFrequency}
            onChange={(v) =>
              setSipFrequency(v as (typeof SIP_FREQUENCIES)[number])
            }
          />
        </>
      ) : null}

      {!isEditing ? (
        <>
          <RuledToggleRow
            label="Log txn"
            value={logTransaction}
            onValueChange={setLogTransaction}
            hint="Debit bank account"
          />
          {logTransaction ? (
            <RuledDropdownRow
              label="Account"
              menuTitle="BANK ACCOUNT"
              options={accountOptions}
              value={accountName}
              onChange={setAccountName}
            />
          ) : null}
        </>
      ) : null}

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={isEditing ? 'Save changes' : 'Save investment'}
        onPress={handleSave}
      />

      {isEditing ? (
        <SheetDeleteButton
          label="Delete investment"
          onPress={() => {
            void Haptics.selectionAsync();
            setConfirmDeleteOpen(true);
          }}
        />
      ) : null}
    </RuledSheet>
  );
}
