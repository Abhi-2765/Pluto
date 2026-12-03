import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { FileText, Paperclip, Plus, X } from 'lucide-react-native';

import { CategoryModal } from '@/components/transactions/CategoryModal';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { Divider } from '@/components/ui/Divider';
import { FilterDropdown } from '@/components/ui/FilterDropdown';
import {
  type PickerOption,
  SearchablePickerField,
} from '@/components/ui/SearchablePickerField';
import { DEFAULT_CATEGORIES } from '@/data/mockCategories';
import { MOCK_ACCOUNTS } from '@/data/mockHome';
import { MOCK_BUDGETS } from '@/data/mockPlan';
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
  const [txType, setTxType] = useState<TxModalType>(initialType);
  const [amount, setAmount] = useState('');
  const amountInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [category, setCategory] = useState<CategoryItem | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  // Type-specific fields
  const [txDate, setTxDate] = useState<Date | null>(
    () => new Date(2026, 11, 3)
  );
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [account, setAccount] = useState<string>(MOCK_ACCOUNTS[0].name);
  const [toAccount, setToAccount] = useState<string>(MOCK_ACCOUNTS[1].name);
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

  useEffect(() => {
    if (visible) {
      setTxType(initialType);
      setCategory(null);
    }
  }, [visible, initialType]);

  const numericAmount = Number(amount.replace(/[^0-9]/g, ''));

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

  const accountNames = MOCK_ACCOUNTS.map((a) => a.name);
  const budgetOptions: PickerOption[] = [
    { id: 'b-none', label: 'None', group: 'OPTIONAL' },
    ...MOCK_BUDGETS.map((b) => ({
      id: b.id,
      label: b.name,
      group: b.recurrence.toUpperCase(),
    })),
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable style={styles.scrim} onPress={onClose} />

        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Add {txType.toLowerCase()}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.closeBtn}
            >
              <X size={20} color="#9A9A9A" strokeWidth={1.75} />
            </Pressable>
          </View>
          <Divider />

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Step 1: Category + Amount Hero */}
            <View style={styles.heroRow}>
              {txType !== 'Transfer' ? (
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
              ) : null}

              <Pressable
                onPress={() => amountInputRef.current?.focus()}
                style={styles.amountWrap}
              >
                <Text style={styles.currencyPrefix}>₹</Text>
                <View style={styles.amountBox}>
                  {!amount ? (
                    <Text style={styles.placeholderZero} pointerEvents="none">
                      0
                    </Text>
                  ) : null}
                  <TextInput
                    ref={amountInputRef}
                    value={amount}
                    onChangeText={(text) => {
                      const digits = text.replace(/[^0-9]/g, '');
                      setAmount(
                        digits ? Number(digits).toLocaleString('en-IN') : ''
                      );
                    }}
                    keyboardType="numeric"
                    placeholder=""
                    style={[
                      styles.amountInput,
                      !amount && styles.amountInputEmpty,
                      txType === 'Expense' && styles.amountExpense,
                    ]}
                  />
                </View>
              </Pressable>
            </View>

            {/* Fields */}
            <Divider />

                {txType === 'Expense' ? (
                  <>
                    <DatePickerField
                      label="Date"
                      value={txDate}
                      onChange={setTxDate}
                      layout="inline"
                    />
                    <Divider />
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
                    <DatePickerField
                      label="Date"
                      value={txDate}
                      onChange={setTxDate}
                      layout="inline"
                    />
                    <Divider />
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
                    <DatePickerField
                      label="Date"
                      value={txDate}
                      onChange={setTxDate}
                      layout="inline"
                    />
                    <Divider />
                    <RuledDropdownRow
                      label="Account"
                      menuTitle="BANK ACCOUNT"
                      options={accountNames}
                      value={account}
                      onChange={setAccount}
                    />
                    <DatePickerField
                      label="Due date"
                      value={dueDate}
                      onChange={setDueDate}
                      placeholder="Optional"
                      allowClear
                      layout="inline"
                    />
                    <Divider />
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
                    <DatePickerField
                      label="Date"
                      value={txDate}
                      onChange={setTxDate}
                      layout="inline"
                    />
                    <Divider />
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
                    <DatePickerField
                      label="Date"
                      value={txDate}
                      onChange={setTxDate}
                      layout="inline"
                    />
                    <Divider />
                  </>
                ) : null}

                {/* Note */}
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
                    <Pressable
                      onPress={handleAttachReceipt}
                      style={styles.attachBtn}
                    >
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

                {/* Save Button */}
                <Pressable
                  onPress={handleSave}
                  disabled={!canSave}
                  style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
                >
                  <Text style={styles.saveBtnText}>Save transaction</Text>
                </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Modal 2: Choose Category */}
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
    </Modal>
  );
}

function RuledDropdownRow({
  label,
  menuTitle,
  options,
  value,
  onChange,
}: {
  label: string;
  menuTitle: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <>
      <View style={styles.dropdownRowWrap}>
        <FilterDropdown
          label={label.toUpperCase()}
          menuTitle={menuTitle}
          options={options}
          value={value}
          onChange={onChange}
        />
      </View>
      <Divider />
    </>
  );
}

function RuledInputRow({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <>
      <View style={styles.ruleRow}>
        <Text style={styles.ruleLabel}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9A9A9A"
          style={styles.ruleInput}
        />
      </View>
      <Divider />
    </>
  );
}

function RuledToggleRow({
  label,
  value,
  onValueChange,
  hint,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  hint: string;
}) {
  return (
    <>
      <View style={styles.ruleRow}>
        <Text style={styles.ruleLabel}>{label}</Text>
        <View style={styles.toggleWrap}>
          <Text style={styles.hintText}>{hint}</Text>
          <Switch
            value={value}
            onValueChange={(v) => {
              void Haptics.selectionAsync();
              onValueChange(v);
            }}
            trackColor={{ false: '#262626', true: PlutoTheme.colors.green }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>
      <Divider />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  sheet: {
    backgroundColor: '#161618',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    maxHeight: '90%',
  },
  header: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  typeWrap: {
    paddingVertical: 12,
  },
  heroRow: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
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
  amountWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  amountBox: {
    maxWidth: '86%',
    flexShrink: 1,
    justifyContent: 'center',
  },
  placeholderZero: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.6,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: '#4A4A4E',
    includeFontPadding: false,
  },
  amountInput: {
    textAlign: 'right',
    textAlignVertical: 'center',
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.6,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 0,
    paddingHorizontal: 0,
    includeFontPadding: false,
  },
  amountInputEmpty: {
    position: 'absolute',
    right: 0,
    width: 36,
  },
  amountExpense: {
    color: PlutoTheme.colors.red,
  },
  currencyPrefix: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 56,
    lineHeight: 62,
    color: '#9A9A9A',
    includeFontPadding: false,
  },
  promptHint: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: '#9A9A9A',
    paddingBottom: 12,
  },
  dropdownRowWrap: {
    paddingVertical: 10,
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
  ruleInput: {
    flex: 1,
    minHeight: 44,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  toggleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hintText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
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
  saveBtn: {
    marginTop: 18,
    height: 52,
    borderRadius: 6,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.35,
  },
  saveBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 15,
    color: PlutoTheme.colors.textOnGreen,
  },
});
