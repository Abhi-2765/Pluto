import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  formatRuledDigits,
  HeroAmountInput,
  parseRuledAmount,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetDeleteButton,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { getLimitLeftColor } from '@/data/mockCreditCards';
import { formatINR } from '@/theme/tokens';
import type { CardNetwork, CreditCardItem } from '@/types/finance';

const CARD_NAME_MAX = 20;
const NETWORKS: readonly CardNetwork[] = ['Visa', 'Mastercard', 'RuPay', 'Amex'];

export type CreditCardInput = Omit<CreditCardItem, 'id' | 'last4'>;

interface CreditCardModalProps {
  visible: boolean;
  card: CreditCardItem | null;
  onClose: () => void;
  onCreate: (input: CreditCardInput) => void;
  onUpdate: (id: string, input: CreditCardInput) => void;
  onDelete: (id: string) => void;
}

function clampDay(raw: string, fallback: number): number {
  const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(num) || num < 1) return fallback;
  return Math.min(31, num);
}

export function CreditCardModal({
  visible,
  card,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: CreditCardModalProps) {
  const isEditing = card !== null;

  const [outstandingText, setOutstandingText] = useState('');
  const [limitText, setLimitText] = useState('');
  const [name, setName] = useState('');
  const [billingDayText, setBillingDayText] = useState('20');
  const [dueDayText, setDueDayText] = useState('5');
  const [network, setNetwork] = useState<CardNetwork>('Visa');
  const [error, setError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (card) {
      setOutstandingText(
        card.outstanding > 0 ? card.outstanding.toLocaleString('en-IN') : '0'
      );
      setLimitText(card.limit.toLocaleString('en-IN'));
      setName(card.name.slice(0, CARD_NAME_MAX));
      setBillingDayText(String(card.billingDay));
      setDueDayText(String(card.dueDay));
      setNetwork(card.network);
    } else {
      setOutstandingText('');
      setLimitText('');
      setName('');
      setBillingDayText('20');
      setDueDayText('5');
      setNetwork('Visa');
    }
    setError('');
    setConfirmDeleteOpen(false);
  }, [visible, card]);

  const parsedOutstanding = useMemo(
    () => parseRuledAmount(outstandingText),
    [outstandingText]
  );
  const parsedLimit = useMemo(() => parseRuledAmount(limitText), [limitText]);
  const limitLeft = Math.max(0, parsedLimit - parsedOutstanding);
  const limitLeftPct =
    parsedLimit > 0
      ? Math.max(0, Math.min(100, (limitLeft / parsedLimit) * 100))
      : 100;
  const previewColor = getLimitLeftColor(limitLeftPct);

  const handleSave = () => {
    const trimmedName = name.trim().slice(0, CARD_NAME_MAX);
    if (!trimmedName) {
      setError('Enter a card name');
      return;
    }
    if (parsedLimit <= 0) {
      setError('Enter a valid credit limit');
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const payload: CreditCardInput = {
      name: trimmedName,
      network,
      outstanding: parsedOutstanding,
      limit: parsedLimit,
      dueDay: clampDay(dueDayText, 5),
      billingDay: clampDay(billingDayText, 20),
    };

    if (isEditing) {
      onUpdate(card.id, payload);
    } else {
      onCreate(payload);
    }
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={isEditing ? 'Edit credit card' : 'New credit card'}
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
          title="Delete card?"
          message={`Are you sure you want to remove "${
            card?.name ?? 'this card'
          }" from your cards?`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            if (!card) return;
            setConfirmDeleteOpen(false);
            onDelete(card.id);
            onClose();
          }}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      }
    >
      <HeroAmountInput
        value={outstandingText}
        onChangeText={setOutstandingText}
        hint={
          parsedLimit > 0
            ? `Limit left: ${formatINR(limitLeft)} · ${Math.round(limitLeftPct)}%`
            : undefined
        }
        hintColor={previewColor}
      />

      <RuledInputRow
        label="Limit (₹)"
        value={limitText}
        onChangeText={(text) => {
          setLimitText(formatRuledDigits(text));
          if (error) setError('');
        }}
        keyboardType="numeric"
        placeholder="1,50,000"
        tabular
      />

      <RuledInputRow
        label="Name"
        value={name}
        onChangeText={(text) => {
          setName(text.slice(0, CARD_NAME_MAX));
          if (error) setError('');
        }}
        maxLength={CARD_NAME_MAX}
        placeholder="HDFC Millennia"
        suffix={`${name.length}/${CARD_NAME_MAX}`}
      />

      <RuledDropdownRow
        label="Network"
        menuTitle="CARD NETWORK"
        options={NETWORKS}
        value={network}
        onChange={(v) => setNetwork(v as CardNetwork)}
      />

      <RuledInputRow
        label="Billing day"
        value={billingDayText}
        onChangeText={(text) =>
          setBillingDayText(text.replace(/[^0-9]/g, '').slice(0, 2))
        }
        keyboardType="numeric"
        maxLength={2}
        placeholder="20"
        tabular
      />

      <RuledInputRow
        label="Due day"
        value={dueDayText}
        onChangeText={(text) =>
          setDueDayText(text.replace(/[^0-9]/g, '').slice(0, 2))
        }
        keyboardType="numeric"
        maxLength={2}
        placeholder="5"
        tabular
      />

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={isEditing ? 'Save changes' : 'Add card'}
        onPress={handleSave}
      />

      {isEditing ? (
        <SheetDeleteButton
          label="Delete card"
          onPress={() => {
            void Haptics.selectionAsync();
            setConfirmDeleteOpen(true);
          }}
        />
      ) : null}
    </RuledSheet>
  );
}
