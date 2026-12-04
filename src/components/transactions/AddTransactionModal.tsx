import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { FileText, Grid2x2, Paperclip, Plus } from 'lucide-react-native';

import { CategoryModal } from '@/components/transactions/CategoryModal';
import {
  getCategoryAccentColor,
  withHexAlpha,
} from '@/components/ui/CategoryIcon';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { Divider } from '@/components/ui/Divider';
import {
  HeroAmountInput,
  parseRuledAmount,
  RuledDateRow,
  RuledDropdownRow,
  RuledInputRow,
  RuledSheet,
  RuledToggleRow,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import {
  type PickerOption,
  SearchablePickerField,
} from '@/components/ui/SearchablePickerField';
import { useAccounts } from '@/hooks/useAccounts';
import { useCreditCards } from '@/hooks/useCreditCards';
import { useInvestments } from '@/hooks/useInvestments';
import { useLending } from '@/hooks/useLending';
import { usePlan } from '@/hooks/usePlan';
import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryItem,
  InvestmentCategory,
  TxModalType,
} from '@/types/finance';
import {
  getTodayDate,
  mapTxTypeToCategoryType,
  TODAY_DATE_KEY,
  toDateKey,
} from '@/utils/ledger';

const PAYMENT_METHODS = ['UPI', 'Debit card', 'Credit card', 'Cash'] as const;
const REPEATS = ['Once', 'Weekly', 'Monthly', 'Quarterly', 'Yearly'] as const;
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

function mapCategoryToAvenue(catName?: string): InvestmentCategory {
  if (!catName) return 'Mutual Funds';
  const lower = catName.toLowerCase();
  if (lower.includes('stock')) return 'Stocks';
  if (lower.includes('etf')) return 'ETFs';
  if (lower.includes('bond')) return 'Bonds';
  if (lower.includes('gold')) return 'Gold';
  if (lower.includes('silver')) return 'Silver';
  if (lower.includes('f&o') || lower.includes('deriv')) return 'F&O';
  if (lower.includes('commod')) return 'Commodities';
  return 'Mutual Funds';
}

interface AddTransactionModalProps {
  visible: boolean;
  initialType?: TxModalType;
  onClose: () => void;
}

