import { getDb, withUniquePublicId } from '@/db/client';
import type {
  ActivityTransaction,
  TransactionKind,
  TransactionTone,
} from '@/types/finance';
import { toDateKey } from '@/utils/ledger';

export interface TxMetadata {
  meta?: string;
  emoji?: string;
  categoryName?: string;
  categoryColor?: string;
  badge?: string;
  tone?: TransactionTone;
  showSign?: boolean;
  sourceRef?: string;
}

interface DbTxRow {
  id: number;
  public_id: string;
  user_id: number;
  kind: TransactionKind;
  direction: 'outflow' | 'inflow' | 'transfer';
  amount: number;
  personal_share: number | null;
  category_id: number | null;
  title: string;
  note: string | null;
  account_id: number | null;
  to_account_id: number | null;
  credit_card_id: number | null;
  budget_id: number | null;
  source_type: string;
  source_id: number | null;
  tx_date: string;
  metadata_json: string | null;
  cat_name: string | null;
  cat_emoji: string | null;
  cat_color: string | null;
}

function parseMeta(raw: string | null): TxMetadata {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as TxMetadata;
  } catch {
    return {};
  }
}

function mapRowToActivityTx(row: DbTxRow): ActivityTransaction {
  const m = parseMeta(row.metadata_json);
  const signedAmount = row.direction === 'outflow' ? -row.amount : row.amount;
  const defaultTone: TransactionTone =
    row.kind === 'investment'
      ? 'investment'
      : row.kind === 'transfer'
        ? 'transfer'
        : row.direction === 'inflow'
          ? 'income'
          : 'expense';

  return {
    id: String(row.id),
    title: row.title,
    meta: m.meta ?? '',
    amount: signedAmount,
    tone: m.tone ?? defaultTone,
    showSign: m.showSign ?? row.direction === 'inflow',
    emoji: m.emoji ?? row.cat_emoji ?? undefined,
    categoryId: row.category_id ? String(row.category_id) : undefined,
    categoryName: m.categoryName ?? row.cat_name ?? undefined,
    categoryColor: m.categoryColor ?? row.cat_color ?? undefined,
    note: row.note ?? undefined,
    personalShare: row.personal_share ?? undefined,
    dateKey: row.tx_date,
    sourceRef: m.sourceRef,
    badge: m.badge,
    kind: row.kind,
    accountId: row.account_id ? String(row.account_id) : undefined,
  };
}

export async function listTransactionsDb(
  userId: number
): Promise<ActivityTransaction[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbTxRow>(
    `SELECT t.*, c.name AS cat_name, c.emoji AS cat_emoji, c.color AS cat_color
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.user_id = ?
     ORDER BY t.tx_date DESC, t.id DESC;`,
    [userId]
  );
  return rows.map(mapRowToActivityTx);
}

function parseSource(
  sourceRef?: string,
  fallbackId?: string
): {
  sourceType: string;
  sourceId: number | null;
} {
  if (sourceRef) {
    const parts = sourceRef.split(':');
    const lastNum = Number(parts[parts.length - 1]);
    return {
      sourceType: sourceRef,
      sourceId: Number.isFinite(lastNum) && lastNum > 0 ? lastNum : null,
    };
  }
  if (fallbackId && !/^\d+$/.test(fallbackId)) {
    return { sourceType: fallbackId, sourceId: null };
  }
  return { sourceType: 'manual', sourceId: null };
}

