import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { Calendar, CreditCard, Landmark, Pencil } from 'lucide-react-native';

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
import { useCreditCards } from '@/hooks/useCreditCards';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { CardNetwork } from '@/types/finance';
import { getTodayDate, toDateKey } from '@/utils/ledger';

const CARD_ADD_PNG = require('../../../assets/icons/credit-cards.png');
const CARD_PAY_PNG = require('../../../assets/icons/card-pay-bill.png');

type CardMode = 'add-card' | 'pay-bill';

const CARD_MODES: readonly DropdownItem<CardMode>[] = [
  { value: 'add-card', label: 'New Card' },
  { value: 'pay-bill', label: 'Pay Bill' },
];

const NETWORKS: readonly DropdownItem<CardNetwork>[] = [
  { value: 'Visa', label: 'Visa' },
  { value: 'Mastercard', label: 'Mastercard' },
  { value: 'RuPay', label: 'RuPay' },
  { value: 'Amex', label: 'Amex' },
  { value: 'Other', label: 'Other' },
];

export function CreditCardForm({
  initialMode = 'add-card',
  onSuccess,
}: {
  initialMode?: CardMode;
  onSuccess: () => void;
}) {
  const { accounts } = useAccounts();
  const { cards, createCard, payCardBill } = useCreditCards();

  const [mode, setMode] = useState<CardMode>(initialMode);
  const [name, setName] = useState('');
  const [network, setNetwork] = useState<CardNetwork>('Visa');
  const [limitText, setLimitText] = useState('');
  const [outstandingText, setOutstandingText] = useState('');
  const [billingDayText, setBillingDayText] = useState('15');
  const [dueDayText, setDueDayText] = useState('5');

  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    () => cards[0]?.id ?? null
  );
  const [payAmountText, setPayAmountText] = useState('');
  const [accountId, setAccountId] = useState<string | null>(
    () => accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? null
  );
  const [date, setDate] = useState<Date>(() => getTodayDate());
  const [error, setError] = useState<string | null>(null);

  const accentColor = mode === 'add-card' ? PlutoTheme.colors.amber : '#22C55E';

  const cardOptions = useMemo<DropdownItem<string>[]>(
    () =>
      cards.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: `Due ${formatINR(c.outstanding)}`,
      })),
    [cards]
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
    if (mode === 'add-card') {
      if (!name.trim()) {
        setError('Enter a card name (e.g. HDFC Regalia).');
        return;
      }
      const limit = parseAmountNumber(limitText);
      if (limit <= 0) {
        setError('Enter a valid credit limit.');
        return;
      }
      const outstanding = Number(outstandingText) || 0;
      const billingDay = Math.min(28, Math.max(1, parseInt(billingDayText, 10) || 15));
      const dueDay = Math.min(28, Math.max(1, parseInt(dueDayText, 10) || 5));

      createCard({
        name: name.trim(),
        network,
        limit,
        outstanding: Math.max(0, outstanding),
        billingDay,
        dueDay,
      });
      onSuccess();
      return;
    }

    if (!selectedCardId) {
      setError('Select a credit card to pay.');
      return;
    }
    const payAmount = parseAmountNumber(payAmountText);
    if (payAmount <= 0) {
      setError('Enter a valid payment amount.');
      return;
    }
    payCardBill({
      cardId: selectedCardId,
      amount: payAmount,
      accountId: accountId ?? undefined,
      dateKey: toDateKey(date),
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
              source={mode === 'add-card' ? CARD_ADD_PNG : CARD_PAY_PNG}
              style={styles.heroPng}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
            />
          </GlossDarkBox>

          <View style={styles.amountInputWrap}>
            <Text style={styles.amountHint}>
              {mode === 'add-card' ? 'LIMIT' : 'PAYMENT'}
            </Text>
            <TextInput
              value={
                mode === 'add-card'
                  ? limitText
                    ? `₹${limitText}`
                    : ''
                  : payAmountText
                    ? `₹${payAmountText}`
                    : ''
              }
              onChangeText={(t) => {
                const clean = sanitizeAmountText(t);
                if (mode === 'add-card') setLimitText(clean);
                else setPayAmountText(clean);
                if (error) setError(null);
              }}
              placeholder="₹0"
              placeholderTextColor="#6B6B70"
              keyboardType="decimal-pad"
              accessibilityLabel={
                mode === 'add-card' ? 'Credit limit' : 'Bill payment amount'
              }
              selectionColor={accentColor}
              style={styles.amountInput}
            />
          </View>
        </View>

        <View style={styles.errorWrap}>
          <ErrorBanner message={error} />
        </View>

        {mode === 'pay-bill' ? (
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
            options={CARD_MODES}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
            accentColor={accentColor}
            variant="pill"
            icon={<CreditCard size={16} color={accentColor} strokeWidth={1.75} />}
          />

          {mode === 'add-card' ? (
            <GlossyDropdown
              title="Network"
              options={NETWORKS}
              value={network}
              onChange={setNetwork}
              accentColor={accentColor}
              variant="pill"
              icon={<CreditCard size={16} color="#F2F2F2" strokeWidth={1.75} />}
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

        {/* Hairline Rows */}
        <View style={styles.inputRows}>
          {mode === 'add-card' ? (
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
                    placeholder="Card name (e.g. HDFC Millennia)"
                    placeholderTextColor="#6B6B70"
                    maxLength={28}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <CreditCard size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={outstandingText}
                    onChangeText={(t) => setOutstandingText(sanitizeAmountText(t))}
                    placeholder="Current outstanding (₹)"
                    placeholderTextColor="#6B6B70"
                    keyboardType="decimal-pad"
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Calendar size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <Text style={styles.rowLabel}>Billing day (1–28)</Text>
                </View>
                <TextInput
                  value={billingDayText}
                  onChangeText={setBillingDayText}
                  placeholder="15"
                  placeholderTextColor="#6B6B70"
                  keyboardType="number-pad"
                  maxLength={2}
                  accessibilityLabel="Billing day"
                  selectionColor={accentColor}
                  style={styles.rightNumberInput}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Calendar size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <Text style={styles.rowLabel}>Due day (1–28)</Text>
                </View>
                <TextInput
                  value={dueDayText}
                  onChangeText={setDueDayText}
                  placeholder="5"
                  placeholderTextColor="#6B6B70"
                  keyboardType="number-pad"
                  maxLength={2}
                  accessibilityLabel="Due day"
                  selectionColor={accentColor}
                  style={styles.rightNumberInput}
                />
              </View>
            </>
          ) : (
            <GlossyDropdown
              title="Credit Card"
              options={cardOptions}
              value={selectedCardId}
              placeholder="Select credit card"
              onChange={(id) => {
                setSelectedCardId(id);
                const found = cards.find((c) => c.id === id);
                if (found && found.outstanding > 0 && !payAmountText) {
                  setPayAmountText(String(found.outstanding));
                }
              }}
              accentColor={accentColor}
              variant="row"
              icon={<CreditCard size={18} color="#8A8A8F" strokeWidth={1.75} />}
            />
          )}
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label={mode === 'add-card' ? 'Add Credit Card' : 'Pay Card Bill'}
        onPress={handleSubmit}
        accentColor={accentColor}
        textColor="#0A0A0B"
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
  heroPng: {
    width: '100%',
    height: '100%',
  },
  amountInputWrap: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
  },
  amountHint: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: '#8A8A8F',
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
  inputRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rowLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#8A8A8F',
  },
  rightNumberInput: {
    minWidth: 56,
    textAlign: 'right',
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 16,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  textInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
});
