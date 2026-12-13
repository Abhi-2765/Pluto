import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { type Href, router } from 'expo-router';
import {
  Landmark,
  Layers,
  Pencil,
  Repeat,
  TrendingUp,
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
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { useAccounts } from '@/hooks/useAccounts';
import { useInvestments } from '@/hooks/useInvestments';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { HoldingTxType, InvestmentCategory } from '@/types/finance';
import { INVESTMENT_CATEGORY_EMOJI } from '@/utils/categories';
import { getTodayDate } from '@/utils/ledger';

const MODE_OPTIONS: readonly DropdownItem<HoldingTxType>[] = [
  { value: 'Buy', label: 'Buy' },
  { value: 'SIP', label: 'SIP' },
  { value: 'Sell', label: 'Sell' },
];

const AVENUES: readonly InvestmentCategory[] = [
  'Mutual Funds',
  'Stocks',
  'ETFs',
  'Bonds',
  'Gold',
  'Silver',
  'F&O',
  'Commodities',
];

const SIP_FREQUENCIES: readonly DropdownItem<
  'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly'
>[] = [
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Yearly', label: 'Yearly' },
];

export function InvestmentForm({
  initialMode = 'Buy',
  onSuccess,
}: {
  initialMode?: HoldingTxType;
  onSuccess: () => void;
}) {
  const { accounts } = useAccounts();
  const { investments, createHolding, addHoldingTransaction } = useInvestments();

  const [mode, setMode] = useState<HoldingTxType>(initialMode);
  const [amountText, setAmountText] = useState('');
  const [selectedHoldingId, setSelectedHoldingId] = useState<string>('__new__');
  const [assetName, setAssetName] = useState('');
  const [category, setCategory] = useState<InvestmentCategory>('Mutual Funds');
  const [sipFrequency, setSipFrequency] = useState<
    'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly'
  >('Monthly');
  const [accountId, setAccountId] = useState<string | null>(
    () => accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? null
  );
  const [note, setNote] = useState('');
  const [date, setDate] = useState<Date>(() => getTodayDate());
  const [error, setError] = useState<string | null>(null);

  const accentColor =
    mode === 'Buy'
      ? PlutoTheme.colors.gold
      : mode === 'SIP'
        ? PlutoTheme.colors.blue
        : '#EF4444';

  const ctaTextColor = mode === 'Buy' ? '#0A0A0B' : '#FFFFFF';

  const holdingOptions = useMemo<DropdownItem<string>[]>(() => {
    const existing = investments.map((inv) => ({
      value: inv.id,
      label: inv.name,
      sublabel: `${inv.category} · ${formatINR(inv.invested)}`,
    }));
    if (mode === 'Sell') return existing;
    return [{ value: '__new__', label: 'New Holding' }, ...existing];
  }, [investments, mode]);

  const effectiveHoldingId =
    mode === 'Sell'
      ? selectedHoldingId === '__new__'
        ? investments[0]?.id ?? null
        : selectedHoldingId
      : selectedHoldingId;

  const avenueOptions = useMemo<DropdownItem<InvestmentCategory>[]>(
    () => AVENUES.map((cat) => ({ value: cat, label: cat })),
    []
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

  const isCreatingNew = mode !== 'Sell' && effectiveHoldingId === '__new__';
  const catMeta = INVESTMENT_CATEGORY_EMOJI[category];

  const handleSubmit = () => {
    const amount = parseAmountNumber(amountText);
    if (amount <= 0) {
      setError('Enter an amount greater than ₹0.');
      return;
    }

    const dateLabel = formatCalendarDate(date);

    if (mode === 'Sell') {
      if (!effectiveHoldingId) {
        setError('Select a holding to sell from.');
        return;
      }
      addHoldingTransaction(effectiveHoldingId, {
        dateLabel,
        type: 'Sell',
        amount,
        accountId: accountId ?? undefined,
        note: note.trim() || undefined,
      });
      onSuccess();
      return;
    }

    if (isCreatingNew) {
      if (!assetName.trim()) {
        setError('Enter an asset or fund name.');
        return;
      }
      createHolding(
        {
          name: assetName.trim(),
          category,
          invested: amount,
          isSip: mode === 'SIP',
          sipAmount: mode === 'SIP' ? amount : undefined,
          sipFrequency: mode === 'SIP' ? sipFrequency : undefined,
          sipStatus: mode === 'SIP' ? 'Active' : undefined,
        },
        accountId ?? undefined,
        dateLabel
      );
      onSuccess();
      return;
    }

    if (effectiveHoldingId) {
      addHoldingTransaction(effectiveHoldingId, {
        dateLabel,
        type: mode,
        amount,
        accountId: accountId ?? undefined,
        note: note.trim() || undefined,
      });
      onSuccess();
    }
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
            <CategoryIcon
              categoryId={catMeta.categoryId}
              name={catMeta.icon}
              emoji={catMeta.emoji}
              size={44}
              color={catMeta.color}
            />
          </GlossDarkBox>

          <View style={styles.amountInputWrap}>
            <TextInput
              value={amountText ? `₹${amountText}` : ''}
              onChangeText={(t) => {
                setAmountText(sanitizeAmountText(t));
                if (error) setError(null);
              }}
              placeholder="₹0"
              placeholderTextColor="#6B6B70"
              keyboardType="decimal-pad"
              accessibilityLabel={`${mode} amount`}
              selectionColor={accentColor}
              style={styles.amountInput}
            />
          </View>
        </View>

        <View style={styles.errorWrap}>
          <ErrorBanner message={error} />
        </View>

        <View style={styles.dateSection}>
          <VerticalDateRoller
            value={date}
            onChange={setDate}
            accentColor={accentColor}
          />
        </View>

        {/* 50/50 Dropdown Row: Mode + Account */}
        <View style={styles.dropdownPairRow}>
          <GlossyDropdown
            title="Action"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
            accentColor={accentColor}
            variant="pill"
            icon={<TrendingUp size={16} color={accentColor} strokeWidth={1.75} />}
          />
          <GlossyDropdown
            title={mode === 'Sell' ? 'Credit To' : 'Debit From'}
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
        </View>

        {/* Hairline Detail Rows */}
        <View style={styles.inputRows}>
          <GlossyDropdown
            title="Holding"
            options={holdingOptions}
            value={effectiveHoldingId}
            placeholder="Select holding"
            onChange={(id) => {
              setSelectedHoldingId(id);
              if (error) setError(null);
            }}
            accentColor={accentColor}
            variant="row"
            icon={<Layers size={18} color="#8A8A8F" strokeWidth={1.75} />}
          />

          {isCreatingNew ? (
            <>
              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={assetName}
                    onChangeText={(t) => {
                      setAssetName(t);
                      if (error) setError(null);
                    }}
                    placeholder="Asset / Fund name"
                    placeholderTextColor="#6B6B70"
                    maxLength={32}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>

              <GlossyDropdown
                title="Avenue"
                options={avenueOptions}
                value={category}
                onChange={setCategory}
                accentColor={accentColor}
                variant="row"
                icon={<Layers size={18} color="#8A8A8F" strokeWidth={1.75} />}
              />
            </>
          ) : null}

          {mode === 'SIP' && isCreatingNew ? (
            <GlossyDropdown
              title="SIP Frequency"
              options={SIP_FREQUENCIES}
              value={sipFrequency}
              onChange={setSipFrequency}
              accentColor={accentColor}
              variant="row"
              icon={<Repeat size={18} color="#8A8A8F" strokeWidth={1.75} />}
            />
          ) : null}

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
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label={
          mode === 'SIP'
            ? 'Start SIP'
            : mode === 'Sell'
              ? 'Record Sale'
              : 'Record Investment'
        }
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
  textInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
});
