import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { SYSTEM_TX_META } from '@/utils/categories';
import {
  adjustBankBalanceDb,
  archiveBankAccountDb,
  createBankAccountDb,
  listBankAccounts,
  listCategoriesDb,
  listTransactionsDb,
  removeTransactionBySourceDb,
  renameAccountInTransactionsDb,
  reorderBankAccountsDb,
  syncCategoriesDb,
  updateBankAccountDb,
  upsertTransactionDb,
} from '@/db';
import { useUser } from '@/hooks/useUser';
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
  CURRENT_MONTH_KEY,
  formatMonthLabel,
  removeTxFromDayActivities,
  removeTxFromMonths,
  TODAY_DATE_KEY,
  upsertTxInDayActivities,
  upsertTxInMonths,
} from '@/utils/ledger';

export const ACCOUNT_NAME_MAX = 15;
export const ACCOUNT_TYPE_MAX = 15;
export const ACCOUNT_TYPE_PRESETS = ['Saving', 'Current', 'Salary'] as const;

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

function roundAmount(value: number): number {
  return Math.round(value * 100) / 100;
}

function emptyCurrentMonth(): MonthTransactions {
  return {
    key: CURRENT_MONTH_KEY,
    label: formatMonthLabel(CURRENT_MONTH_KEY),
    spent: 0,
    income: 0,
    categories: [],
    groups: [],
  };
}

function sanitizeField(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function buildAdjustmentTx(
  accountId: string,
  accountName: string,
  delta: number
): ActivityTransaction {
  const isPositive = delta > 0;
  return {
    id: `adj-${Date.now()}`,
    title: 'Balance adjustment',
    meta: `${accountName} · Manual edit`,
    note: 'Manual balance correction',
    amount: delta,
    tone: isPositive ? 'income' : 'expense',
    showSign: isPositive,
    emoji: SYSTEM_TX_META.adjust.emoji,
    categoryId: 'trf-adjust',
    categoryName: 'Balance Adjust',
    categoryColor: SYSTEM_TX_META.adjust.color,
    badge: 'Adjusted',
    kind: 'transfer',
    dateKey: TODAY_DATE_KEY,
    accountId,
  };
}

function matchesAccountToken(segment: string, account: BankAccount): boolean {
  const normalized = segment.trim().toLowerCase();
  const full = account.name.trim().toLowerCase();
  const firstWord = full.split(/\s+/)[0] ?? '';
  return normalized === full || (firstWord.length >= 2 && normalized === firstWord);
}

function replaceAccountInTx(
  tx: ActivityTransaction,
  account: BankAccount,
  replacement: string
): ActivityTransaction {
  if (tx.accountId !== account.id) return tx;

  const segments = tx.meta.split(' · ');
  let replacedInMeta = false;
  const nextSegments = segments.map((seg) => {
    if (matchesAccountToken(seg, account)) {
      replacedInMeta = true;
      return replacement;
    }
    return seg;
  });

  if (replacedInMeta) {
    return { ...tx, meta: nextSegments.join(' · ') };
  }

  const arrowIdx = tx.title.indexOf(' → ');
  if (arrowIdx > 0) {
    const prefix = tx.title.slice(0, arrowIdx);
    if (matchesAccountToken(prefix, account)) {
      return {
        ...tx,
        title: `${replacement}${tx.title.slice(arrowIdx)}`,
      };
    }
  }

  return {
    ...tx,
    meta: tx.meta ? `${tx.meta} · ${replacement}` : replacement,
  };
}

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
      const [dbAccounts, dbCategories, dbTxs] = await Promise.all([
        listBankAccounts(user.id),
        listCategoriesDb(user.id),
        listTransactionsDb(user.id),
      ]);
      if (!mounted) return;

      setAccounts(dbAccounts);
      setCategoriesState(dbCategories);

      let months: MonthTransactions[] = [emptyCurrentMonth()];
      let days: Record<string, DayActivity> = {};
      for (let i = dbTxs.length - 1; i >= 0; i--) {
        months = upsertTxInMonths(months, dbTxs[i]);
        days = upsertTxInDayActivities(days, dbTxs[i]);
      }
      setMonthTransactions(months);
      setDayActivities(days);
    })();

    return () => {
      mounted = false;
    };
  }, [user]);

  const setCategories = useCallback(
    (next: CategoryItem[]) => {
      setCategoriesState(next);
      if (user) {
        void syncCategoriesDb(user.id, next).then((synced) => {
          setCategoriesState(synced);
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
      if (!adjustments || adjustments.length === 0) return;
      const deltaByAcc = new Map<string, number>();
      for (const adj of adjustments) {
        if (!adj.delta) continue;
        deltaByAcc.set(
          adj.accountId,
          (deltaByAcc.get(adj.accountId) ?? 0) + adj.delta
        );
      }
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
      for (const [accId, delta] of deltaByAcc.entries()) {
        if (/^\d+$/.test(accId)) {
          void adjustBankBalanceDb(Number(accId), delta);
        }
      }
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
      const nextName = sanitizeField(input.name, ACCOUNT_NAME_MAX);
      const nextKind =
        sanitizeField(input.kind, ACCOUNT_TYPE_MAX) || 'Saving';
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

      const nextName = sanitizeField(input.name, ACCOUNT_NAME_MAX);
      const nextKind =
        sanitizeField(input.kind, ACCOUNT_TYPE_MAX) || 'Saving';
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
        upsertSyncedTransaction(buildAdjustmentTx(id, nextName, delta));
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
