import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { type Href, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CreditCard,
  Landmark,
  Pencil,
  Plus,
  Target,
  Zap,
} from 'lucide-react-native';

import {
  ErrorBanner,
  parseAmountNumber,
  sanitizeAmountText,
} from '@/components/add/AddFormPrimitives';
import {
  AttachmentField,
  CompactGlossyFooter,
  type DropdownItem,
  GlossDarkBox,
  GlossyDropdown,
  VerticalDateRoller,
} from '@/components/add/GlossyAddPrimitives';
import { CategoryModal } from '@/components/transactions/CategoryModal';
import {
  CategoryIcon,
  getCategoryAccentColor,
} from '@/components/ui/CategoryIcon';
import { useAccounts } from '@/hooks/useAccounts';
import { useCreditCards } from '@/hooks/useCreditCards';
import { usePlan } from '@/hooks/usePlan';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction, CategoryItem } from '@/types/finance';
import {
  getTodayDate,
  mapTxTypeToCategoryType,
  parseDateKey,
  toDateKey,
} from '@/utils/ledger';

export type TxKind = 'Expense' | 'Income' | 'Transfer';
type PaymentMethod = 'UPI' | 'Debit card' | 'Credit card' | 'Cash';

const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'UPI',
  'Debit card',
  'Credit card',
  'Cash',
];

