import { getDb, withUniquePublicId } from '@/db/client';
import { generatePublicId } from '@/db/publicId';
import type {
  HoldingTransaction,
  HoldingTxType,
  InvestmentCategory,
  InvestmentItem,
  SipStatus,
} from '@/types/finance';

interface DbHoldingRow {
  id: number;
  name: string;
  category: InvestmentCategory;
  invested: number;
  is_sip: number;
  sip_amount: number | null;
  sip_status: SipStatus | null;
  sip_frequency: 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly' | null;
  next_sip_date: string | null;
}

interface DbHoldingTxRow {
  id: number;
  holding_id: number;
  tx_type: HoldingTxType;
  amount: number;
  account_id: number | null;
  tx_date: string;
  note: string | null;
}

export async function listHoldingsDb(
  userId: number
): Promise<InvestmentItem[]> {
  const db = await getDb();
  const holdings = await db.getAllAsync<DbHoldingRow>(
    'SELECT * FROM holdings WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  if (holdings.length === 0) return [];

  const txs = await db.getAllAsync<DbHoldingTxRow>(
    `SELECT ht.* FROM holding_transactions ht
     JOIN holdings h ON h.id = ht.holding_id
     WHERE h.user_id = ? AND h.is_archived = 0
     ORDER BY ht.tx_date DESC, ht.id DESC;`,
    [userId]
  );

  const txMap = new Map<number, HoldingTransaction[]>();
  for (const row of txs) {
    const list = txMap.get(row.holding_id) ?? [];
    list.push({
      id: String(row.id),
      dateLabel: row.tx_date,
      type: row.tx_type,
      amount: row.amount,
      accountId: row.account_id ? String(row.account_id) : undefined,
      note: row.note ?? undefined,
    });
    txMap.set(row.holding_id, list);
  }

  return holdings.map((h) => ({
    id: String(h.id),
    name: h.name,
    category: h.category,
    invested: h.invested,
    isSip: h.is_sip === 1,
    sipAmount: h.sip_amount ?? undefined,
    sipStatus: h.sip_status ?? undefined,
    sipFrequency: h.sip_frequency ?? undefined,
    nextSipLabel: h.next_sip_date ?? undefined,
    transactions: txMap.get(h.id) ?? [],
  }));
}

export async function createHoldingDb(
  userId: number,
  input: Omit<InvestmentItem, 'id' | 'transactions'>,
  initialTx?: Omit<HoldingTransaction, 'id'>
): Promise<InvestmentItem> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (holdingPubId) => {
    let holdingId = 0;
    let initialTxId: number | null = null;
    let txPubId = initialTx ? generatePublicId() : '';
    while (txPubId === holdingPubId) {
      txPubId = generatePublicId();
    }

    await db.withExclusiveTransactionAsync(async (txn) => {
      const hRes = await txn.runAsync(
        `INSERT INTO holdings (
           public_id, user_id, name, category, invested, is_sip,
           sip_amount, sip_status, sip_frequency, next_sip_date, is_archived, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
        [
          holdingPubId,
          userId,
          input.name,
          input.category,
          input.invested,
          input.isSip ? 1 : 0,
          input.sipAmount ?? null,
          input.sipStatus ?? null,
          input.sipFrequency ?? null,
          input.nextSipLabel ?? null,
          now,
          now,
        ]
      );
      holdingId = hRes.lastInsertRowId;

      if (initialTx && initialTx.amount > 0) {
        const txRes = await txn.runAsync(
          `INSERT INTO holding_transactions (
             public_id, holding_id, tx_type, amount, account_id, tx_date, note, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            txPubId,
            holdingId,
            initialTx.type,
            initialTx.amount,
            initialTx.accountId && /^\d+$/.test(initialTx.accountId)
              ? Number(initialTx.accountId)
              : null,
            initialTx.dateLabel,
            initialTx.note ?? null,
            now,
          ]
        );
        initialTxId = txRes.lastInsertRowId;
      }
    });

    return {
      ...input,
      id: String(holdingId),
      transactions:
        initialTx && initialTxId !== null
          ? [{ ...initialTx, id: String(initialTxId) }]
          : [],
    };
  });
}

