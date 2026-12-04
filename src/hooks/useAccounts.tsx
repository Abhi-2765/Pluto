import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import { MOCK_ACCOUNTS, MOCK_DAY_ACTIVITIES } from '@/data/mockHome';
import { MOCK_MONTH_TRANSACTIONS } from '@/data/mockTransactions';
import type {
  ActivityTransaction,
  BankAccount,
  DayActivity,
  MonthTransactions,
} from '@/types/finance';

export const ACCOUNT_NAME_MAX = 15;
export const ACCOUNT_TYPE_MAX = 15;
export const ACCOUNT_TYPE_PRESETS = ['Saving', 'Current', 'Salary'] as const;

const CURRENT_MONTH_KEY = '2026-12';
const TODAY_DATE_KEY = '2026-12-04';

export interface AccountInput {
  name: string;
  kind: string;
  balance: number;
  isPrimary?: boolean;
}

export interface ExpenseTransactionInput {
  title: string;
  amount: number;
  accountId?: string;
  badge?: string;
  tone?: 'expense' | 'investment';
  metaPrefix?: string;
}

interface AccountsContextValue {
  accounts: BankAccount[];
  totalBalance: number;
  monthTransactions: MonthTransactions[];
  dayActivities: Record<string, DayActivity>;
  createAccount: (input: AccountInput) => void;
  updateAccount: (id: string, input: AccountInput) => void;
  deleteAccount: (id: string) => void;
  recordExpenseTransaction: (input: ExpenseTransactionInput) => void;
  recordIncomeTransaction: (input: ExpenseTransactionInput) => void;
  adjustAccountBalanceOnly: (accountId: string, delta: number) => void;
}