export function TransactionForm({
  initialMode = 'Expense',
  editingTx,
  onSuccess,
}: {
  initialMode?: TxKind;
  editingTx?: ActivityTransaction;
  onSuccess: () => void;
}) {
  const kind = initialMode;
  const {
    accounts,
    categories,
    setCategories,
    recordExpenseTransaction,
    recordIncomeTransaction,
    recordTransferTransaction,
    upsertSyncedTransaction,
  } = useAccounts();
  const { cards, addCardSpend } = useCreditCards();
  const { budgets, recordBudgetSpend } = usePlan();

  const [amountText, setAmountText] = useState(() =>
    editingTx ? String(Math.abs(editingTx.amount)) : ''
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(
    () => {
      if (!editingTx) return null;
      return (
        categories.find(
          (c) =>
            (editingTx.categoryId && c.id === editingTx.categoryId) ||
            (editingTx.categoryName &&
              c.name.toLowerCase() === editingTx.categoryName.toLowerCase())
        ) ?? null
      );
    }
  );
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [accountId, setAccountId] = useState<string | null>(
    () =>
      editingTx?.accountId ??
      accounts.find((a) => a.isPrimary)?.id ??
      accounts[0]?.id ??
      null
  );
  const [toAccountId, setToAccountId] = useState<string | null>(() => {
    if (editingTx && kind === 'Transfer' && editingTx.title.includes(' → ')) {
      const rhs = editingTx.title.split(' → ')[1]?.trim().toLowerCase();
      const matched = accounts.find((a) => a.name.toLowerCase() === rhs);
      if (matched) return matched.id;
    }
    return accounts[1]?.id ?? accounts[0]?.id ?? null;
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
    if (editingTx) {
      const candidate =
        editingTx.badge ?? editingTx.meta.split(' · ')[0]?.trim();
      const matched = PAYMENT_METHODS.find((m) => m === candidate);
      if (matched) return matched;
    }
    return 'UPI';
  });
  const [cardId, setCardId] = useState<string | null>(
    () => cards[0]?.id ?? null
  );

  const [date, setDate] = useState<Date>(() =>
    editingTx ? parseDateKey(editingTx.dateKey) : getTodayDate()
  );
  const [selectedBudgetName, setSelectedBudgetName] = useState<string>('__none__');
  const [note, setNote] = useState(() => editingTx?.note ?? '');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accentColor =
    kind === 'Expense'
      ? '#EF4444'
      : kind === 'Income'
        ? '#22C55E'
        : PlutoTheme.colors.blue;

  const ctaTextColor = kind === 'Income' ? '#0A0A0B' : '#FFFFFF';

  const activeCategory = useMemo(() => {
    if (
      selectedCategory &&
      selectedCategory.type === mapTxTypeToCategoryType(kind)
    ) {
      return selectedCategory;
    }
    return null;
  }, [selectedCategory, kind]);

  const methodOptions = useMemo<DropdownItem<PaymentMethod>[]>(
    () =>
      PAYMENT_METHODS.filter(
        (m) => kind === 'Expense' || m !== 'Credit card'
      ).map((m) => ({ value: m, label: m })),
    [kind]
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

  const cardOptions = useMemo<DropdownItem<string>[]>(
    () =>
      cards.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: `•••• ${c.last4} · Due ${formatINR(c.outstanding)}`,
      })),
    [cards]
  );

  const budgetOptions = useMemo<DropdownItem<string>[]>(
    () => [
      { value: '__none__', label: 'No budget' },
      ...budgets.map((b) => ({
        value: b.name,
        label: b.name,
        sublabel: `${formatINR(b.spent)} / ${formatINR(b.limit)}`,
      })),
    ],
    [budgets]
  );

  const handleSave = () => {
    if (kind !== 'Transfer' && !activeCategory) {
      void Haptics.selectionAsync();
      setCategoryModalOpen(true);
      return;
    }

    const amount = parseAmountNumber(amountText);
    if (amount <= 0) {
      setError('Enter an amount greater than ₹0.');
      return;
    }

    const dateKey = toDateKey(date);
    const cleanNote = note.trim() || undefined;

    if (editingTx) {
      const adjustments: { accountId: string; delta: number }[] = [];
      if (editingTx.kind === 'transfer') {
        if (editingTx.accountId) {
          adjustments.push({
            accountId: editingTx.accountId,
            delta: Math.abs(editingTx.amount),
          });
        }
        if (editingTx.title.includes(' → ')) {
          const oldRhs = editingTx.title.split(' → ')[1]?.trim().toLowerCase();
          const oldTo = accounts.find((a) => a.name.toLowerCase() === oldRhs);
          if (oldTo) {
            adjustments.push({
              accountId: oldTo.id,
              delta: -Math.abs(editingTx.amount),
            });
          }
        }
      } else if (editingTx.accountId) {
        adjustments.push({
          accountId: editingTx.accountId,
          delta: -editingTx.amount,
        });
      }

      if (kind === 'Transfer') {
        if (!accountId || !toAccountId) {
          setError('Add at least two bank accounts to transfer.');
          return;
        }
        if (accountId === toAccountId) {
          setError('Source and destination accounts must be different.');
          return;
        }
        const fromAcc = accounts.find((a) => a.id === accountId);
        const toAcc = accounts.find((a) => a.id === toAccountId);
        adjustments.push({ accountId, delta: -amount });
        adjustments.push({ accountId: toAccountId, delta: amount });
        upsertSyncedTransaction(
          {
            ...editingTx,
            title: `${fromAcc?.name ?? 'Account'} → ${toAcc?.name ?? 'Account'}`,
            meta: `${activeCategory?.name ?? 'Self Transfer'} · ${fromAcc?.name ?? ''}`.trim(),
            amount,
            tone: 'transfer',
            kind: 'transfer',
            showSign: false,
            emoji: activeCategory?.emoji ?? editingTx.emoji,
            categoryId: activeCategory?.id ?? editingTx.categoryId,
            categoryName: activeCategory?.name ?? editingTx.categoryName,
            categoryColor: activeCategory?.color ?? editingTx.categoryColor,
            note: cleanNote,
            dateKey,
            accountId,
          },
          adjustments
        );
        onSuccess();
        return;
      }

      if (kind === 'Income') {
        if (!accountId) {
          setError('Select a bank account.');
          return;
        }
        const matchedAcc = accounts.find((a) => a.id === accountId);
        if (matchedAcc) {
          adjustments.push({ accountId: matchedAcc.id, delta: amount });
        }
        const nextTitle =
          cleanNote?.split('\n')[0] || activeCategory?.name || editingTx.title;
        upsertSyncedTransaction(
          {
            ...editingTx,
            title: nextTitle,
            meta: matchedAcc ? matchedAcc.name : 'Bank account',
            amount,
            tone: 'income',
            kind: 'income',
            showSign: true,
            badge: undefined,
            emoji: activeCategory?.emoji ?? editingTx.emoji,
            categoryId: activeCategory?.id ?? editingTx.categoryId,
            categoryName: activeCategory?.name ?? editingTx.categoryName,
            categoryColor: activeCategory?.color ?? editingTx.categoryColor,
            note: cleanNote,
            dateKey,
            accountId,
          },
          adjustments
        );
        onSuccess();
        return;
      }

      const useCardEdit = kind === 'Expense' && paymentMethod === 'Credit card';
      if (useCardEdit && !cardId) {
        setError('Select a credit card or switch payment method.');
        return;
      }
      if (!useCardEdit && paymentMethod !== 'Cash' && !accountId) {
        setError('Select a bank account.');
        return;
      }

      const nextAccountId =
        useCardEdit || paymentMethod === 'Cash'
          ? undefined
          : (accountId ?? undefined);
      const matchedAcc = nextAccountId
        ? accounts.find((a) => a.id === nextAccountId)
        : undefined;
      const signedAmount = -amount;
      if (matchedAcc) {
        adjustments.push({ accountId: matchedAcc.id, delta: signedAmount });
      }
      const nextTitle =
        cleanNote?.split('\n')[0] || activeCategory?.name || editingTx.title;
      upsertSyncedTransaction(
        {
          ...editingTx,
          title: nextTitle,
          meta: matchedAcc ? `${paymentMethod} · ${matchedAcc.name}` : paymentMethod,
          amount: signedAmount,
          tone: 'expense',
          kind: 'expense',
          showSign: false,
          badge: paymentMethod,
          emoji: activeCategory?.emoji ?? editingTx.emoji,
          categoryId: activeCategory?.id ?? editingTx.categoryId,
          categoryName: activeCategory?.name ?? editingTx.categoryName,
          categoryColor: activeCategory?.color ?? editingTx.categoryColor,
          note: cleanNote,
          dateKey,
          accountId: nextAccountId,
        },
        adjustments
      );
      onSuccess();
      return;
    }

    if (kind === 'Transfer') {
      if (!accountId || !toAccountId) {
        setError('Add at least two bank accounts to transfer.');
        return;
      }
      if (accountId === toAccountId) {
        setError('Source and destination accounts must be different.');
        return;
      }
      recordTransferTransaction({
        fromAccountId: accountId,
        toAccountId,
        amount,
        dateKey,
        emoji: activeCategory?.emoji ?? '🔁',
        categoryId: activeCategory?.id,
        categoryName: activeCategory?.name ?? 'Transfer',
        categoryColor: activeCategory?.color ?? PlutoTheme.colors.blue,
        note: cleanNote,
      });
      onSuccess();
      return;
    }

    if (kind === 'Income') {
      if (!accountId) {
        setError('Select a bank account.');
        return;
      }
      const txTitle = cleanNote?.split('\n')[0] || activeCategory?.name || kind;
      recordIncomeTransaction({
        title: txTitle,
        amount,
        accountId,
        tone: 'income',
        kind: 'income',
        emoji: activeCategory?.emoji,
        categoryId: activeCategory?.id,
        categoryName: activeCategory?.name,
        categoryColor: activeCategory?.color,
        note: cleanNote,
        dateKey,
        skipBalanceUpdate: false,
      });
      onSuccess();
      return;
    }

    const useCard = kind === 'Expense' && paymentMethod === 'Credit card';
    if (useCard && !cardId) {
      setError('Select a credit card or switch payment method.');
      return;
    }
    if (!useCard && paymentMethod !== 'Cash' && !accountId) {
      setError('Select a bank account.');
      return;
    }

    const txTitle = cleanNote?.split('\n')[0] || activeCategory?.name || kind;

    recordExpenseTransaction({
      title: txTitle,
      amount,
      accountId:
        useCard || paymentMethod === 'Cash'
          ? undefined
          : (accountId ?? undefined),
      tone: 'expense',
      kind: 'expense',
      badge: paymentMethod,
      emoji: activeCategory?.emoji,
      categoryId: activeCategory?.id,
      categoryName: activeCategory?.name,
      categoryColor: activeCategory?.color,
      note: cleanNote,
      dateKey,
      skipBalanceUpdate: useCard || paymentMethod === 'Cash',
    });
    if (useCard && cardId) {
      addCardSpend(cardId, amount);
    }
    const budgetTarget =
      selectedBudgetName !== '__none__'
        ? selectedBudgetName
        : activeCategory?.name;
    if (budgetTarget) {
      recordBudgetSpend(budgetTarget, amount);
    }

    onSuccess();
  };

  const ctaLabel =
    kind !== 'Transfer' && !activeCategory
      ? 'Select category'
      : editingTx
        ? 'Update transaction'
        : `Save ${kind.toLowerCase()}`;

  const catColor = activeCategory
    ? (activeCategory.color ?? getCategoryAccentColor(activeCategory.type))
    : accentColor;

  const isCreditCardMethod = kind === 'Expense' && paymentMethod === 'Credit card';

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Amount Row: Category Square + Large ₹ Input with glued ₹ */}
        <View style={styles.amountRow}>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setCategoryModalOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={
              activeCategory
                ? `Category: ${activeCategory.name}. Tap to change.`
                : 'Pick category'
            }
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <GlossDarkBox borderRadius={20} style={styles.catSquareBtn}>
              {activeCategory ? (
                <CategoryIcon
                  categoryId={activeCategory.id}
                  name={activeCategory.icon}
                  emoji={activeCategory.emoji}
                  size={34}
                  color={catColor}
                />
              ) : (
                <Plus size={28} color={accentColor} strokeWidth={1.8} />
              )}
            </GlossDarkBox>
          </Pressable>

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
              accessibilityLabel={`${kind} amount`}
              selectionColor={accentColor}
              style={styles.amountInput}
            />
          </View>
        </View>

        <View style={styles.errorWrap}>
          <ErrorBanner message={error} />
        </View>

        {/* Date Row: Pull-down < Today > capsule + Calendar Icon */}
        <View style={styles.dateSection}>
          <VerticalDateRoller
            value={date}
            onChange={setDate}
            accentColor={accentColor}
          />
        </View>

        {/* Equal-width 50/50 Dropdown Row */}
        <View style={styles.dropdownPairRow}>
          {kind === 'Transfer' ? (
            <>
              <GlossyDropdown
                title="From Account"
                options={accountOptions}
                value={accountId}
                placeholder="From"
                onChange={(id) => {
                  setAccountId(id);
                  if (error) setError(null);
                }}
                accentColor={accentColor}
                variant="pill"
                addNewLabel="Add bank account"
                onAddNew={() => router.push('/add?type=account' as Href)}
                icon={<Landmark size={16} color="#F2F2F2" strokeWidth={1.75} />}
              />
              <GlossyDropdown
                title="To Account"
                options={accountOptions}
                value={toAccountId}
                placeholder="To"
                onChange={(id) => {
                  setToAccountId(id);
                  if (error) setError(null);
                }}
                accentColor={accentColor}
                variant="pill"
                addNewLabel="Add bank account"
                onAddNew={() => router.push('/add?type=account' as Href)}
                icon={<Landmark size={16} color={accentColor} strokeWidth={1.75} />}
              />
            </>
          ) : kind === 'Income' ? (
            <GlossyDropdown
              title="Credited To"
              options={accountOptions}
              value={accountId}
              placeholder="Credited To"
              onChange={(id) => {
                setAccountId(id);
                if (error) setError(null);
              }}
              accentColor={accentColor}
              variant="pill"
              addNewLabel="Add bank account"
              onAddNew={() => router.push('/add?type=account' as Href)}
              icon={<Landmark size={16} color={accentColor} strokeWidth={1.75} />}
            />
          ) : (
            <>
              <GlossyDropdown
                title="Payment Method"
                options={methodOptions}
                value={paymentMethod}
                onChange={(m) => {
                  setPaymentMethod(m);
                  if (error) setError(null);
                }}
                accentColor={accentColor}
                variant="pill"
                icon={<Zap size={16} color="#F2F2F2" strokeWidth={1.75} />}
              />
              <GlossyDropdown
                title={isCreditCardMethod ? 'Credit Card' : 'Bank Account'}
                options={isCreditCardMethod ? cardOptions : accountOptions}
                value={isCreditCardMethod ? cardId : accountId}
                placeholder={isCreditCardMethod ? 'Select Card' : 'Select Account'}
                onChange={(id) => {
                  if (isCreditCardMethod) setCardId(id);
                  else setAccountId(id);
                  if (error) setError(null);
                }}
                accentColor={accentColor}
                variant="pill"
                addNewLabel={
                  isCreditCardMethod ? 'Add credit card' : 'Add bank account'
                }
                onAddNew={() =>
                  router.push(
                    (isCreditCardMethod
                      ? '/add?type=credit-card'
                      : '/add?type=account') as Href
                  )
                }
                icon={
                  isCreditCardMethod ? (
                    <CreditCard size={16} color={accentColor} strokeWidth={1.75} />
                  ) : (
                    <Landmark size={16} color="#F2F2F2" strokeWidth={1.75} />
                  )
                }
              />
            </>
          )}
        </View>

        {/* Hairline Detail Rows */}
        <View style={styles.inputRows}>
          {kind === 'Expense' ? (
            <GlossyDropdown
              title="Budget"
              options={budgetOptions}
              value={selectedBudgetName}
              placeholder="Budget (optional)"
              onChange={setSelectedBudgetName}
              accentColor={accentColor}
              variant="row"
              addNewLabel="Create budget"
              onAddNew={() => router.push('/add?type=plan' as Href)}
              icon={<Target size={18} color="#8A8A8F" strokeWidth={1.75} />}
            />
          ) : null}

          <View style={[styles.inputRow, kind !== 'Expense' && styles.firstRow]}>
            <View style={styles.inputRowLeft}>
              <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Note"
                placeholderTextColor="#6B6B70"
                accessibilityLabel="Note"
                selectionColor={accentColor}
                style={styles.noteInput}
              />
            </View>
          </View>

          <AttachmentField
            uri={receiptUri}
            onChange={setReceiptUri}
            accentColor={accentColor}
          />
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label={ctaLabel}
        onPress={handleSave}
        accentColor={accentColor}
        textColor={ctaTextColor}
      />

      <CategoryModal
        visible={categoryModalOpen}
        txType={kind}
        categories={categories}
        selectedId={activeCategory?.id}
        onChangeCategories={setCategories}
        onSelect={(cat) => {
          setSelectedCategory(cat);
          setCategoryModalOpen(false);
          setError(null);
        }}
        onClose={() => setCategoryModalOpen(false)}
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
  catSquareBtn: {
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
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  inputRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  noteInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  pressed: {
    opacity: 0.76,
  },
});
