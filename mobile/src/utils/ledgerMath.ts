import type {
  ActivityTransaction,
  CategorySlice,
  CategoryType,
  DayActivity,
  MonthTransactions,
  TransactionGroup,
  TxModalType,
} from '@/types/transactions';
import {
  dateKeyToMonthKey,
  formatGroupLabel,
  formatMonthLabel,
  groupLabelToSortKey,
  TODAY_DATE_KEY,
} from '@/utils/date';

const FALLBACK_CHART_COLORS = [
  '#FF4D4D',
  '#E8C468',
  '#2F6BFF',
  '#00E57A',
  '#F5A623',
  '#A78BFA',
  '#2DD4BF',
  '#F472B6',
] as const;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Maps a transaction modal type to its corresponding CategoryType. */
export function mapTxTypeToCategoryType(txType: TxModalType): CategoryType {
  if (txType === 'Lent' || txType === 'Borrowed') return 'Lending';
  return txType;
}

export type ChartMode = 'expense' | 'income' | 'investment';

/** Computes category pie slices from transactions for a given chart mode. */
export function computeCategorySlices(
  groups: TransactionGroup[],
  mode: ChartMode = 'expense',
  fallbackColors: readonly string[] = FALLBACK_CHART_COLORS
): CategorySlice[] {
  const buckets = new Map<
    string,
    { amount: number; color?: string; emoji?: string }
  >();

  for (const group of groups) {
    for (const tx of group.items) {
      if (mode !== 'investment' && isLogOnlyInvestment(tx)) {
        continue;
      }
      let contribution = 0;
      if (mode === 'expense') {
        if (
          tx.kind === 'expense' ||
          (tx.tone === 'expense' &&
            tx.kind !== 'lending' &&
            tx.kind !== 'transfer')
        ) {
          contribution = Math.abs(tx.amount);
        } else if (
          tx.kind === 'lending' &&
          tx.personalShare &&
          tx.personalShare > 0
        ) {
          contribution = tx.personalShare;
        }
      } else if (mode === 'income') {
        if (
          tx.kind === 'income' ||
          (tx.tone === 'income' && tx.kind !== 'lending')
        ) {
          contribution = Math.abs(tx.amount);
        }
      } else if (tx.kind === 'investment' || tx.tone === 'investment') {
        contribution = Math.abs(tx.amount);
      }

      if (contribution <= 0) continue;

      const label = tx.categoryName ?? tx.badge ?? tx.title;
      const existing = buckets.get(label);
      if (existing) {
        existing.amount += contribution;
      } else {
        buckets.set(label, {
          amount: contribution,
          color: tx.categoryColor,
          emoji: tx.emoji,
        });
      }
    }
  }

  const total = Array.from(buckets.values()).reduce((s, b) => s + b.amount, 0);
  if (total <= 0) return [];

  const sorted = Array.from(buckets.entries())
    .map(([label, data], idx) => ({
      label,
      amount: Math.round(data.amount * 100) / 100,
      color: data.color ?? fallbackColors[idx % fallbackColors.length],
      emoji: data.emoji,
      rawPct: (data.amount / total) * 100,
    }))
    .sort((a, b) => b.amount - a.amount);

  // Ensure percentages sum cleanly to 100
  const slices: CategorySlice[] = sorted.map((item) => ({
    label: item.label,
    amount: item.amount,
    color: item.color,
    emoji: item.emoji,
    pct:
      sorted.length <= 100
        ? Math.max(1, Math.round(item.rawPct))
        : Math.round(item.rawPct),
  }));

  let diff = 100 - slices.reduce((s, c) => s + c.pct, 0);
  if (slices.length > 0 && diff !== 0) {
    if (diff > 0) {
      slices[0].pct += diff;
    } else {
      for (let i = 0; i < slices.length && diff < 0; i++) {
        const take = Math.min(slices[i].pct - 1, -diff);
        if (take > 0) {
          slices[i].pct -= take;
          diff += take;
        }
      }
      if (diff < 0) {
        slices[0].pct = Math.max(0, slices[0].pct + diff);
      }
    }
  }

  return slices;
}

