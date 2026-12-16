import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  archiveBankAccountDb,
  createBankAccountDb,
  removeTransactionBySourceDb,
  renameAccountInTransactionsDb,
  reorderBankAccountsDb,
  syncCategoriesDb,
  updateBankAccountDb,
  upsertTransactionDb,
} from '@/db';
import { useUser } from '@/hooks/context/useUser';
import {
  ACCOUNT_NAME_MAX,
  ACCOUNT_TYPE_MAX,
  ACCOUNT_TYPE_PRESETS,
  buildAdjustmentTx,
  computeBalanceDeltaMap,
  emptyCurrentMonth,
  loadUserAccountsData,
  persistBalanceAdjustments,
  replaceAccountInTx,
  roundAmount,
  sanitizeAccountField,
} from '@/services/accountsService';
import { SYSTEM_TX_META } from '@/theme/visuals';
import type {
  ActivityTransaction,
  BankAccount,
  CategoryItem,
  DayActivity,
  MonthTransactions,
  TransactionKind,
  TransactionTone,
} from '@/types/finance';
import {
  removeTxFromDayActivities,
  removeTxFromMonths,
  TODAY_DATE_KEY,
  upsertTxInDayActivities,
  upsertTxInMonths,
} from '@/utils/ledger';

export { ACCOUNT_NAME_MAX, ACCOUNT_TYPE_MAX, ACCOUNT_TYPE_PRESETS };

export interface AccountInput {
  name: string;
  kind: string;
  balance: number;
  isPrimary?: boolean;
}

export interface LedgerTransactionInput {
  title: string;
  amount: number;
  accountId?: string;
  badge?: string;
  tone?: TransactionTone;
  kind?: TransactionKind;
  metaPrefix?: string;
  emoji?: string;
  categoryId?: string;
  categoryName?: string;
  categoryColor?: string;
  note?: string;
  personalShare?: number;
  dateKey?: string;
  sourceRef?: string;
  skipBalanceUpdate?: boolean;
}

export interface TransferTransactionInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  dateKey?: string;
  emoji?: string;
  categoryId?: string;
  categoryName?: string;
  categoryColor?: string;
  note?: string;
}

export interface BalanceAdjustment {
  accountId: string;
  delta: number;
}

interface AccountsContextValue {
  accounts: BankAccount[];
  totalBalance: number;
  categories: CategoryItem[];
  setCategories: (next: CategoryItem[]) => void;
  monthTransactions: MonthTransactions[];
  dayActivities: Record<string, DayActivity>;
  createAccount: (input: AccountInput) => void;
  updateAccount: (id: string, input: AccountInput) => void;
  deleteAccount: (id: string) => void;
  reorderAccounts: (orderedIds: string[]) => void;
  recordExpenseTransaction: (input: LedgerTransactionInput) => void;
  recordIncomeTransaction: (input: LedgerTransactionInput) => void;
  recordTransferTransaction: (input: TransferTransactionInput) => void;
  upsertSyncedTransaction: (
    tx: ActivityTransaction,
    adjustments?: BalanceAdjustment[],
    extras?: {
      toAccountId?: number;
      creditCardId?: number;
      budgetId?: number;
    }
  ) => void;
  removeSyncedTransaction: (
    sourceRef: string,
    adjustments?: BalanceAdjustment[]
  ) => void;
  adjustAccountBalanceOnly: (accountId: string, delta: number) => void;
}

const AccountsContext = createContext<AccountsContextValue | null>(null);

