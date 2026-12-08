import { getDb, withUniquePublicId } from '@/db/client';
import type { LoanFrequency, LoanItem } from '@/types/finance';

interface DbLoanRow {
  id: number;
  name: string;
  outstanding: number;
  emi_amount: number;
  interest_rate_bps: number;
  interest_period: LoanFrequency;
  repayment_frequency: LoanFrequency;
  due_day: number;
  paid_installments: number;
  total_installments: number;
  is_current_period_paid: number;
}

function mapLoan(row: DbLoanRow): LoanItem {
  return {
    id: String(row.id),
    name: row.name,
    outstanding: row.outstanding,
    emiAmount: row.emi_amount,
    interestRate: row.interest_rate_bps / 100,
    interestPeriod: row.interest_period,
    repaymentFrequency: row.repayment_frequency,
    dueDay: row.due_day,
    paidInstallments: row.paid_installments,
    totalInstallments: row.total_installments,
    isCurrentPeriodPaid: row.is_current_period_paid === 1,
  };
}

export async function listLoansDb(userId: number): Promise<LoanItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbLoanRow>(
    'SELECT * FROM loans WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  return rows.map(mapLoan);
}

export async function createLoanDb(
  userId: number,
  input: Omit<LoanItem, 'id'>
): Promise<LoanItem> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO loans (
         public_id, user_id, name, outstanding, emi_amount, interest_rate_bps,
         interest_period, repayment_frequency, due_day, paid_installments,
         total_installments, is_current_period_paid, is_archived, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
      [
        publicId,
        userId,
        input.name,
        input.outstanding,
        input.emiAmount,
        Math.round(input.interestRate * 100),
        input.interestPeriod,
        input.repaymentFrequency,
        input.dueDay,
        input.paidInstallments,
        input.totalInstallments,
        input.isCurrentPeriodPaid ? 1 : 0,
        now,
        now,
      ]
    );
    return { ...input, id: String(res.lastInsertRowId) };
  });
}

export async function updateLoanDb(
  userId: number,
  loanId: number,
  input: Omit<LoanItem, 'id'>
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE loans
     SET name = ?, outstanding = ?, emi_amount = ?, interest_rate_bps = ?,
         interest_period = ?, repayment_frequency = ?, due_day = ?,
         paid_installments = ?, total_installments = ?, is_current_period_paid = ?, updated_at = ?
     WHERE id = ? AND user_id = ?;`,
    [
      input.name,
      input.outstanding,
      input.emiAmount,
      Math.round(input.interestRate * 100),
      input.interestPeriod,
      input.repaymentFrequency,
      input.dueDay,
      input.paidInstallments,
      input.totalInstallments,
      input.isCurrentPeriodPaid ? 1 : 0,
      Date.now(),
      loanId,
      userId,
    ]
  );
}

export async function archiveLoanDb(
  userId: number,
  loanId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE loans SET is_archived = 1, updated_at = ? WHERE id = ? AND user_id = ?;',
    [Date.now(), loanId, userId]
  );
}

export async function recordLoanPaymentDb(
  userId: number,
  loanId: number,
  amount: number,
  paidDate: string,
  accountId?: number,
  note?: string
): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    let paymentId = 0;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const res = await txn.runAsync(
        `INSERT INTO loan_payments (public_id, loan_id, account_id, amount, paid_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [publicId, loanId, accountId ?? null, amount, paidDate, note ?? null, now]
      );
      paymentId = res.lastInsertRowId;

      await txn.runAsync(
        `UPDATE loans
         SET outstanding = MAX(0, outstanding - ?),
             paid_installments = MIN(total_installments, paid_installments + 1),
             is_current_period_paid = 1,
             updated_at = ?
         WHERE id = ? AND user_id = ?;`,
        [amount, now, loanId, userId]
      );
    });
    return paymentId;
  });
}