export function AddTransactionModal({
  visible,
  initialType = 'Expense',
  onClose,
}: AddTransactionModalProps) {
  const {
    accounts,
    categories,
    setCategories,
    recordExpenseTransaction,
    recordIncomeTransaction,
    recordTransferTransaction,
  } = useAccounts();
  const { investments, createHolding, addHoldingTransaction } = useInvestments();
  const { friends, addFriend, submitSplit } = useLending();
  const { budgets, recordBudgetSpend } = usePlan();
  const { addCardSpend } = useCreditCards();

  const [txType, setTxType] = useState<TxModalType>(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryItem | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [txDate, setTxDate] = useState<Date | null>(getTodayDate);
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [account, setAccount] = useState<string>(
    accounts[0]?.name ?? 'No account'
  );
  const [toAccount, setToAccount] = useState<string>(
    accounts[1]?.name ?? accounts[0]?.name ?? 'No account'
  );
  const [budget, setBudget] = useState<string>('None');

  const [source, setSource] = useState('');
  const [repeats, setRepeats] = useState<string>('Once');
  const [person, setPerson] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(null);

  const [avenue, setAvenue] = useState<InvestmentCategory>('Mutual Funds');
  const [holdingName, setHoldingName] = useState('');
  const [isSip, setIsSip] = useState(false);
  const [sipFrequency, setSipFrequency] = useState<
    'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly'
  >('Monthly');

  const [note, setNote] = useState('');
  const [receipts, setReceipts] = useState<string[]>([]);

  const accountNames = useMemo(
    () => (accounts.length > 0 ? accounts.map((a) => a.name) : ['No account']),
    [accounts]
  );

  const activeCategoryType = mapTxTypeToCategoryType(txType);
  const stripCategories = useMemo(
    () => categories.filter((c) => c.type === activeCategoryType),
    [categories, activeCategoryType]
  );

  useEffect(() => {
    if (visible) {
      setTxType(initialType);
      setCategory(null);
      setTxDate(getTodayDate());
      if (accounts.length > 0 && !accounts.some((a) => a.name === account)) {
        setAccount(accounts[0].name);
      }
      if (
        accounts.length > 0 &&
        !accounts.some((a) => a.name === toAccount)
      ) {
        setToAccount(accounts[1]?.name ?? accounts[0].name);
      }
    }
  }, [visible, initialType, accounts, account, toAccount]);

  const numericAmount = parseRuledAmount(amount);
  const accentColor = category?.color ?? getCategoryAccentColor(txType);

  const canSave = useMemo(() => {
    if (!numericAmount || numericAmount <= 0) return false;
    if (txType !== 'Transfer' && category === null) return false;
    if (txType === 'Income' && !source.trim()) return false;
    if ((txType === 'Lent' || txType === 'Borrowed') && !person.trim()) {
      return false;
    }
    if (txType === 'Transfer' && account === toAccount) return false;
    return true;
  }, [numericAmount, txType, category, source, person, account, toAccount]);

  const handleSelectCategory = (cat: CategoryItem) => {
    void Haptics.selectionAsync();
    setCategory(cat);
    if (txType === 'Investment') {
      setAvenue(mapCategoryToAvenue(cat.name));
    }
  };

  const handleSave = async () => {
    if (!canSave) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const dateObj = txDate ?? getTodayDate();
    const dateKey = txDate ? toDateKey(txDate) : TODAY_DATE_KEY;
    const dateLabel = formatCalendarDate(dateObj);
    const matchedAccount = accounts.find((a) => a.name === account);
    const trimmedNote = note.trim() || undefined;
    const metaParts: string[] = [];
    if (trimmedNote) metaParts.push(trimmedNote);
    if (repeats !== 'Once') metaParts.push(`Repeats: ${repeats}`);
    if (dueDate) metaParts.push(`Due: ${formatCalendarDate(dueDate)}`);
    if (receipts.length > 0) {
      metaParts.push(
        `${receipts.length} receipt${receipts.length > 1 ? 's' : ''}`
      );
    }
    const finalNote = metaParts.length > 0 ? metaParts.join(' · ') : undefined;

    if (txType === 'Expense' && category) {
      recordExpenseTransaction({
        title: trimmedNote || category.name,
        amount: numericAmount,
        accountId: matchedAccount?.id,
        emoji: category.emoji,
        categoryId: category.id,
        categoryName: category.name,
        categoryColor: category.color,
        metaPrefix: paymentMethod,
        kind: 'expense',
        note: finalNote,
        dateKey,
      });
      if (budget !== 'None') {
        recordBudgetSpend(budget, numericAmount);
      }
      if (paymentMethod === 'Credit card') {
        addCardSpend(undefined, numericAmount);
      }
    } else if (txType === 'Income' && category) {
      recordIncomeTransaction({
        title: source.trim() || category.name,
        amount: numericAmount,
        accountId: matchedAccount?.id,
        emoji: category.emoji,
        categoryId: category.id,
        categoryName: category.name,
        categoryColor: category.color,
        metaPrefix: category.name,
        kind: 'income',
        note: finalNote,
        dateKey,
      });
    } else if (txType === 'Transfer') {
      const toAcc = accounts.find((a) => a.name === toAccount);
      if (matchedAccount && toAcc) {
        recordTransferTransaction({
          fromAccountId: matchedAccount.id,
          toAccountId: toAcc.id,
          amount: numericAmount,
          dateKey,
          emoji: category?.emoji ?? '🔄',
          categoryId: category?.id ?? 'trf-self',
          categoryName: category?.name ?? 'Self Transfer',
          categoryColor: category?.color ?? '#2F6BFF',
          note: finalNote,
        });
      }
    } else if (txType === 'Lent' || txType === 'Borrowed') {
      const personName = person.trim();
      const existingFriend = friends.find(
        (f) => f.name.toLowerCase() === personName.toLowerCase()
      );
      const targetFriend = existingFriend ?? (await addFriend(personName));
      submitSplit({
        targetKind: 'Friend',
        targetId: targetFriend.id,
        title: trimmedNote || category?.name || txType,
        amount: numericAmount,
        direction: txType === 'Lent' ? 'owed_to_you' : 'you_owe',
        dateLabel,
        accountId: matchedAccount?.id,
        note: finalNote,
      });
    } else if (txType === 'Investment') {
      const targetName =
        holdingName.trim() || category?.name || `${avenue} Buy`;
      const existingHolding = investments.find(
        (inv) =>
          inv.name.toLowerCase() === targetName.toLowerCase() &&
          inv.category === avenue
      );
      if (existingHolding) {
        addHoldingTransaction(existingHolding.id, {
          dateLabel,
          type: isSip ? 'SIP' : 'Buy',
          amount: numericAmount,
          accountId: matchedAccount?.id,
          note: finalNote,
        });
      } else {
        createHolding(
          {
            name: targetName,
            category: avenue,
            invested: numericAmount,
            isSip,
            sipAmount: isSip ? numericAmount : undefined,
            sipStatus: isSip ? 'Active' : undefined,
            sipFrequency: isSip ? sipFrequency : undefined,
            nextSipLabel: isSip ? 'Next cycle' : undefined,
          },
          matchedAccount?.id
        );
      }
    }

    setAmount('');
    setCategory(null);
    setNote('');
    setReceipts([]);
    setSource('');
    setPerson('');
    setHoldingName('');
    onClose();
  };

  const handleAttachReceipt = () => {
    void Haptics.selectionAsync();
    setReceipts((prev) => [...prev, `Receipt_${prev.length + 1}.jpg`]);
  };

  const handleChangeCategories = (next: CategoryItem[]) => {
    setCategories(next);
    if (category) {
      const updated = next.find((c) => c.id === category.id);
      setCategory(updated ?? null);
    }
  };

  const budgetOptions: PickerOption[] = [
    { id: 'b-none', label: 'None', group: 'OPTIONAL' },
    ...budgets.map((b) => ({
      id: b.id,
      label: b.name,
      group: b.recurrence.toUpperCase(),
    })),
  ];

  return (
    <RuledSheet
      visible={visible}
      title={`Add ${txType.toLowerCase()}`}
      onClose={onClose}
      expandable
      initialRatio={0.8}
      overlayModal={
        <CategoryModal
          visible={categoryModalOpen}
          txType={txType}
          categories={categories}
          selectedId={category?.id}
          onSelect={(cat) => {
            handleSelectCategory(cat);
            setCategoryModalOpen(false);
          }}
          onChangeCategories={handleChangeCategories}
          onClose={() => setCategoryModalOpen(false)}
        />
      }
    >
      <HeroAmountInput
        value={amount}
        onChangeText={setAmount}
        accentColor={accentColor}
        leftSlot={
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setCategoryModalOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Choose category"
            style={[
              styles.catSquare,
              category && {
                borderColor: category.color,
                backgroundColor: withHexAlpha(category.color, 0.16),
              },
            ]}
          >
            {category ? (
              <Text style={styles.heroEmoji}>{category.emoji}</Text>
            ) : (
              <Plus size={28} color={accentColor} strokeWidth={1.75} />
            )}
          </Pressable>
        }
      />

      {/* Cashew-style Clean Emoji Category Rail */}
      {txType !== 'Transfer' ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRail}
          >
            {stripCategories.map((cat) => {
              const isSelected = category?.id === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => handleSelectCategory(cat)}
                  style={({ pressed }) => [
                    styles.catRailItem,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.catCircle,
                      {
                        backgroundColor: withHexAlpha(
                          cat.color,
                          isSelected ? 0.24 : 0.12
                        ),
                        borderColor: isSelected
                          ? cat.color
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text style={styles.catCircleEmoji}>{cat.emoji}</Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.catRailName,
                      isSelected && {
                        color: PlutoTheme.colors.textPrimary,
                        fontFamily: PlutoTheme.typography.fontFamily.semiBold,
                      },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setCategoryModalOpen(true);
              }}
              style={({ pressed }) => [
                styles.catRailItem,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.catCircleMore}>
                <Grid2x2 size={20} color={accentColor} strokeWidth={1.75} />
              </View>
              <Text style={[styles.catRailName, { color: accentColor }]}>
                All
              </Text>
            </Pressable>
          </ScrollView>
          <Divider />
        </>
      ) : null}

      {txType === 'Expense' ? (
        <>
          <RuledDateRow label="Date" value={txDate} onChange={setTxDate} />
          <RuledDropdownRow
            label="Payment"
            menuTitle="PAYMENT METHOD"
            options={PAYMENT_METHODS}
            value={paymentMethod}
            onChange={setPaymentMethod}
          />
          <RuledDropdownRow
            label="Account"
            menuTitle="BANK ACCOUNT"
            options={accountNames}
            value={account}
            onChange={setAccount}
          />
          <View style={styles.budgetRow}>
            <SearchablePickerField
              label="BUDGET (OPTIONAL)"
              value={budget}
              options={budgetOptions}
              onChange={setBudget}
              placeholder="Search budgets..."
            />
          </View>
          <Divider />
        </>
      ) : null}

      {txType === 'Income' ? (
        <>
          <RuledInputRow
            label="Source"
            value={source}
            onChangeText={setSource}
            placeholder="e.g. TechCorp Salary"
          />
          <RuledDateRow label="Date" value={txDate} onChange={setTxDate} />
          <RuledDropdownRow
            label="Account"
            menuTitle="BANK ACCOUNT"
            options={accountNames}
            value={account}
            onChange={setAccount}
          />
          <RuledDropdownRow
            label="Repeats"
            menuTitle="RECURRENCE"
            options={REPEATS}
            value={repeats}
            onChange={setRepeats}
          />
        </>
      ) : null}

      {txType === 'Lent' || txType === 'Borrowed' ? (
        <>
          <RuledInputRow
            label="Person"
            value={person}
            onChangeText={setPerson}
            placeholder="Name"
          />
          <RuledDateRow label="Date" value={txDate} onChange={setTxDate} />
          <RuledDropdownRow
            label="Account"
            menuTitle="BANK ACCOUNT"
            options={accountNames}
            value={account}
            onChange={setAccount}
          />
          <RuledDateRow
            label="Due date"
            value={dueDate}
            onChange={setDueDate}
            placeholder="Optional"
            allowClear
          />
        </>
      ) : null}

      {txType === 'Investment' ? (
        <>
          <RuledInputRow
            label="Holding"
            value={holdingName}
            onChangeText={setHoldingName}
            placeholder="e.g. Nifty 50 Index"
          />
          <RuledDropdownRow
            label="Avenue"
            menuTitle="INVESTMENT AVENUE"
            options={AVENUES}
            value={avenue}
            onChange={(val) => setAvenue(val as InvestmentCategory)}
          />
          <RuledDateRow label="Date" value={txDate} onChange={setTxDate} />
          <RuledDropdownRow
            label="Account"
            menuTitle="BANK ACCOUNT"
            options={accountNames}
            value={account}
            onChange={setAccount}
          />
          <RuledToggleRow
            label="SIP"
            value={isSip}
            onValueChange={setIsSip}
            hint="Recurring SIP"
          />
          {isSip ? (
            <RuledDropdownRow
              label="Frequency"
              menuTitle="SIP FREQUENCY"
              options={REPEATS.slice(1)}
              value={sipFrequency}
              onChange={(v) =>
                setSipFrequency(
                  v as 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly'
                )
              }
            />
          ) : null}
        </>
      ) : null}

      {txType === 'Transfer' ? (
        <>
          <RuledDropdownRow
            label="From"
            menuTitle="FROM ACCOUNT"
            options={accountNames}
            value={account}
            onChange={setAccount}
          />
          <RuledDropdownRow
            label="To"
            menuTitle="TO ACCOUNT"
            options={accountNames}
            value={toAccount}
            onChange={setToAccount}
          />
          <RuledDateRow label="Date" value={txDate} onChange={setTxDate} />
        </>
      ) : null}

      <RuledInputRow
        label="Note"
        value={note}
        onChangeText={setNote}
        placeholder="Optional note"
      />

      {/* Attachments */}
      <View style={styles.ruleRow}>
        <Text style={styles.ruleLabel}>Attachments</Text>
        <View style={styles.attachWrap}>
          <Pressable onPress={handleAttachReceipt} style={styles.attachBtn}>
            <Paperclip size={15} color="#9A9A9A" strokeWidth={1.75} />
            <Text style={styles.attachText}>Add receipt</Text>
          </Pressable>
          {receipts.map((file, idx) => (
            <Pressable
              key={`${file}-${idx}`}
              onPress={() =>
                setReceipts((prev) => prev.filter((_, i) => i !== idx))
              }
              style={styles.thumb}
            >
              <FileText
                size={14}
                color={PlutoTheme.colors.green}
                strokeWidth={1.75}
              />
            </Pressable>
          ))}
        </View>
      </View>
      <Divider />

      <SheetSaveButton
        label="Save transaction"
        onPress={handleSave}
        disabled={!canSave}
      />
    </RuledSheet>
  );
}

const styles = StyleSheet.create({
  catSquare: {
    width: 60,
    height: 60,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: '#0E0E10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmoji: {
    fontSize: 30,
  },
  catRail: {
    paddingVertical: 14,
    gap: 14,
  },
  catRailItem: {
    width: 62,
    alignItems: 'center',
    gap: 6,
  },
  catCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catCircleEmoji: {
    fontSize: 22,
  },
  catCircleMore: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catRailName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 11,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
  budgetRow: {
    paddingVertical: 10,
  },
  ruleRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  ruleLabel: {
    width: 104,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: '#9A9A9A',
  },
  attachWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  attachText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  thumb: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    backgroundColor: '#080808',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