/** Inserts or updates a transaction inside MonthTransactions[] at its exact dateKey. */
export function upsertTxInMonths(
  months: MonthTransactions[],
  tx: ActivityTransaction
): MonthTransactions[] {
  const dateKey = tx.dateKey ?? TODAY_DATE_KEY;
  const monthKey = dateKeyToMonthKey(dateKey);
  const targetGroupLabel = formatGroupLabel(dateKey);

  // First remove any existing transaction with the same id or sourceRef across all months
  const cleaned = removeTxFromMonths(
    months,
    tx.sourceRef ?? tx.id,
    Boolean(tx.sourceRef)
  );

  const hasMonth = cleaned.some((m) => m.key === monthKey);
  const withMonth = hasMonth
    ? cleaned
    : [
        ...cleaned,
        {
          key: monthKey,
          label: formatMonthLabel(monthKey),
          spent: 0,
          income: 0,
          categories: [],
          groups: [],
        },
      ].sort((a, b) => a.key.localeCompare(b.key));

  return withMonth.map((month) => {
    if (month.key !== monthKey) return month;

    const hasGroup = month.groups.some((g) => g.label === targetGroupLabel);
    const nextGroups = (
      hasGroup
        ? month.groups.map((g) =>
            g.label === targetGroupLabel ? { ...g, items: [tx, ...g.items] } : g
          )
        : [...month.groups, { label: targetGroupLabel, items: [tx] }]
    ).sort((a, b) =>
      groupLabelToSortKey(b.label, month.key).localeCompare(
        groupLabelToSortKey(a.label, month.key)
      )
    );

    const { spent: addSpent, income: addIncome } = dayDeltas(tx);

    return {
      ...month,
      spent: round2(month.spent + addSpent),
      income: round2(month.income + addIncome),
      categories: computeCategorySlices(nextGroups, 'expense'),
      groups: nextGroups,
    };
  });
}

/** Removes a transaction by sourceRef or id from MonthTransactions[]. */
export function removeTxFromMonths(
  months: MonthTransactions[],
  key: string,
  bySourceRef = true
): MonthTransactions[] {
  const matches = (item: ActivityTransaction) =>
    bySourceRef ? item.sourceRef === key || item.id === key : item.id === key;

  return months.map((month) => {
    let removedSpent = 0;
    let removedIncome = 0;
    let changed = false;

    const nextGroups = month.groups
      .map((group) => {
        const remaining = group.items.filter((item) => {
          if (!matches(item)) return true;
          changed = true;
          const d = dayDeltas(item);
          removedSpent += d.spent;
          removedIncome += d.income;
          return false;
        });
        return { ...group, items: remaining };
      })
      .filter((g) => g.items.length > 0);

    if (!changed) return month;
    return {
      ...month,
      spent: Math.max(0, round2(month.spent - removedSpent)),
      income: Math.max(0, round2(month.income - removedIncome)),
      categories: computeCategorySlices(nextGroups, 'expense'),
      groups: nextGroups,
    };
  });
}

function isLogOnlyInvestment(tx: ActivityTransaction): boolean {
  return (
    (tx.kind === 'investment' || tx.tone === 'investment') && !tx.accountId
  );
}

function dayDeltas(tx: ActivityTransaction) {
  if (isLogOnlyInvestment(tx)) {
    return { spent: 0, income: 0 };
  }
  const spent =
    tx.amount < 0
      ? tx.kind === 'lending' && tx.personalShare !== undefined
        ? tx.personalShare
        : Math.abs(tx.amount)
      : 0;
  const income =
    tx.amount > 0 &&
    tx.kind !== 'transfer' &&
    tx.kind !== 'investment' &&
    tx.kind !== 'lending'
      ? tx.amount
      : 0;
  return { spent, income };
}

/** Removes a transaction by sourceRef or id from DayActivity map. */
export function removeTxFromDayActivities(
  activities: Record<string, DayActivity>,
  key: string,
  bySourceRef = true
): Record<string, DayActivity> {
  const matches = (item: ActivityTransaction) =>
    bySourceRef ? item.sourceRef === key || item.id === key : item.id === key;

  let changed = false;
  const next: Record<string, DayActivity> = {};

  for (const [dateKey, day] of Object.entries(activities)) {
    let removedSpent = 0;
    let removedIncome = 0;

    const filterList = (list: ActivityTransaction[]) =>
      list.filter((item) => {
        if (!matches(item)) return true;
        changed = true;
        const d = dayDeltas(item);
        removedSpent += d.spent;
        removedIncome += d.income;
        return false;
      });

    const items = filterList(day.items);
    const more = filterList(day.more);

    if (items.length === 0 && more.length === 0) {
      continue;
    }

    next[dateKey] = {
      ...day,
      spent: Math.max(0, round2(day.spent - removedSpent)),
      income: Math.max(0, round2(day.income - removedIncome)),
      items,
      more,
    };
  }

  return changed ? next : activities;
}

/** Inserts or updates a transaction inside DayActivity map at its exact dateKey. */
export function upsertTxInDayActivities(
  activities: Record<string, DayActivity>,
  tx: ActivityTransaction
): Record<string, DayActivity> {
  const dateKey = tx.dateKey ?? TODAY_DATE_KEY;
  const cleaned = removeTxFromDayActivities(
    activities,
    tx.sourceRef ?? tx.id,
    Boolean(tx.sourceRef)
  );
  const existing = cleaned[dateKey];
  const base: DayActivity = existing ?? {
    dateKey,
    spent: 0,
    income: 0,
    items: [],
    more: [],
  };
  const d = dayDeltas(tx);

  return {
    ...cleaned,
    [dateKey]: {
      ...base,
      spent: round2(base.spent + d.spent),
      income: round2(base.income + d.income),
      items: [tx, ...base.items],
    },
  };
}
