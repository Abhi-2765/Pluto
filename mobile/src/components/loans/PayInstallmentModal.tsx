import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import { formatCalendarDate } from '@/components/ui/DatePickerField';
import {
  HeroAmountInput,
  parseRuledAmount,
  RuledDateRow,
  RuledDropdownRow,
  RuledErrorText,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { useAccounts } from '@/hooks/useAccounts';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { LoanItem } from '@/types/finance';
import { getTodayDate, toDateKey } from '@/utils/ledger';

interface PayInstallmentModalProps {
  visible: boolean;
  loans: LoanItem[];
  onClose: () => void;
  onPay: (payload: {
    loanId: string;
    amount: number;
    accountId?: string;
    dateKey?: string;
    note?: string;
  }) => void;
}

export function PayInstallmentModal({
  visible,
  loans,
  onClose,
  onPay,
}: PayInstallmentModalProps) {
  const { accounts } = useAccounts();

  const activeLoans = useMemo(
    () => loans.filter((l) => l.outstanding > 0),
    [loans]
  );

  const [selectedLoanName, setSelectedLoanName] = useState<string>('');
  const [amountText, setAmountText] = useState('');
  const [accountName, setAccountName] = useState<string>('');
  const [payDate, setPayDate] = useState<Date | null>(getTodayDate);
  const [error, setError] = useState('');

  const loanOptions = useMemo(
    () =>
      activeLoans.length > 0
        ? activeLoans.map((l) => l.name)
        : ['No active loans'],
    [activeLoans]
  );

  const selectedLoan = useMemo(
    () => activeLoans.find((l) => l.name === selectedLoanName) ?? activeLoans[0],
    [activeLoans, selectedLoanName]
  );

  useEffect(() => {
    if (!visible) return;
    const defaultLoan =
      activeLoans.find((l) => !l.isCurrentPeriodPaid) ?? activeLoans[0];
    if (defaultLoan) {
      setSelectedLoanName(defaultLoan.name);
      setAmountText(defaultLoan.emiAmount.toLocaleString('en-IN'));
    } else {
      setSelectedLoanName('No active loans');
      setAmountText('');
    }
    const primaryAcc = accounts.find((a) => a.isPrimary) ?? accounts[0];
    setAccountName(primaryAcc?.name ?? 'No account');
    setPayDate(getTodayDate());
    setError('');
  }, [visible, activeLoans, accounts]);

  const parsedAmount = useMemo(() => parseRuledAmount(amountText), [amountText]);
  const accountOptions = useMemo(
    () => (accounts.length > 0 ? accounts.map((a) => a.name) : ['No account']),
    [accounts]
  );

  const remainingAfter = selectedLoan
    ? Math.max(0, selectedLoan.outstanding - parsedAmount)
    : 0;

  const handleConfirm = () => {
    if (!selectedLoan) {
      setError('No active loan available to pay');
      return;
    }
    if (parsedAmount <= 0) {
      setError('Enter a valid installment amount');
      return;
    }

    const chosenAccount = accounts.find((a) => a.name === accountName);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    onPay({
      loanId: selectedLoan.id,
      amount: parsedAmount,
      accountId: chosenAccount?.id,
      dateKey: payDate ? toDateKey(payDate) : undefined,
      note: payDate ? `EMI paid ${formatCalendarDate(payDate)}` : undefined,
    });
    onClose();
  };

  return (
    <RuledSheet visible={visible} title="Pay installment" onClose={onClose}>
      <HeroAmountInput
        value={amountText}
        onChangeText={(v) => {
          setAmountText(v);
          if (error) setError('');
        }}
        hint={
          selectedLoan && parsedAmount > 0
            ? `${formatINR(remainingAfter)} remaining · Counts as expense`
            : undefined
        }
        hintColor={PlutoTheme.colors.green}
      />

      <RuledDropdownRow
        label="Loan"
        menuTitle="SELECT LOAN"
        options={loanOptions}
        value={selectedLoanName}
        onChange={(name) => {
          setSelectedLoanName(name);
          const matched = activeLoans.find((l) => l.name === name);
          if (matched) {
            setAmountText(matched.emiAmount.toLocaleString('en-IN'));
          }
          if (error) setError('');
        }}
      />

      <RuledDropdownRow
        label="Account"
        menuTitle="DEBIT ACCOUNT"
        options={accountOptions}
        value={accountName}
        onChange={setAccountName}
      />

      <RuledDateRow label="Date" value={payDate} onChange={setPayDate} />

      <RuledErrorText message={error} />

      <SheetSaveButton
        label="Record payment"
        onPress={handleConfirm}
        disabled={activeLoans.length === 0}
      />
    </RuledSheet>
  );
}