const AccountsContext = createContext<AccountsContextValue | null>(null);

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
    amount: delta,
    tone: isPositive ? 'income' : 'expense',
    showSign: isPositive,
    icon: isPositive ? 'income' : 'transfer',
    badge: 'Adjusted',
    kind: isPositive ? 'income' : 'expense',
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
  const [accounts, setAccounts] = useState<BankAccount[]>(MOCK_ACCOUNTS);
  const [monthTransactions, setMonthTransactions] = useState<
    MonthTransactions[]
  >(MOCK_MONTH_TRANSACTIONS);
  const [dayActivities, setDayActivities] = useState<
    Record<string, DayActivity>
  >(MOCK_DAY_ACTIVITIES);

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

  const insertTransactionIntoLedger = useCallback(
    (tx: ActivityTransaction) => {
      const addedIncome = tx.amount > 0 ? tx.amount : 0;
      const addedSpent = tx.amount < 0 ? Math.abs(tx.amount) : 0;

      setMonthTransactions((prev) =>
        prev.map((month) => {
          if (month.key !== CURRENT_MONTH_KEY) return month;
          const hasToday = month.groups.some((g) => g.label === 'TODAY');
          const nextGroups = hasToday
            ? month.groups.map((g) =>
                g.label === 'TODAY' ? { ...g, items: [tx, ...g.items] } : g
              )
            : [{ label: 'TODAY', items: [tx] }, ...month.groups];

          return {
            ...month,
            income: month.income + addedIncome,
            spent: month.spent + addedSpent,
            groups: nextGroups,
          };
        })
      );

      setDayActivities((prev) => {
        const existing = prev[TODAY_DATE_KEY];
        const base: DayActivity = existing ?? {
          dateKey: TODAY_DATE_KEY,
          spent: 0,
          income: 0,
          items: [],
          more: [],
        };
        return {
          ...prev,
          [TODAY_DATE_KEY]: {
            ...base,
            spent: base.spent + addedSpent,
            income: base.income + addedIncome,
            items: [tx, ...base.items],
          },
        };
      });
    },
    []
  );

  const recordAdjustment = useCallback(
    (accountId: string, accountName: string, delta: number) => {
      if (delta === 0) return;
      insertTransactionIntoLedger(
        buildAdjustmentTx(accountId, accountName, delta)
      );
    },
    [insertTransactionIntoLedger]
  );

  const adjustAccountBalanceOnly = useCallback(
    (accountId: string, delta: number) => {
      if (!delta) return;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === accountId
            ? { ...acc, balance: Math.max(0, Math.round(acc.balance + delta)) }
            : acc
        )
      );
    },
    []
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
        metaPrefix = direction === 'outflow' ? 'EMI' : 'Sale',
      }: ExpenseTransactionInput
    ) => {
      const absAmount = Math.max(0, Math.round(amount));
      if (!absAmount) return;

      const matchedAccount = accountId
        ? accounts.find((acc) => acc.id === accountId)
        : undefined;

      if (matchedAccount) {
        adjustAccountBalanceOnly(
          matchedAccount.id,
          direction === 'inflow' ? absAmount : -absAmount
        );
      }

      const isInflow = direction === 'inflow';
      insertTransactionIntoLedger({
        id: `tx-${Date.now()}`,
        title,
        meta: matchedAccount
          ? `${metaPrefix} · ${matchedAccount.name}`
          : metaPrefix,
        amount: isInflow ? absAmount : -absAmount,
        tone: tone ?? (isInflow ? 'income' : 'expense'),
        showSign: isInflow,
        icon: isInflow ? 'income' : 'transfer',
        badge,
        kind: isInflow ? 'income' : 'expense',
        accountId: matchedAccount?.id,
      });
    },
    [accounts, adjustAccountBalanceOnly, insertTransactionIntoLedger]
  );

  const recordExpenseTransaction = useCallback(
    (input: ExpenseTransactionInput) =>
      recordAccountLedgerTx('outflow', input),
    [recordAccountLedgerTx]
  );

  const recordIncomeTransaction = useCallback(
    (input: ExpenseTransactionInput) =>
      recordAccountLedgerTx('inflow', input),
    [recordAccountLedgerTx]
  );

  const createAccount = useCallback((input: AccountInput) => {
    const nextName = sanitizeField(input.name, ACCOUNT_NAME_MAX);
    const nextKind =
      sanitizeField(input.kind, ACCOUNT_TYPE_MAX) || 'Saving';
    const nextBalance = Math.max(0, Math.round(input.balance));

    if (!nextName) return;

    const created: BankAccount = {
      id: `acc-${Date.now()}`,
      name: nextName,
      kind: nextKind,
      balance: nextBalance,
      isPrimary: Boolean(input.isPrimary),
    };

    setAccounts((prev) => {
      const normalized = input.isPrimary
        ? prev.map((acc) => ({ ...acc, isPrimary: false }))
        : prev;
      return [created, ...normalized];
    });
  }, []);

  const updateAccount = useCallback(
    (id: string, input: AccountInput) => {
      const existing = accounts.find((acc) => acc.id === id);
      if (!existing) return;

      const nextName = sanitizeField(input.name, ACCOUNT_NAME_MAX);
      const nextKind =
        sanitizeField(input.kind, ACCOUNT_TYPE_MAX) || 'Saving';
      const nextBalance = Math.max(0, Math.round(input.balance));

      if (!nextName) return;

      const delta = nextBalance - existing.balance;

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

      if (existing.name !== nextName) {
        mapAllTransactions((tx) => replaceAccountInTx(tx, existing, nextName));
      }

      if (delta !== 0) {
        recordAdjustment(id, nextName, delta);
      }
    },
    [accounts, mapAllTransactions, recordAdjustment]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      const target = accounts.find((acc) => acc.id === id);
      setAccounts((prev) => prev.filter((acc) => acc.id !== id));

      if (target) {
        const deprecatedLabel = `<${target.name}|Deprecated>`;
        mapAllTransactions((tx) =>
          replaceAccountInTx(tx, target, deprecatedLabel)
        );
      }
    },
    [accounts, mapAllTransactions]
  );

  return (
    <AccountsContext.Provider
      value={{
        accounts,
        totalBalance,
        monthTransactions,
        dayActivities,
        createAccount,
        updateAccount,
        deleteAccount,
        recordExpenseTransaction,
        recordIncomeTransaction,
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