export function AccountsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [categories, setCategoriesState] = useState<CategoryItem[]>([]);
  const [monthTransactions, setMonthTransactions] = useState<
    MonthTransactions[]
  >(() => [emptyCurrentMonth()]);
  const [dayActivities, setDayActivities] = useState<
    Record<string, DayActivity>
  >({});
  const categorySyncSeqRef = useRef(0);
  const categorySyncChainRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setAccounts([]);
      setCategoriesState([]);
      setMonthTransactions([emptyCurrentMonth()]);
      setDayActivities({});
      return;
    }

    (async () => {
      const {
        accounts: dbAccounts,
        categories: dbCategories,
        monthTransactions: months,
        dayActivities: days,
      } = await loadUserAccountsData(user.id);
      if (!mounted) return;

      setAccounts(dbAccounts);
      setCategoriesState(dbCategories);
      setMonthTransactions(months);
      setDayActivities(days);
    })();

    return () => {
      mounted = false;
    };
  }, [user]);

  const setCategories = useCallback(
    (next: CategoryItem[]) => {
      const seq = ++categorySyncSeqRef.current;
      setCategoriesState(next);
      if (user) {
        categorySyncChainRef.current = categorySyncChainRef.current
          .then(() => syncCategoriesDb(user.id, next))
          .then((synced) => {
            if (seq === categorySyncSeqRef.current) {
              setCategoriesState(synced);
            }
          });
      }
    },
    [user]
  );

  const totalBalance = useMemo(
    () => accounts.reduce((sum, acc) => sum + acc.balance, 0),
    [accounts]
  );

  const mapAllTransactions = useCallback(
    (mapper: (tx: ActivityTransaction) => ActivityTransaction) => {
      setMonthTransactions((prev) =>
        prev.map((month) => ({
          ...month,
          groups: month.groups.map((group) => ({
            ...group,
            items: group.items.map(mapper),
          })),
        }))
      );

      setDayActivities((prev) => {
        const next: Record<string, DayActivity> = {};
        for (const [key, day] of Object.entries(prev)) {
          next[key] = {
            ...day,
            items: day.items.map(mapper),
            more: day.more.map(mapper),
          };
        }
        return next;
      });
    },
    []
  );

  const applyBalanceAdjustments = useCallback(
    (adjustments?: BalanceAdjustment[]) => {
      const deltaByAcc = computeBalanceDeltaMap(adjustments);
      if (deltaByAcc.size === 0) return;
      setAccounts((prev) =>
        prev.map((acc) => {
          const delta = deltaByAcc.get(acc.id);
          if (!delta) return acc;
          return {
            ...acc,
            balance: roundAmount(acc.balance + delta),
          };
        })
      );
      persistBalanceAdjustments(deltaByAcc);
    },
    []
  );

  const adjustAccountBalanceOnly = useCallback(
    (accountId: string, delta: number) => {
      applyBalanceAdjustments([{ accountId, delta }]);
    },
    [applyBalanceAdjustments]
  );

  const upsertSyncedTransaction = useCallback(
    (
      tx: ActivityTransaction,
      adjustments?: BalanceAdjustment[],
      extras?: {
        toAccountId?: number;
        creditCardId?: number;
        budgetId?: number;
      }
    ) => {
      applyBalanceAdjustments(adjustments);
      setMonthTransactions((prev) => upsertTxInMonths(prev, tx));
      setDayActivities((prev) => upsertTxInDayActivities(prev, tx));
      if (user) {
        void upsertTransactionDb(user.id, tx, extras);
      }
    },
    [applyBalanceAdjustments, user]
  );

  const removeSyncedTransaction = useCallback(
    (sourceRef: string, adjustments?: BalanceAdjustment[]) => {
      applyBalanceAdjustments(adjustments);
      setMonthTransactions((prev) => removeTxFromMonths(prev, sourceRef, true));
      setDayActivities((prev) =>
        removeTxFromDayActivities(prev, sourceRef, true)
      );
      if (user) {
        void removeTransactionBySourceDb(user.id, sourceRef);
      }
    },
    [applyBalanceAdjustments, user]
  );

  const recordAccountLedgerTx = useCallback(
    (
      direction: 'outflow' | 'inflow',
      {
        title,
        amount,
        accountId,
        badge,
        tone,
        kind,
        metaPrefix,
        emoji,
        categoryId,
        categoryName,
        categoryColor,
        note,
        personalShare,
        dateKey,
        sourceRef,
        skipBalanceUpdate,
      }: LedgerTransactionInput
    ) => {
      const absAmount = Math.max(0, roundAmount(amount));
      if (!absAmount) return;

      const matchedAccount = accountId
        ? accounts.find((acc) => acc.id === accountId)
        : undefined;

      const isInflow = direction === 'inflow';
      const resolvedPrefix = metaPrefix ?? (isInflow ? 'Income' : 'Expense');
      const resolvedMeta = matchedAccount
        ? `${resolvedPrefix} · ${matchedAccount.name}`
        : resolvedPrefix;

      const adjustments: BalanceAdjustment[] =
        matchedAccount && !skipBalanceUpdate
          ? [
              {
                accountId: matchedAccount.id,
                delta: isInflow ? absAmount : -absAmount,
              },
            ]
          : [];

      upsertSyncedTransaction(
        {
          id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          title,
          meta: resolvedMeta,
          amount: isInflow ? absAmount : -absAmount,
          tone: tone ?? (isInflow ? 'income' : 'expense'),
          showSign: isInflow,
          emoji:
            emoji ??
            (isInflow
              ? SYSTEM_TX_META.income.emoji
              : SYSTEM_TX_META.expense.emoji),
          categoryId,
          categoryName,
          categoryColor,
          note: note?.trim() || undefined,
          personalShare,
          badge,
          kind: kind ?? (isInflow ? 'income' : 'expense'),
          dateKey: dateKey ?? TODAY_DATE_KEY,
          sourceRef,
          accountId: matchedAccount?.id,
        },
        adjustments
      );
    },
    [accounts, upsertSyncedTransaction]
  );

  const recordExpenseTransaction = useCallback(
    (input: LedgerTransactionInput) => recordAccountLedgerTx('outflow', input),
    [recordAccountLedgerTx]
  );

  const recordIncomeTransaction = useCallback(
    (input: LedgerTransactionInput) => recordAccountLedgerTx('inflow', input),
    [recordAccountLedgerTx]
  );

  const recordTransferTransaction = useCallback(
    ({
      fromAccountId,
      toAccountId,
      amount,
      dateKey,
      emoji = SYSTEM_TX_META.transfer.emoji,
      categoryId = 'trf-self',
      categoryName = 'Self Transfer',
      categoryColor = '#2F6BFF',
      note,
    }: TransferTransactionInput) => {
      const absAmount = Math.max(0, roundAmount(amount));
      if (!absAmount || fromAccountId === toAccountId) return;

      const fromAcc = accounts.find((a) => a.id === fromAccountId);
      const toAcc = accounts.find((a) => a.id === toAccountId);
      if (!fromAcc || !toAcc) return;

      upsertSyncedTransaction(
        {
          id: `trf-${Date.now()}`,
          title: `${fromAcc.name} → ${toAcc.name}`,
          meta: `${categoryName} · ${fromAcc.name}`,
          amount: absAmount,
          tone: 'transfer',
          emoji,
          categoryId,
          categoryName,
          categoryColor,
          note: note?.trim() || undefined,
          kind: 'transfer',
          dateKey: dateKey ?? TODAY_DATE_KEY,
          accountId: fromAcc.id,
        },
        [
          { accountId: fromAcc.id, delta: -absAmount },
          { accountId: toAcc.id, delta: absAmount },
        ],
        {
          toAccountId: /^\d+$/.test(toAcc.id) ? Number(toAcc.id) : undefined,
        }
      );
    },
    [accounts, upsertSyncedTransaction]
  );

  const createAccount = useCallback(
    (input: AccountInput) => {
      const nextName = sanitizeAccountField(input.name, ACCOUNT_NAME_MAX);
      const nextKind =
        sanitizeAccountField(input.kind, ACCOUNT_TYPE_MAX) || 'Saving';
      const nextBalance = Math.max(0, roundAmount(input.balance));

      if (!nextName) return;

      if (user) {
        void createBankAccountDb(user.id, {
          name: nextName,
          kind: nextKind,
          balance: nextBalance,
          isPrimary: Boolean(input.isPrimary),
        }).then((created) => {
          setAccounts((prev) => {
            const normalized = created.isPrimary
              ? prev.map((acc) => ({ ...acc, isPrimary: false }))
              : prev;
            return [created, ...normalized];
          });
        });
      }
    },
    [user]
  );

  const updateAccount = useCallback(
    (id: string, input: AccountInput) => {
      const existing = accounts.find((acc) => acc.id === id);
      if (!existing) return;

      const nextName = sanitizeAccountField(input.name, ACCOUNT_NAME_MAX);
      const nextKind =
        sanitizeAccountField(input.kind, ACCOUNT_TYPE_MAX) || 'Saving';
      const nextBalance = Math.max(0, roundAmount(input.balance));

      if (!nextName) return;

      const delta = roundAmount(nextBalance - existing.balance);

      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id === id) {
            return {
              ...acc,
              name: nextName,
              kind: nextKind,
              balance: nextBalance,
              isPrimary: Boolean(input.isPrimary),
            };
          }
          return input.isPrimary ? { ...acc, isPrimary: false } : acc;
        })
      );

      if (user && /^\d+$/.test(id)) {
        void updateBankAccountDb(user.id, Number(id), {
          name: nextName,
          kind: nextKind,
          balance: nextBalance,
          isPrimary: Boolean(input.isPrimary),
        });
      }

      if (existing.name !== nextName) {
        mapAllTransactions((tx) => replaceAccountInTx(tx, existing, nextName));
        if (user && /^\d+$/.test(id)) {
          void renameAccountInTransactionsDb(
            user.id,
            Number(id),
            existing.name,
            nextName
          );
        }
      }

      if (delta !== 0) {
        upsertSyncedTransaction(
          buildAdjustmentTx(id, nextName, delta, SYSTEM_TX_META.adjust)
        );
      }
    },
    [accounts, mapAllTransactions, upsertSyncedTransaction, user]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      const target = accounts.find((acc) => acc.id === id);
      setAccounts((prev) => prev.filter((acc) => acc.id !== id));

      if (user && /^\d+$/.test(id)) {
        void archiveBankAccountDb(user.id, Number(id));
      }

      if (target) {
        const deprecatedLabel = `<${target.name}|Deprecated>`;
        mapAllTransactions((tx) =>
          replaceAccountInTx(tx, target, deprecatedLabel)
        );
        if (user && /^\d+$/.test(id)) {
          void renameAccountInTransactionsDb(
            user.id,
            Number(id),
            target.name,
            deprecatedLabel
          );
        }
      }
    },
    [accounts, mapAllTransactions, user]
  );

  const reorderAccounts = useCallback(
    (orderedIds: string[]) => {
      setAccounts((prev) => {
        const byId = new Map(prev.map((acc) => [acc.id, acc]));
        const reordered: BankAccount[] = [];
        for (const id of orderedIds) {
          const found = byId.get(id);
          if (found) {
            reordered.push(found);
            byId.delete(id);
          }
        }
        for (const remaining of byId.values()) {
          reordered.push(remaining);
        }
        return reordered;
      });

      if (user) {
        const numericIds = orderedIds
          .filter((id) => /^\d+$/.test(id))
          .map(Number);
        if (numericIds.length > 0) {
          void reorderBankAccountsDb(user.id, numericIds);
        }
      }
    },
    [user]
  );

  return (
    <AccountsContext.Provider
      value={{
        accounts,
        totalBalance,
        categories,
        setCategories,
        monthTransactions,
        dayActivities,
        createAccount,
        updateAccount,
        deleteAccount,
        reorderAccounts,
        recordExpenseTransaction,
        recordIncomeTransaction,
        recordTransferTransaction,
        upsertSyncedTransaction,
        removeSyncedTransaction,
        adjustAccountBalanceOnly,
      }}
    >
      {children}
    </AccountsContext.Provider>
  );
}

export function useAccounts(): AccountsContextValue {
  const ctx = useContext(AccountsContext);
  if (!ctx) {
    throw new Error('useAccounts must be used within AccountsProvider');
  }
  return ctx;
}
