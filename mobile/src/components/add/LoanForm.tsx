import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import {
  Calendar,
  CalendarPlus,
  Landmark,
  Pencil,
  Percent,
  Repeat,
} from 'lucide-react-native';

import {
  ErrorBanner,
  parseAmountNumber,
  sanitizeAmountText,
} from '@/components/add/AddFormPrimitives';
import {
  CompactGlossyFooter,
  type DropdownItem,
  GlossDarkBox,
  GlossyDropdown,
  VerticalDateRoller,
} from '@/components/add/GlossyAddPrimitives';
import { useAccounts } from '@/hooks/useAccounts';
import { useLoans } from '@/hooks/useLoans';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { LoanFrequency } from '@/types/finance';
import { getTodayDate, toDateKey } from '@/utils/ledger';

const LOAN_NEW_PNG = require('../../../assets/icons/loan-new.png');
const LOAN_EMI_PNG = require('../../../assets/icons/loan-pay-emi.png');

type LoanMode = 'new-loan' | 'pay-emi';

const LOAN_MODES: readonly DropdownItem<LoanMode>[] = [
  { value: 'new-loan', label: 'New Loan' },
  { value: 'pay-emi', label: 'Pay EMI' },
];

const FREQUENCIES: readonly DropdownItem<LoanFrequency>[] = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Yearly', label: 'Yearly' },
];

