import { getDb, withUniquePublicId } from '@/db/client';
import type { BankAccount } from '@/types/finance';

interface DbBankAccountRow {
  id: number;
  public_id: string;
  user_id: number;
  name: string;
  kind: string;
  is_primary: number;
  balance: number;
  sort_order: number;
  is_archived: number;
}

function mapAccount(row: DbBankAccountRow): BankAccount {
  return {
    id: String(row.id),
    name: row.name,
    kind: row.kind,
    balance: row.balance,
    isPrimary: row.is_primary === 1,
  };
}

export async function listBankAccountsDb(userId: number): Promise<BankAccount[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbBankAccountRow>(
    `SELECT * FROM bank_accounts
     WHERE user_id = ? AND is_archived = 0
     ORDER BY sort_order ASC, is_primary DESC, id DESC;`,
    [userId]
  );
  return rows.map(mapAccount);
}

/** @deprecated Use `listBankAccountsDb` instead. */
export const listBankAccounts = listBankAccountsDb;

export async function createBankAccountDb(
  userId: number,
  input: { name: string; kind: string; balance: number; isPrimary?: boolean }
): Promise<BankAccount> {
  const db = await getDb();
  const now = Date.now();
  const isPrimary = input.isPrimary ? 1 : 0;

  return withUniquePublicId(async (publicId) => {
    let insertedId = 0;
    await db.withExclusiveTransactionAsync(async (txn) => {
      if (isPrimary === 1) {
        await txn.runAsync(
          'UPDATE bank_accounts SET is_primary = 0, updated_at = ? WHERE user_id = ?;',
          [now, userId]
        );
      }
      const minRow = await txn.getFirstAsync<{ next_order: number }>(
        `SELECT COALESCE(MIN(sort_order), 1) - 1 AS next_order
         FROM bank_accounts
         WHERE user_id = ? AND is_archived = 0;`,
        [userId]
      );
      const nextOrder = minRow?.next_order ?? 0;

      const res = await txn.runAsync(
        `INSERT INTO bank_accounts (public_id, user_id, name, kind, is_primary, balance, sort_order, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
        [publicId, userId, input.name, input.kind, isPrimary, input.balance, nextOrder, now, now]
      );
      insertedId = res.lastInsertRowId;
    });
    return {
      id: String(insertedId),
      name: input.name,
      kind: input.kind,
      balance: input.balance,
      isPrimary: isPrimary === 1,
    };
  });
}

export async function updateBankAccountDb(
  userId: number,
  accountId: number,
  input: { name: string; kind: string; balance: number; isPrimary?: boolean }
): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  const isPrimary = input.isPrimary ? 1 : 0;
  await db.withExclusiveTransactionAsync(async (txn) => {
    if (isPrimary === 1) {
      await txn.runAsync(
        'UPDATE bank_accounts SET is_primary = 0, updated_at = ? WHERE user_id = ? AND id != ?;',
        [now, userId, accountId]
      );
    }
    await txn.runAsync(
      `UPDATE bank_accounts
       SET name = ?, kind = ?, balance = ?, is_primary = ?, updated_at = ?
       WHERE id = ? AND user_id = ?;`,
      [input.name, input.kind, input.balance, isPrimary, now, accountId, userId]
    );
  });
}

export async function archiveBankAccountDb(
  userId: number,
  accountId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE bank_accounts
     SET is_archived = 1, is_primary = 0, updated_at = ?
     WHERE id = ? AND user_id = ?;`,
    [Date.now(), accountId, userId]
  );
}

export async function adjustBankBalanceDb(
  accountId: number,
  delta: number
): Promise<void> {
  if (!delta) return;
  const db = await getDb();
  await db.runAsync(
    `UPDATE bank_accounts
     SET balance = ROUND(balance + ?, 2), updated_at = ?
     WHERE id = ?;`,
    [delta, Date.now(), accountId]
  );
}

export async function reorderBankAccountsDb(
  userId: number,
  orderedIds: number[]
): Promise<void> {
  if (orderedIds.length === 0) return;
  const db = await getDb();
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await txn.runAsync(
        `UPDATE bank_accounts
         SET sort_order = ?, updated_at = ?
         WHERE id = ? AND user_id = ?;`,
        [i, now, orderedIds[i], userId]
      );
    }
  });
}
