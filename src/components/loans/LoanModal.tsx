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
  RuledToggleRow,
  SheetDeleteButton,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { INTEREST_PERIODS, LOAN_FREQUENCIES } from '@/data/mockLoans';
import type { LoanFrequency, LoanItem } from '@/types/finance';

const LOAN_NAME_MAX = 24;

export type LoanInput = Omit<LoanItem, 'id'>;

interface LoanModalProps {
  visible: boolean;
  loan: LoanItem | null;
  onClose: () => void;
  onCreate: (input: LoanInput) => void;
  onUpdate: (id: string, input: LoanInput) => void;
  onDelete: (id: string) => void;
}

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

function clampDay(raw: string, fallback: number): number {
  const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(num) || num < 1) return fallback;
  return Math.min(31, num);
}

export function LoanModal({
  visible,
  loan,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: LoanModalProps) {
  const isEditing = loan !== null;

  const [outstandingText, setOutstandingText] = useState('');
  const [emiText, setEmiText] = useState('');
  const [name, setName] = useState('');
  const [rateText, setRateText] = useState('');
  const [interestPeriod, setInterestPeriod] =
    useState<LoanFrequency>('Yearly');
  const [repaymentFrequency, setRepaymentFrequency] =
    useState<LoanFrequency>('Monthly');
  const [dueDayText, setDueDayText] = useState('7');
  const [paidText, setPaidText] = useState('0');
  const [totalText, setTotalText] = useState('12');
  const [isCurrentPeriodPaid, setIsCurrentPeriodPaid] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (loan) {
      setOutstandingText(
        loan.outstanding > 0 ? loan.outstanding.toLocaleString('en-IN') : '0'
      );
      setEmiText(
        loan.emiAmount > 0 ? loan.emiAmount.toLocaleString('en-IN') : ''
      );
      setName(loan.name.slice(0, LOAN_NAME_MAX));
      setRateText(String(loan.interestRate));
      setInterestPeriod(loan.interestPeriod);
      setRepaymentFrequency(loan.repaymentFrequency);
      setDueDayText(String(loan.dueDay));
      setPaidText(String(loan.paidInstallments));
      setTotalText(String(loan.totalInstallments));
      setIsCurrentPeriodPaid(loan.isCurrentPeriodPaid);
    } else {
      setOutstandingText('');
      setEmiText('');
      setName('');
      setRateText('8.5');
      setInterestPeriod('Yearly');
      setRepaymentFrequency('Monthly');
      setDueDayText('7');
      setPaidText('0');
      setTotalText('12');
      setIsCurrentPeriodPaid(false);
    }
    setError('');
    setConfirmDeleteOpen(false);
  }, [visible, loan]);

  const parsedOutstanding = useMemo(
    () => parseRuledAmount(outstandingText),
    [outstandingText]
  );
  const parsedEmi = useMemo(() => parseRuledAmount(emiText), [emiText]);

  const handleSave = () => {
    const trimmedName = name.trim().slice(0, LOAN_NAME_MAX);
    if (!trimmedName) {
      setError('Enter a loan name');
      return;
    }
    if (parsedOutstanding <= 0 && !isEditing) {
      setError('Enter total outstanding amount');
      return;
    }
    if (parsedEmi <= 0) {
      setError('Enter installment amount');
      return;
    }

    const totalNum = Math.max(1, parseRuledAmount(totalText) || 12);
    const paidNum = Math.min(totalNum, Math.max(0, parseRuledAmount(paidText)));
    const parsedRate = Math.max(0, parseFloat(rateText) || 0);

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const payload: LoanInput = {
      name: trimmedName,
      outstanding: parsedOutstanding,
      emiAmount: parsedEmi,
      interestRate: Math.round(parsedRate * 100) / 100,
      interestPeriod,
      repaymentFrequency,
      dueDay: clampDay(dueDayText, 7),
      paidInstallments: paidNum,
      totalInstallments: totalNum,
      isCurrentPeriodPaid,
    };

    if (isEditing) {
      onUpdate(loan.id, payload);
    } else {
      onCreate(payload);
    }
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={isEditing ? 'Edit loan' : 'New loan'}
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
          title="Delete loan?"
          message={`Are you sure you want to remove "${
            loan?.name ?? 'this loan'
          }"? Past payment transactions remain in your ledger.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            if (!loan) return;
            setConfirmDeleteOpen(false);
            onDelete(loan.id);
            onClose();
          }}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      }
    >
      <HeroAmountInput
        value={outstandingText}
        onChangeText={(v) => {
          setOutstandingText(v);
          if (error) setError('');
        }}
      />

      <RuledInputRow
        label="EMI (₹)"
        value={emiText}
        onChangeText={(text) => {
          setEmiText(formatRuledDigits(text));
          if (error) setError('');
        }}
        keyboardType="numeric"
        placeholder="18,500"
        tabular
      />

      <RuledInputRow
        label="Name"
        value={name}
        onChangeText={(text) => {
          setName(text.slice(0, LOAN_NAME_MAX));
          if (error) setError('');
        }}
        maxLength={LOAN_NAME_MAX}
        placeholder="Car Loan · HDFC"
        suffix={`${name.length}/${LOAN_NAME_MAX}`}
      />

      <RuledInputRow
        label="Rate (%)"
        value={rateText}
        onChangeText={(text) => setRateText(sanitizeDecimal(text))}
        keyboardType="decimal-pad"
        placeholder="8.5"
        tabular
      />

      <RuledDropdownRow
        label="Rate basis"
        menuTitle="INTEREST PERIOD"
        options={INTEREST_PERIODS}
        value={interestPeriod}
        onChange={(v) => setInterestPeriod(v as LoanFrequency)}
      />

      <RuledDropdownRow
        label="Frequency"
        menuTitle="INSTALLMENT FREQUENCY"
        options={LOAN_FREQUENCIES}
        value={repaymentFrequency}
        onChange={(v) => setRepaymentFrequency(v as LoanFrequency)}
      />

      <RuledInputRow
        label="Due day"
        value={dueDayText}
        onChangeText={(text) =>
          setDueDayText(text.replace(/[^0-9]/g, '').slice(0, 2))
        }
        keyboardType="numeric"
        maxLength={2}
        placeholder="7"
        tabular
      />

      <RuledInputRow
        label="Paid count"
        value={paidText}
        onChangeText={(text) =>
          setPaidText(text.replace(/[^0-9]/g, '').slice(0, 3))
        }
        keyboardType="numeric"
        maxLength={3}
        placeholder="0"
        tabular
      />

      <RuledInputRow
        label="Total count"
        value={totalText}
        onChangeText={(text) =>
          setTotalText(text.replace(/[^0-9]/g, '').slice(0, 3))
        }
        keyboardType="numeric"
        maxLength={3}
        placeholder="36"
        tabular
      />

      <RuledToggleRow
        label="Status"
        value={isCurrentPeriodPaid}
        onValueChange={setIsCurrentPeriodPaid}
        hint="Paid this cycle"
      />

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={isEditing ? 'Save changes' : 'Add loan'}
        onPress={handleSave}
      />

      {isEditing ? (
        <SheetDeleteButton
          label="Delete loan"
          onPress={() => {
            void Haptics.selectionAsync();
            setConfirmDeleteOpen(true);
          }}
        />
      ) : null}
    </RuledSheet>
  );
}
