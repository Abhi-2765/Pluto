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

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function getRelativeDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getTodayDateKey(): string {
  return getRelativeDateKey(0);
}

export const TODAY_DATE_KEY = getRelativeDateKey(0);
export const YESTERDAY_DATE_KEY = getRelativeDateKey(-1);
export const CURRENT_MONTH_KEY = TODAY_DATE_KEY.slice(0, 7);

/** Returns the current device Date. */
export function getTodayDate(): Date {
  return new Date();
}

/** Returns today's date formatted as "04 Dec 2026". */
export function getTodayLabel(): string {
  const d = getTodayDate();
  return `${pad2(d.getDate())} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

/** Formats a Date as "04 Dec 2026". */
export function formatCalendarDate(date: Date): string {
  return `${pad2(date.getDate())} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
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
