import {
  adjustBankBalanceDb,
  listBankAccountsDb,
  listCategoriesDb,
  listTransactionsDb,
} from '@/db';
import type { BankAccount } from '@/types/accounts';
import type {
  ActivityTransaction,
  CategoryItem,
  DayActivity,
  MonthTransactions,
} from '@/types/transactions';
import {
  CURRENT_MONTH_KEY,
  formatMonthLabel,
  TODAY_DATE_KEY,
} from '@/utils/date';
import {
  upsertTxInDayActivities,
  upsertTxInMonths,
} from '@/utils/ledgerMath';

export const ACCOUNT_NAME_MAX = 15;
export const ACCOUNT_TYPE_MAX = 15;
export const ACCOUNT_TYPE_PRESETS = ['Saving', 'Current', 'Salary'] as const;

export function roundAmount(value: number): number {
  return Math.round(value * 100) / 100;
}

export function sanitizeAccountField(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function emptyCurrentMonth(): MonthTransactions {
  return {
    key: CURRENT_MONTH_KEY,
    label: formatMonthLabel(CURRENT_MONTH_KEY),
    spent: 0,
    income: 0,
    categories: [],
    groups: [],
  };
}

export function hydrateLedgerFromTransactions(
  dbTxs: ActivityTransaction[]
): {
  monthTransactions: MonthTransactions[];
  dayActivities: Record<string, DayActivity>;
} {
  let monthTransactions: MonthTransactions[] = [emptyCurrentMonth()];
  let dayActivities: Record<string, DayActivity> = {};
  for (let i = dbTxs.length - 1; i >= 0; i--) {
    monthTransactions = upsertTxInMonths(monthTransactions, dbTxs[i]);
    dayActivities = upsertTxInDayActivities(dayActivities, dbTxs[i]);
  }
  return { monthTransactions, dayActivities };
}

export async function loadUserAccountsData(userId: number): Promise<{
  accounts: BankAccount[];
  categories: CategoryItem[];
  monthTransactions: MonthTransactions[];
  dayActivities: Record<string, DayActivity>;
}> {
  const [accounts, categories, dbTxs] = await Promise.all([
    listBankAccountsDb(userId),
    listCategoriesDb(userId),
    listTransactionsDb(userId),
  ]);
  const { monthTransactions, dayActivities } =
    hydrateLedgerFromTransactions(dbTxs);
  return { accounts, categories, monthTransactions, dayActivities };
}

export function computeBalanceDeltaMap(
  adjustments?: Array<{ accountId: string; delta: number }>
): Map<string, number> {
  const deltaByAcc = new Map<string, number>();
  if (!adjustments || adjustments.length === 0) return deltaByAcc;
  for (const adj of adjustments) {
    if (!adj.delta) continue;
    deltaByAcc.set(
      adj.accountId,
      (deltaByAcc.get(adj.accountId) ?? 0) + adj.delta
    );
  }
  return deltaByAcc;
}

export function persistBalanceAdjustments(
  deltaByAcc: Map<string, number>
): void {
  for (const [accId, delta] of deltaByAcc.entries()) {
    if (/^\d+$/.test(accId)) {
      void adjustBankBalanceDb(Number(accId), delta);
    }
  }
}

export function buildAdjustmentTx(
  accountId: string,
  accountName: string,
  delta: number,
  adjustStyle: { emoji: string; color: string }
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
    emoji: adjustStyle.emoji,
    categoryId: 'trf-adjust',
    categoryName: 'Balance Adjust',
    categoryColor: adjustStyle.color,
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
  return (
    normalized === full || (firstWord.length >= 2 && normalized === firstWord)
  );
}

export function replaceAccountInTx(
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