export async function updateHoldingMetaDb(
  userId: number,
  holdingId: number,
  patch: Partial<{
    name: string;
    category: InvestmentItem['category'];
    invested: number;
    isSip: boolean;
    sipAmount: number | null;
    sipStatus: SipStatus | null;
    sipFrequency: InvestmentItem['sipFrequency'] | null;
    nextSipLabel: string | null;
  }>
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<DbHoldingRow>(
    'SELECT * FROM holdings WHERE id = ? AND user_id = ?;',
    [holdingId, userId]
  );
  if (!existing) return;

  await db.runAsync(
    `UPDATE holdings
     SET name = ?, category = ?, invested = ?, is_sip = ?,
         sip_amount = ?, sip_status = ?, sip_frequency = ?, next_sip_date = ?, updated_at = ?
     WHERE id = ? AND user_id = ?;`,
    [
      patch.name ?? existing.name,
      patch.category ?? existing.category,
      patch.invested ?? existing.invested,
      patch.isSip !== undefined ? (patch.isSip ? 1 : 0) : existing.is_sip,
      patch.sipAmount !== undefined ? patch.sipAmount : existing.sip_amount,
      patch.sipStatus !== undefined ? patch.sipStatus : existing.sip_status,
      patch.sipFrequency !== undefined
        ? patch.sipFrequency
        : existing.sip_frequency,
      patch.nextSipLabel !== undefined
        ? patch.nextSipLabel
        : existing.next_sip_date,
      Date.now(),
      holdingId,
      userId,
    ]
  );
}

export async function archiveHoldingDb(
  userId: number,
  holdingId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE holdings SET is_archived = 1, updated_at = ? WHERE id = ? AND user_id = ?;',
    [Date.now(), holdingId, userId]
  );
}

export async function addHoldingTxDb(
  holdingId: number,
  tx: Omit<HoldingTransaction, 'id'>,
  nextInvested: number
): Promise<HoldingTransaction> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    let txId = 0;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const res = await txn.runAsync(
        `INSERT INTO holding_transactions (
           public_id, holding_id, tx_type, amount, account_id, tx_date, note, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          publicId,
          holdingId,
          tx.type,
          tx.amount,
          tx.accountId && /^\d+$/.test(tx.accountId)
            ? Number(tx.accountId)
            : null,
          tx.dateLabel,
          tx.note ?? null,
          now,
        ]
      );
      txId = res.lastInsertRowId;
      await txn.runAsync(
        'UPDATE holdings SET invested = ?, updated_at = ? WHERE id = ?;',
        [nextInvested, now, holdingId]
      );
    });
    return { ...tx, id: String(txId) };
  });
}

export async function updateHoldingTxDb(
  holdingId: number,
  txId: number,
  tx: Omit<HoldingTransaction, 'id'>,
  nextInvested: number
): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `UPDATE holding_transactions
       SET tx_type = ?, amount = ?, account_id = ?, tx_date = ?, note = ?
       WHERE id = ? AND holding_id = ?;`,
      [
        tx.type,
        tx.amount,
        tx.accountId && /^\d+$/.test(tx.accountId) ? Number(tx.accountId) : null,
        tx.dateLabel,
        tx.note ?? null,
        txId,
        holdingId,
      ]
    );
    await txn.runAsync(
      'UPDATE holdings SET invested = ?, updated_at = ? WHERE id = ?;',
      [nextInvested, now, holdingId]
    );
  });
}

export async function deleteHoldingTxDb(
  holdingId: number,
  txId: number,
  nextInvested: number
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      'DELETE FROM holding_transactions WHERE id = ? AND holding_id = ?;',
      [txId, holdingId]
    );
    await txn.runAsync(
      'UPDATE holdings SET invested = ?, updated_at = ? WHERE id = ?;',
      [nextInvested, Date.now(), holdingId]
    );
  });
}