export async function upsertTransactionDb(
  userId: number,
  tx: ActivityTransaction,
  extras?: {
    toAccountId?: number;
    creditCardId?: number;
    budgetId?: number;
  }
): Promise<ActivityTransaction> {
  const db = await getDb();
  const now = Date.now();
  const kind: TransactionKind = tx.kind ?? 'expense';
  const direction: 'outflow' | 'inflow' | 'transfer' =
    kind === 'transfer'
      ? 'transfer'
      : tx.amount < 0
        ? 'outflow'
        : 'inflow';
  const absAmount = Math.round(Math.abs(tx.amount) * 100) / 100;
  if (absAmount <= 0) {
    return tx;
  }
  const numericCatId =
    tx.categoryId && /^\d+$/.test(tx.categoryId)
      ? Number(tx.categoryId)
      : null;
  const numericAccId =
    tx.accountId && /^\d+$/.test(tx.accountId) ? Number(tx.accountId) : null;
  const { sourceType, sourceId } = parseSource(tx.sourceRef, tx.id);

  const metaJson = JSON.stringify({
    meta: tx.meta,
    emoji: tx.emoji,
    categoryName: tx.categoryName,
    categoryColor: tx.categoryColor,
    badge: tx.badge,
    tone: tx.tone,
    showSign: tx.showSign,
    sourceRef: tx.sourceRef,
  } satisfies TxMetadata);

  const txDate = tx.dateKey ?? toDateKey(new Date());

  const existing =
    tx.id && /^\d+$/.test(tx.id)
      ? await db.getFirstAsync<{ id: number }>(
          'SELECT id FROM transactions WHERE user_id = ? AND id = ? LIMIT 1;',
          [userId, Number(tx.id)]
        )
      : sourceType !== 'manual'
        ? await db.getFirstAsync<{ id: number }>(
            'SELECT id FROM transactions WHERE user_id = ? AND source_type = ? LIMIT 1;',
            [userId, sourceType]
          )
        : null;

  if (existing) {
    await db.runAsync(
      `UPDATE transactions
       SET kind = ?, direction = ?, amount = ?, personal_share = ?, category_id = ?,
           title = ?, note = ?, account_id = ?, to_account_id = ?, credit_card_id = ?,
           budget_id = ?, tx_date = ?, metadata_json = ?, updated_at = ?
       WHERE id = ?;`,
      [
        kind,
        direction,
        absAmount,
        tx.personalShare ?? null,
        numericCatId,
        tx.title,
        tx.note ?? null,
        numericAccId,
        extras?.toAccountId ?? null,
        extras?.creditCardId ?? null,
        extras?.budgetId ?? null,
        txDate,
        metaJson,
        now,
        existing.id,
      ]
    );
    return { ...tx, id: String(existing.id), dateKey: txDate };
  }

  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO transactions (
         public_id, user_id, kind, direction, amount, personal_share, category_id,
         title, note, account_id, to_account_id, credit_card_id, budget_id,
         source_type, source_id, tx_date, metadata_json, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        publicId,
        userId,
        kind,
        direction,
        absAmount,
        tx.personalShare ?? null,
        numericCatId,
        tx.title,
        tx.note ?? null,
        numericAccId,
        extras?.toAccountId ?? null,
        extras?.creditCardId ?? null,
        extras?.budgetId ?? null,
        sourceType,
        sourceId,
        txDate,
        metaJson,
        now,
        now,
      ]
    );
    return { ...tx, id: String(res.lastInsertRowId), dateKey: txDate };
  });
}

export async function renameAccountInTransactionsDb(
  userId: number,
  accountId: number,
  oldName: string,
  newName: string
): Promise<void> {
  if (!oldName || oldName === newName) return;
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    metadata_json: string | null;
  }>(
    `SELECT id, title, metadata_json
     FROM transactions
     WHERE user_id = ? AND (account_id = ? OR to_account_id = ?);`,
    [userId, accountId, accountId]
  );
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const row of rows) {
      let nextTitle = row.title;
      if (row.title.includes(oldName)) {
        nextTitle = row.title.split(oldName).join(newName);
      }
      let nextMetaJson = row.metadata_json;
      if (row.metadata_json) {
        try {
          const parsed = JSON.parse(row.metadata_json) as TxMetadata;
          if (parsed.meta && parsed.meta.includes(oldName)) {
            parsed.meta = parsed.meta.split(oldName).join(newName);
            nextMetaJson = JSON.stringify(parsed);
          }
        } catch {
          // ignore malformed metadata_json
        }
      }
      if (nextTitle !== row.title || nextMetaJson !== row.metadata_json) {
        await txn.runAsync(
          'UPDATE transactions SET title = ?, metadata_json = ?, updated_at = ? WHERE id = ?;',
          [nextTitle, nextMetaJson, now, row.id]
        );
      }
    }
  });
}

export async function removeTransactionBySourceDb(
  userId: number,
  sourceRef: string
): Promise<void> {
  const db = await getDb();
  if (/^\d+$/.test(sourceRef)) {
    await db.runAsync(
      'DELETE FROM transactions WHERE user_id = ? AND (source_type = ? OR id = ?);',
      [userId, sourceRef, Number(sourceRef)]
    );
    return;
  }
  await db.runAsync(
    'DELETE FROM transactions WHERE user_id = ? AND source_type = ?;',
    [userId, sourceRef]
  );
}
