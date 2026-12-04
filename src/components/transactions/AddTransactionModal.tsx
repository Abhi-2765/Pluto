import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { FileText, Paperclip, Plus } from 'lucide-react-native';

import { CategoryModal } from '@/components/transactions/CategoryModal';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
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
import { DEFAULT_CATEGORIES } from '@/data/mockCategories';
import { MOCK_BUDGETS } from '@/data/mockPlan';
import { useAccounts } from '@/hooks/useAccounts';
import { PlutoTheme } from '@/theme/tokens';
import type { CategoryItem, TxModalType } from '@/types/finance';

const PAYMENT_METHODS = ['UPI', 'Debit card', 'Credit card', 'Cash'] as const;
const REPEATS = ['Once', 'Weekly', 'Monthly', 'Quarterly', 'Yearly'] as const;
const AVENUES = [
  'Mutual fund',
  'Stock',
  'Bond',
  'Gold',
  'Silver',
  'Other',
] as const;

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
  const { accounts } = useAccounts();
  const [txType, setTxType] = useState<TxModalType>(initialType);
  const [amount, setAmount] = useState('');
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [category, setCategory] = useState<CategoryItem | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [txDate, setTxDate] = useState<Date | null>(
    () => new Date(2026, 11, 3)
  );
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

  const [avenue, setAvenue] = useState<string>('Mutual fund');
  const [isSip, setIsSip] = useState(false);
  const [sipFrequency, setSipFrequency] = useState<string>('Monthly');

  const [note, setNote] = useState('');
  const [receipts, setReceipts] = useState<string[]>([]);

  const accountNames = useMemo(
    () =>
      accounts.length > 0 ? accounts.map((a) => a.name) : ['No account'],
    [accounts]
  );

  useEffect(() => {
    if (visible) {
      setTxType(initialType);
      setCategory(null);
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

  const handleSave = () => {
    if (!canSave) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAmount('');
    setCategory(null);
    setNote('');
    setReceipts([]);
    setSource('');
    setPerson('');
    onClose();
  };

  const handleAttachReceipt = () => {
    void Haptics.selectionAsync();
    setReceipts((prev) => [...prev, `Receipt_${prev.length + 1}.jpg`]);
  };

  const handleCreateCategory = (
    created: CategoryItem,
    parentId?: string
  ) => {
    if (!parentId) {
      setCategories((prev) => [created, ...prev]);
      return;
    }
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === parentId
          ? {
              ...cat,
              subCategories: [...(cat.subCategories ?? []), created],
            }
          : cat
      )
    );
  };

  const budgetOptions: PickerOption[] = [
    { id: 'b-none', label: 'None', group: 'OPTIONAL' },
    ...MOCK_BUDGETS.map((b) => ({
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
      overlayModal={
        <CategoryModal
          visible={categoryModalOpen}
          txType={txType}
          categories={categories}
          selectedId={category?.id}
          onSelect={(cat) => {
            setCategory(cat);
            setCategoryModalOpen(false);
          }}
          onCreateCategory={handleCreateCategory}
          onClose={() => setCategoryModalOpen(false)}
        />
      }
    >
      <HeroAmountInput
        value={amount}
        onChangeText={setAmount}
        accentColor={txType === 'Expense' ? PlutoTheme.colors.red : undefined}
        leftSlot={
          txType !== 'Transfer' ? (
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setCategoryModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Choose category"
              style={[
                styles.catSquare,
                category && styles.catSquareSelected,
              ]}
            >
              {category ? (
                <CategoryIcon
                  name={category.icon}
                  size={24}
                  color={PlutoTheme.colors.green}
                />
              ) : (
                <Plus
                  size={24}
                  color={PlutoTheme.colors.textPrimary}
                  strokeWidth={1.75}
                />
              )}
            </Pressable>
          ) : null
        }
      />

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
          <RuledDropdownRow
            label="Avenue"
            menuTitle="INVESTMENT AVENUE"
            options={AVENUES}
            value={avenue}
            onChange={setAvenue}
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
              onChange={setSipFrequency}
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
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: '#080808',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catSquareSelected: {
    borderColor: PlutoTheme.colors.green,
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
});
