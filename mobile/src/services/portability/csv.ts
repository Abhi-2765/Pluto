import type { ActivityTransaction } from '@/types/transactions';

function escapeCsvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Serializes transactions into RFC-4180 CSV. */
export function exportTransactionsCsv(
  transactions: ActivityTransaction[]
): string {
  const header = 'Date,Title,Category,Type,Amount,Note';
  const rows = transactions.map((tx) => {
    const type = tx.kind ?? (tx.amount >= 0 ? 'income' : 'expense');
    return [
      escapeCsvCell(tx.dateKey ?? ''),
      escapeCsvCell(tx.title),
      escapeCsvCell(tx.categoryName ?? ''),
      escapeCsvCell(type),
      String(tx.amount),
      escapeCsvCell(tx.note ?? ''),
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export interface ParsedCsvTransaction {
  dateKey: string;
  title: string;
  amount: number;
  kind: 'expense' | 'income';
  categoryName: string;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/** Normalizes YYYY-MM-DD or DD/MM/YYYY (or DD-MM-YYYY) to YYYY-MM-DD. */
function normalizeDateKey(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(trimmed);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return fallback;
}

/** Parses simple CSV / bank statement lines into importable transactions. */
export function parseTransactionsCsv(csvText: string): ParsedCsvTransaction[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.some((c) => c.includes('date')) ||
    firstCells.some((c) => c.includes('amount')) ||
    firstCells.some(
      (c) =>
        c.includes('title') ||
        c.includes('desc') ||
        c.includes('narration') ||
        c.includes('merchant')
    );

  const startIndex = hasHeader ? 1 : 0;
  const dateIdx = hasHeader
    ? firstCells.findIndex((c) => c.includes('date'))
    : 0;
  const foundTitleIdx = hasHeader
    ? firstCells.findIndex(
        (c) =>
          c.includes('title') ||
          c.includes('desc') ||
          c.includes('narration') ||
          c.includes('merchant')
      )
    : 1;
  const foundAmountIdx = hasHeader
    ? firstCells.findIndex((c) => c.includes('amount'))
    : 2;
  const typeIdx = hasHeader
    ? firstCells.findIndex((c) => c.includes('type'))
    : 3;
  const categoryIdx = hasHeader
    ? firstCells.findIndex((c) => c.includes('cat'))
    : 4;

  const titleIdx = foundTitleIdx >= 0 ? foundTitleIdx : 0;
  const amountIdx = foundAmountIdx >= 0 ? foundAmountIdx : 1;

  const todayKey = new Date().toISOString().slice(0, 10);
  const results: ParsedCsvTransaction[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    if (cells.length < 2) continue;

    const rawDate = dateIdx >= 0 ? (cells[dateIdx] ?? '') : '';
    const dateKey = normalizeDateKey(rawDate, todayKey);
    const title = (cells[titleIdx] || 'Imported transaction').slice(0, 80);
    const rawAmt = Number(
      (cells[amountIdx] ?? '0').replace(/[₹,\s]/g, '')
    );
    if (!Number.isFinite(rawAmt) || rawAmt === 0) continue;

    const rawType = (typeIdx >= 0 ? cells[typeIdx] : '')?.toLowerCase() ?? '';
    const isIncome =
      rawType.includes('inc') ||
      rawType.includes('cr') ||
      (!rawType.includes('exp') && rawAmt > 0 && rawType === '');

    results.push({
      dateKey,
      title,
      amount: Math.round(Math.abs(rawAmt) * 100) / 100,
      kind: rawType
        ? isIncome
          ? 'income'
          : 'expense'
        : rawAmt > 0
          ? 'income'
          : 'expense',
      categoryName: (categoryIdx >= 0 ? cells[categoryIdx] : '') || 'Other',
    });
  }

  return results;
}
