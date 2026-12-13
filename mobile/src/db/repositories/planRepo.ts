import { getDb, withUniquePublicId } from '@/db/client';
import type { BudgetItem, BudgetRecurrence, GoalItem } from '@/types/finance';
import { formatCalendarDate } from '@/components/ui/DatePickerField';

interface DbBudgetRow {
  id: number;
  name: string;
  recurrence: BudgetRecurrence;
  start_date: string | null;
  end_date: string | null;
  spent_amount: number;
  limit_amount: number;
}

interface DbGoalRow {
  id: number;
  name: string;
  saved_amount: number;
  target_amount: number;
  where_saving: string;
  monthly_pace: number | null;
  target_date: string;
}

function formatPeriodLabel(
  recurrence: BudgetRecurrence,
  start?: string | null,
  end?: string | null
): string {
  if (recurrence === 'One-time' && start && end) {
    return `${start} – ${end}`;
  }
  return recurrence;
}

export async function listBudgetsDb(userId: number): Promise<BudgetItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbBudgetRow>(
    'SELECT * FROM budgets WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: r.name,
    recurrence: r.recurrence,
    periodLabel: formatPeriodLabel(r.recurrence, r.start_date, r.end_date),
    startDate: r.start_date ?? undefined,
    endDate: r.end_date ?? undefined,
    spent: r.spent_amount,
    limit: r.limit_amount,
  }));
}

export async function createBudgetDb(
  userId: number,
  input: Omit<BudgetItem, 'id'>
): Promise<BudgetItem> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO budgets (
         public_id, user_id, name, recurrence, start_date, end_date,
         spent_amount, limit_amount, rollover_enabled, is_archived, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?);`,
      [
        publicId,
        userId,
        input.name,
        input.recurrence,
        input.startDate ?? null,
        input.endDate ?? null,
        input.spent,
        input.limit,
        now,
        now,
      ]
    );
    return { ...input, id: String(res.lastInsertRowId) };
  });
}

export async function addBudgetSpendDb(
  userId: number,
  budgetId: number,
  amount: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE budgets
     SET spent_amount = ROUND(spent_amount + ?, 2), updated_at = ?
     WHERE id = ? AND user_id = ?;`,
    [Math.max(0, Math.round(amount * 100) / 100), Date.now(), budgetId, userId]
  );
}

export async function listGoalsDb(userId: number): Promise<GoalItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbGoalRow>(
    'SELECT * FROM goals WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: r.name,
    saved: r.saved_amount,
    target: r.target_amount,
    whereSaving: r.where_saving,
    monthlyPace: r.monthly_pace ?? undefined,
    targetDate: r.target_date || formatCalendarDate(new Date()),
  }));
}

export async function createGoalDb(
  userId: number,
  input: Omit<GoalItem, 'id'>
): Promise<GoalItem> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO goals (
         public_id, user_id, name, where_saving, saved_amount, target_amount,
         monthly_pace, target_date, is_archived, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
      [
        publicId,
        userId,
        input.name,
        input.whereSaving,
        input.saved,
        input.target,
        input.monthlyPace ?? null,
        input.targetDate,
        now,
        now,
      ]
    );
    return { ...input, id: String(res.lastInsertRowId) };
  });
}
