import { PlutoTheme } from '@/theme/tokens';
import type {
  ActivityTransaction,
  CategorySlice,
  CategoryType,
  DayActivity,
  MonthTransactions,
  TransactionGroup,
  TxModalType,
} from '@/types/finance';

function pad2Num(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function getRelativeDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad2Num(d.getMonth() + 1)}-${pad2Num(d.getDate())}`;
}

export function getTodayDateKey(): string {
  return getRelativeDateKey(0);
}

export const TODAY_DATE_KEY = getRelativeDateKey(0);
export const YESTERDAY_DATE_KEY = getRelativeDateKey(-1);
export const CURRENT_MONTH_KEY = TODAY_DATE_KEY.slice(0, 7);

export const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const FALLBACK_CHART_COLORS = [
  PlutoTheme.colors.red,
  PlutoTheme.colors.gold,
  PlutoTheme.colors.blue,
  PlutoTheme.colors.green,
  PlutoTheme.colors.amber,
  '#A78BFA',
  '#2DD4BF',
  '#F472B6',
];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Returns the current device Date. */
export function getTodayDate(): Date {
  return new Date();
}

/** Returns today's date formatted as "04 Dec 2026". */
export function getTodayLabel(): string {
  const d = getTodayDate();
  return `${pad2(d.getDate())} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

/** Builds a Monday-first calendar grid (cells + 7-column rows) for a month. */
export function buildMonthGrid(
  year: number,
  month: number
): { cells: (number | null)[]; rows: (number | null)[][] } {
  const firstDay = new Date(year, month, 1).getDay();
  const leadingBlanks = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = leadingBlanks + daysInMonth;
  const trailingBlanks = (7 - (totalCells % 7)) % 7;

  const cells: (number | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  for (let i = 0; i < trailingBlanks; i++) cells.push(null);

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return { cells, rows };
}

/** Parses and clamps a day-of-month input string to [1, 31], falling back when invalid. */
export function clampDay(raw: string, fallback: number): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.max(1, Math.min(31, parsed));
}

/** Maps a transaction modal type to its corresponding CategoryType. */
export function mapTxTypeToCategoryType(txType: TxModalType): CategoryType {
  if (txType === 'Lent' || txType === 'Borrowed') return 'Lending';
  return txType;
}

/** Formats a JS Date into local YYYY-MM-DD. */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Parses a YYYY-MM-DD string into a local Date (avoiding UTC midnight shift). */
export function parseDateKey(dateKey?: string): Date {
  if (!dateKey) return getTodayDate();
  const match = dateKey.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return getTodayDate();
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  return new Date(year, month, day);
}

/** Parses labels like "04 Dec 2026", "02 Dec", "Today, 04 Dec" into YYYY-MM-DD. */
export function parseDateLabelToKey(label?: string): string {
  const todayKey = getTodayDateKey();
  if (!label) return todayKey;
  const trimmed = label.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('today')) return todayKey;
  if (lower.startsWith('yesterday')) return getRelativeDateKey(-1);

  const match = trimmed.match(/(\d{1,2})\s+([A-Za-z]{3})(?:\s+(\d{4}))?/);
  if (match) {
    const day = Number.parseInt(match[1], 10);
    const monIdx = MONTH_INDEX[match[2].toLowerCase()];
    const year = match[3]
      ? Number.parseInt(match[3], 10)
      : new Date().getFullYear();
    if (monIdx !== undefined && day >= 1 && day <= 31) {
      return `${year}-${pad2(monIdx + 1)}-${pad2(day)}`;
    }
  }
  return todayKey;
}

export function dateKeyToMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number.parseInt(yStr, 10);
  const mIdx = Number.parseInt(mStr, 10) - 1;
  const monthName = MONTH_FULL[mIdx] ?? 'December';
  return `${monthName} ${Number.isFinite(year) ? year : 2026}`;
}

export function formatGroupLabel(dateKey: string): string {
  if (dateKey === TODAY_DATE_KEY) return 'TODAY';
  if (dateKey === YESTERDAY_DATE_KEY) return 'YESTERDAY';
  const [, mStr, dStr] = dateKey.split('-');
  const mIdx = Number.parseInt(mStr, 10) - 1;
  const mon = (MONTH_SHORT[mIdx] ?? 'DEC').toUpperCase();
  return `${dStr} ${mon}`;
}

export function groupLabelToSortKey(label: string, monthKey: string): string {
  const upper = label.trim().toUpperCase();
  if (upper === 'TODAY') return TODAY_DATE_KEY;
  if (upper === 'YESTERDAY') return YESTERDAY_DATE_KEY;
  const match = upper.match(/^(\d{1,2})\s+([A-Z]{3})$/);
  if (match) {
    const day = Number.parseInt(match[1], 10);
    const monIdx = MONTH_INDEX[match[2].toLowerCase()];
    const year = monthKey.slice(0, 4);
    if (monIdx !== undefined) {
      return `${year}-${pad2(monIdx + 1)}-${pad2(day)}`;
    }
  }
  return `${monthKey}-01`;
}

export type ChartMode = 'expense' | 'income' | 'investment';

/** Computes category pie slices from transactions for a given chart mode. */
export function computeCategorySlices(
  groups: TransactionGroup[],
  mode: ChartMode = 'expense'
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
      color: data.color ?? FALLBACK_CHART_COLORS[idx % FALLBACK_CHART_COLORS.length],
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
    pct: sorted.length <= 100 ? Math.max(1, Math.round(item.rawPct)) : Math.round(item.rawPct),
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
  const cleaned = removeTxFromMonths(months, tx.sourceRef ?? tx.id, Boolean(tx.sourceRef));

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