export function LoanForm({
  initialMode = 'new-loan',
  onSuccess,
}: {
  initialMode?: LoanMode;
  onSuccess: () => void;
}) {
  const { accounts } = useAccounts();
  const { loans, createLoan, payInstallment } = useLoans();

  const [mode, setMode] = useState<LoanMode>(initialMode);
  const [name, setName] = useState('');
  const [outstandingText, setOutstandingText] = useState('');
  const [emiText, setEmiText] = useState('');
  const [interestText, setInterestText] = useState('9.5');
  const [totalInstallmentsText, setTotalInstallmentsText] = useState('24');
  const [dueDayText, setDueDayText] = useState('5');
  const [frequency, setFrequency] = useState<LoanFrequency>('Monthly');

  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(
    () => loans[0]?.id ?? null
  );
  const [payAmountText, setPayAmountText] = useState(() =>
    loans[0]?.emiAmount ? String(loans[0].emiAmount) : ''
  );
  const [accountId, setAccountId] = useState<string | null>(
    () => accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? null
  );
  const [note, setNote] = useState('');
  const [date, setDate] = useState<Date>(() => getTodayDate());
  const [error, setError] = useState<string | null>(null);

  const accentColor = mode === 'new-loan' ? '#EF4444' : '#22C55E';
  const ctaTextColor = mode === 'pay-emi' ? '#0A0A0B' : '#FFFFFF';

  const loanOptions = useMemo<DropdownItem<string>[]>(
    () =>
      loans.map((l) => ({
        value: l.id,
        label: l.name,
        sublabel: `EMI ${formatINR(l.emiAmount)}`,
      })),
    [loans]
  );

  const accountOptions = useMemo<DropdownItem<string>[]>(
    () =>
      accounts.map((a) => ({
        value: a.id,
        label: a.name,
        sublabel: formatINR(a.balance),
      })),
    [accounts]
  );

  const handleSubmit = () => {
    if (mode === 'new-loan') {
      if (!name.trim()) {
        setError('Enter a loan name (e.g. Home Loan).');
        return;
      }
      const outstanding = parseAmountNumber(outstandingText);
      const emiAmount = parseAmountNumber(emiText);
      if (outstanding <= 0) {
        setError('Enter the outstanding principal amount.');
        return;
      }
      if (emiAmount <= 0) {
        setError('Enter the installment (EMI) amount.');
        return;
      }

      const interestRate = Math.max(0, Number(interestText) || 0);
      const totalInstallments = Math.max(
        1,
        parseInt(totalInstallmentsText, 10) || 12
      );
      const dueDay = Math.min(28, Math.max(1, parseInt(dueDayText, 10) || 5));

      createLoan({
        name: name.trim(),
        outstanding,
        emiAmount,
        interestRate,
        interestPeriod: 'Yearly',
        repaymentFrequency: frequency,
        dueDay,
        paidInstallments: 0,
        totalInstallments,
        isCurrentPeriodPaid: false,
      });
      onSuccess();
      return;
    }

    if (!selectedLoanId) {
      setError('Select a loan to pay.');
      return;
    }
    const payAmount = parseAmountNumber(payAmountText);
    if (payAmount <= 0) {
      setError('Enter a valid installment amount.');
      return;
    }

    payInstallment({
      loanId: selectedLoanId,
      amount: payAmount,
      accountId: accountId ?? undefined,
      dateKey: toDateKey(date),
      note: note.trim() || undefined,
    });
    onSuccess();
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Amount Row */}
        <View style={styles.amountRow}>
          <GlossDarkBox borderRadius={20} style={styles.iconSquare}>
            <Image
              source={mode === 'new-loan' ? LOAN_NEW_PNG : LOAN_EMI_PNG}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
            />
          </GlossDarkBox>

          <View style={styles.amountInputWrap}>
            <TextInput
              value={
                mode === 'new-loan'
                  ? outstandingText
                    ? `₹${outstandingText}`
                    : ''
                  : payAmountText
                    ? `₹${payAmountText}`
                    : ''
              }
              onChangeText={(t) => {
                const clean = sanitizeAmountText(t);
                if (mode === 'new-loan') setOutstandingText(clean);
                else setPayAmountText(clean);
                if (error) setError(null);
              }}
              placeholder="₹0"
              placeholderTextColor="#6B6B70"
              keyboardType="decimal-pad"
              accessibilityLabel={
                mode === 'new-loan' ? 'Outstanding principal' : 'EMI payment'
              }
              selectionColor={accentColor}
              style={styles.amountInput}
            />
          </View>
        </View>

        <View style={styles.errorWrap}>
          <ErrorBanner message={error} />
        </View>

        {mode === 'pay-emi' ? (
          <View style={styles.dateSection}>
            <VerticalDateRoller
              value={date}
              onChange={setDate}
              accentColor={accentColor}
            />
          </View>
        ) : null}

        {/* 50/50 Dropdown Row */}
        <View style={styles.dropdownPairRow}>
          <GlossyDropdown
            title="Action"
            options={LOAN_MODES}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
            accentColor={accentColor}
            variant="pill"
            icon={<CalendarPlus size={16} color={accentColor} strokeWidth={1.75} />}
          />

          {mode === 'new-loan' ? (
            <GlossyDropdown
              title="Frequency"
              options={FREQUENCIES}
              value={frequency}
              onChange={setFrequency}
              accentColor={accentColor}
              variant="pill"
              icon={<Repeat size={16} color="#F2F2F2" strokeWidth={1.75} />}
            />
          ) : (
            <GlossyDropdown
              title="Pay From"
              options={accountOptions}
              value={accountId}
              placeholder="Account"
              onChange={setAccountId}
              accentColor={accentColor}
              variant="pill"
              addNewLabel="Add bank account"
              onAddNew={() => router.push('/add?type=account' as Href)}
              icon={<Landmark size={16} color="#F2F2F2" strokeWidth={1.75} />}
            />
          )}
        </View>

        {/* Hairline Detail Rows */}
        <View style={styles.inputRows}>
          {mode === 'new-loan' ? (
            <>
              <View style={[styles.inputRow, styles.firstRow]}>
                <View style={styles.inputRowLeft}>
                  <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={name}
                    onChangeText={(t) => {
                      setName(t);
                      if (error) setError(null);
                    }}
                    placeholder="Loan name (e.g. Car Loan)"
                    placeholderTextColor="#6B6B70"
                    maxLength={28}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>

              <View style={styles.splitRow}>
                <View style={[styles.inputRow, styles.halfInputRow]}>
                  <View style={styles.inputRowLeft}>
                    <CalendarPlus size={18} color="#8A8A8F" strokeWidth={1.75} />
                    <TextInput
                      value={emiText}
                      onChangeText={(t) => {
                        setEmiText(sanitizeAmountText(t));
                        if (error) setError(null);
                      }}
                      placeholder="EMI (₹)"
                      placeholderTextColor="#6B6B70"
                      keyboardType="decimal-pad"
                      selectionColor={accentColor}
                      style={styles.textInput}
                    />
                  </View>
                </View>

                <View style={[styles.inputRow, styles.halfInputRow]}>
                  <View style={styles.inputRowLeft}>
                    <Percent size={18} color="#8A8A8F" strokeWidth={1.75} />
                    <TextInput
                      value={interestText}
                      onChangeText={setInterestText}
                      placeholder="Rate %"
                      placeholderTextColor="#6B6B70"
                      keyboardType="decimal-pad"
                      selectionColor={accentColor}
                      style={styles.textInput}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.splitRow}>
                <View style={[styles.inputRow, styles.halfInputRow]}>
                  <View style={styles.inputRowLeft}>
                    <Repeat size={18} color="#8A8A8F" strokeWidth={1.75} />
                    <TextInput
                      value={totalInstallmentsText}
                      onChangeText={setTotalInstallmentsText}
                      placeholder="Installments (24)"
                      placeholderTextColor="#6B6B70"
                      keyboardType="number-pad"
                      maxLength={3}
                      selectionColor={accentColor}
                      style={styles.textInput}
                    />
                  </View>
                </View>

                <View style={[styles.inputRow, styles.halfInputRow]}>
                  <View style={styles.inputRowLeft}>
                    <Calendar size={18} color="#8A8A8F" strokeWidth={1.75} />
                    <TextInput
                      value={dueDayText}
                      onChangeText={setDueDayText}
                      placeholder="Due day (5)"
                      placeholderTextColor="#6B6B70"
                      keyboardType="number-pad"
                      maxLength={2}
                      selectionColor={accentColor}
                      style={styles.textInput}
                    />
                  </View>
                </View>
              </View>
            </>
          ) : (
            <>
              <GlossyDropdown
                title="Loan"
                options={loanOptions}
                value={selectedLoanId}
                placeholder="Select loan"
                onChange={(id) => {
                  setSelectedLoanId(id);
                  const found = loans.find((l) => l.id === id);
                  if (found) setPayAmountText(String(found.emiAmount));
                }}
                accentColor={accentColor}
                variant="row"
                icon={<CalendarPlus size={18} color="#8A8A8F" strokeWidth={1.75} />}
              />

              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder="Note (optional)"
                    placeholderTextColor="#6B6B70"
                    maxLength={120}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label={mode === 'new-loan' ? 'Add Loan' : 'Pay Installment'}
        onPress={handleSubmit}
        accentColor={accentColor}
        textColor={ctaTextColor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 6,
    paddingBottom: 24,
  },
  amountRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 24,
  },
  iconSquare: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountInputWrap: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amountInput: {
    width: '100%',
    textAlign: 'right',
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  errorWrap: {
    paddingHorizontal: 20,
  },
  dateSection: {
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  dropdownPairRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  inputRows: {
    marginTop: 2,
  },
  firstRow: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
  },
  inputRow: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  splitRow: {
    flexDirection: 'row',
  },
  halfInputRow: {
    flex: 1,
  },
  inputRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  textInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
});
