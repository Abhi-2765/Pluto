import { getDb, withUniquePublicId } from '@/db/client';
import type { CardNetwork, CreditCardItem } from '@/types/finance';

interface DbCreditCardRow {
  id: number;
  name: string;
  network: CardNetwork;
  outstanding: number;
  credit_limit: number;
  due_day: number;
  billing_day: number;
}

function mapCard(row: DbCreditCardRow): CreditCardItem {
  return {
    id: String(row.id),
    name: row.name,
    network: row.network,
    last4: '••••',
    outstanding: row.outstanding,
    limit: row.credit_limit,
    dueDay: row.due_day,
    billingDay: row.billing_day,
  };
}

export async function listCreditCardsDb(
  userId: number
): Promise<CreditCardItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbCreditCardRow>(
    'SELECT * FROM credit_cards WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  return rows.map(mapCard);
}

export async function createCreditCardDb(
  userId: number,
  input: Omit<CreditCardItem, 'id' | 'last4'>
): Promise<CreditCardItem> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO credit_cards (
         public_id, user_id, name, network, outstanding, credit_limit,
         billing_day, due_day, is_archived, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
      [
        publicId,
        userId,
        input.name,
        input.network,
        input.outstanding,
        input.limit,
        input.billingDay,
        input.dueDay,
        now,
        now,
      ]
    );
    return {
      ...input,
      id: String(res.lastInsertRowId),
      last4: '••••',
    };
  });
}

export async function updateCreditCardDb(
  userId: number,
  cardId: number,
  input: Omit<CreditCardItem, 'id' | 'last4'>
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE credit_cards
     SET name = ?, network = ?, outstanding = ?, credit_limit = ?,
         billing_day = ?, due_day = ?, updated_at = ?
     WHERE id = ? AND user_id = ?;`,
    [
      input.name,
      input.network,
      input.outstanding,
      input.limit,
      input.billingDay,
      input.dueDay,
      Date.now(),
      cardId,
      userId,
    ]
  );
}

export async function archiveCreditCardDb(
  userId: number,
  cardId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE credit_cards SET is_archived = 1, updated_at = ? WHERE id = ? AND user_id = ?;',
    [Date.now(), cardId, userId]
  );
}

export async function adjustCardOutstandingDb(
  userId: number,
  cardId: number,
  delta: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE credit_cards
     SET outstanding = MAX(0, ROUND(outstanding + ?, 2)), updated_at = ?
     WHERE id = ? AND user_id = ?;`,
    [delta, Date.now(), cardId, userId]
  );
}
