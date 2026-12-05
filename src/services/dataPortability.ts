import * as Crypto from 'expo-crypto';
import type { SQLiteBindValue } from 'expo-sqlite';

import { getDb, type DbUser } from '@/db';
import type { ActivityTransaction } from '@/types/finance';
import type { PlutoBackupPayload } from '@/types/sync';

const BACKUP_FORMAT = 'PLUTO_ENC_V1';

/** Converts a Uint8Array to a base64 string without Node Buffer. */
function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  }
  return btoa(chunks.join(''));
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Derives a 32-byte keystream block for counter `blockIndex` via SHA-256. */
async function deriveKeyBlock(
  passphrase: string,
  saltHex: string,
  blockIndex: number
): Promise<Uint8Array> {
  const digestHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${passphrase}:${saltHex}:${blockIndex}`
  );
  return hexToBytes(digestHex);
}

/** Applies a SHA-256 CTR keystream over `input` bytes. */
async function applyKeystream(
  input: Uint8Array,
  passphrase: string,
  saltHex: string
): Promise<Uint8Array> {
  const output = new Uint8Array(input.length);
  const blockCount = Math.ceil(input.length / 32);

  for (let b = 0; b < blockCount; b++) {
    const keyBlock = await deriveKeyBlock(passphrase, saltHex, b);
    const start = b * 32;
    const end = Math.min(start + 32, input.length);
    for (let i = start; i < end; i++) {
      output[i] = input[i] ^ keyBlock[i - start];
    }
  }
  return output;
}

/** Exports all user-scoped SQLite tables into a portable JSON snapshot. */
export async function exportUserSnapshot(
  user: DbUser
): Promise<PlutoBackupPayload> {
  const db = await getDb();
  const uid = user.id;

  const [
    bank_accounts,
    credit_cards,
    categories,
    budgets,
    holdings,
    holding_transactions,
    goals,
    loans,
    loan_payments,
    lending_friends,
    split_entries,
    lending_groups,
    lending_group_members,
    group_expenses,
    group_expense_shares,
    transactions,
    attachments,
  ] = await Promise.all([
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM bank_accounts WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM credit_cards WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM categories WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM budgets WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM holdings WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      `SELECT ht.* FROM holding_transactions ht
       JOIN holdings h ON h.id = ht.holding_id
       WHERE h.user_id = ?;`,
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM goals WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM loans WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      `SELECT lp.* FROM loan_payments lp
       JOIN loans l ON l.id = lp.loan_id
       WHERE l.user_id = ?;`,
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM lending_friends WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      `SELECT se.* FROM split_entries se
       JOIN lending_friends lf ON lf.id = se.friend_id
       WHERE lf.user_id = ?;`,
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM lending_groups WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      `SELECT lgm.* FROM lending_group_members lgm
       JOIN lending_groups lg ON lg.id = lgm.group_id
       WHERE lg.user_id = ?;`,
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      `SELECT ge.* FROM group_expenses ge
       JOIN lending_groups lg ON lg.id = ge.group_id
       WHERE lg.user_id = ?;`,
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      `SELECT ges.* FROM group_expense_shares ges
       JOIN group_expenses ge ON ge.id = ges.expense_id
       JOIN lending_groups lg ON lg.id = ge.group_id
       WHERE lg.user_id = ?;`,
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM transactions WHERE user_id = ?;',
      [uid]
    ),
    db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM attachments WHERE user_id = ?;',
      [uid]
    ),
  ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    user: {
      public_id: user.public_id,
      name: user.name,
      email: user.email,
      username: user.username,
      phone: user.phone,
    },
    tables: {
      bank_accounts,
      credit_cards,
      categories,
      budgets,
      holdings,
      holding_transactions,
      goals,
      loans,
      loan_payments,
      lending_friends,
      split_entries,
      lending_groups,
      lending_group_members,
      group_expenses,
      group_expense_shares,
      transactions,
      attachments,
    },
  };
}

function remapId(
  map: Map<number, number>,
  oldId: unknown
): number | null {
  if (typeof oldId !== 'number') return null;
  return map.get(oldId) ?? null;
}

function val(v: unknown): SQLiteBindValue {
  if (v === undefined) return null;
  return v as SQLiteBindValue;
}

/**
 * Atomically replaces the active user's local SQLite ledger with a decrypted
 * backup snapshot, remapping auto-increment IDs to preserve foreign keys.
 */
export async function restoreUserSnapshot(
  userId: number,
  payload: PlutoBackupPayload
): Promise<void> {
  const db = await getDb();
  const t = payload.tables;

  await db.withExclusiveTransactionAsync(async (txn) => {
    // Delete user-owned root tables; ON DELETE CASCADE clears child rows.
    await txn.runAsync('DELETE FROM attachments WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM transactions WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM lending_groups WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM lending_friends WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM loans WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM goals WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM holdings WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM budgets WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM categories WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM credit_cards WHERE user_id = ?;', [userId]);
    await txn.runAsync('DELETE FROM bank_accounts WHERE user_id = ?;', [userId]);

    const accountMap = new Map<number, number>();
    for (const r of t.bank_accounts ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO bank_accounts
         (public_id, user_id, name, kind, is_primary, balance, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          val(r.name),
          val(r.kind),
          val(r.is_primary),
          val(r.balance),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') accountMap.set(r.id, res.lastInsertRowId);
    }

    const cardMap = new Map<number, number>();
    for (const r of t.credit_cards ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO credit_cards
         (public_id, user_id, linked_account_id, name, network, outstanding, credit_limit, billing_day, due_day, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          remapId(accountMap, r.linked_account_id),
          val(r.name),
          val(r.network),
          val(r.outstanding),
          val(r.credit_limit),
          val(r.billing_day),
          val(r.due_day),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') cardMap.set(r.id, res.lastInsertRowId);
    }

    const categoryMap = new Map<number, number>();
    for (const r of t.categories ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO categories
         (public_id, user_id, name, type, emoji, color, group_name, sort_order, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          val(r.name),
          val(r.type),
          val(r.emoji),
          val(r.color),
          val(r.group_name),
          val(r.sort_order),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') categoryMap.set(r.id, res.lastInsertRowId);
    }

    const budgetMap = new Map<number, number>();
    for (const r of t.budgets ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO budgets
         (public_id, user_id, category_id, name, recurrence, start_date, end_date, spent_amount, limit_amount, rollover_enabled, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          remapId(categoryMap, r.category_id),
          val(r.name),
          val(r.recurrence),
          val(r.start_date),
          val(r.end_date),
          val(r.spent_amount),
          val(r.limit_amount),
          val(r.rollover_enabled),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') budgetMap.set(r.id, res.lastInsertRowId);
    }

    const holdingMap = new Map<number, number>();
    for (const r of t.holdings ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO holdings
         (public_id, user_id, name, category, invested, is_sip, sip_amount, sip_status, sip_frequency, next_sip_date, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          val(r.name),
          val(r.category),
          val(r.invested),
          val(r.is_sip),
          val(r.sip_amount),
          val(r.sip_status),
          val(r.sip_frequency),
          val(r.next_sip_date),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') holdingMap.set(r.id, res.lastInsertRowId);
    }

    for (const r of t.holding_transactions ?? []) {
      const holdingId = remapId(holdingMap, r.holding_id);
      if (!holdingId) continue;
      await txn.runAsync(
        `INSERT INTO holding_transactions
         (public_id, holding_id, tx_type, amount, account_id, tx_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          holdingId,
          val(r.tx_type),
          val(r.amount),
          remapId(accountMap, r.account_id),
          val(r.tx_date),
          val(r.note),
          val(r.created_at),
        ]
      );
    }

    for (const r of t.goals ?? []) {
      await txn.runAsync(
        `INSERT INTO goals
         (public_id, user_id, linked_account_id, linked_holding_id, name, where_saving, saved_amount, target_amount, monthly_pace, target_date, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          remapId(accountMap, r.linked_account_id),
          remapId(holdingMap, r.linked_holding_id),
          val(r.name),
          val(r.where_saving),
          val(r.saved_amount),
          val(r.target_amount),
          val(r.monthly_pace),
          val(r.target_date),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
    }

    const loanMap = new Map<number, number>();
    for (const r of t.loans ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO loans
         (public_id, user_id, linked_account_id, name, outstanding, emi_amount, interest_rate_bps, interest_period, repayment_frequency, due_day, paid_installments, total_installments, is_current_period_paid, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          remapId(accountMap, r.linked_account_id),
          val(r.name),
          val(r.outstanding),
          val(r.emi_amount),
          val(r.interest_rate_bps),
          val(r.interest_period),
          val(r.repayment_frequency),
          val(r.due_day),
          val(r.paid_installments),
          val(r.total_installments),
          val(r.is_current_period_paid),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') loanMap.set(r.id, res.lastInsertRowId);
    }

    for (const r of t.loan_payments ?? []) {
      const loanId = remapId(loanMap, r.loan_id);
      if (!loanId) continue;
      await txn.runAsync(
        `INSERT INTO loan_payments
         (public_id, loan_id, account_id, amount, paid_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          loanId,
          remapId(accountMap, r.account_id),
          val(r.amount),
          val(r.paid_date),
          val(r.note),
          val(r.created_at),
        ]
      );
    }

    const friendMap = new Map<number, number>();
    for (const r of t.lending_friends ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO lending_friends
         (public_id, user_id, name, balance, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          val(r.name),
          val(r.balance),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') friendMap.set(r.id, res.lastInsertRowId);
    }

    for (const r of t.split_entries ?? []) {
      const friendId = remapId(friendMap, r.friend_id);
      if (!friendId) continue;
      await txn.runAsync(
        `INSERT INTO split_entries
         (public_id, friend_id, category_id, title, direction, amount, your_share, account_id, tx_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          friendId,
          remapId(categoryMap, r.category_id),
          val(r.title),
          val(r.direction),
          val(r.amount),
          val(r.your_share),
          remapId(accountMap, r.account_id),
          val(r.tx_date),
          val(r.note),
          val(r.created_at),
        ]
      );
    }

    const groupMap = new Map<number, number>();
    for (const r of t.lending_groups ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO lending_groups
         (public_id, user_id, name, initials, total_spent, balance, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          val(r.name),
          val(r.initials),
          val(r.total_spent),
          val(r.balance),
          val(r.is_archived),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') groupMap.set(r.id, res.lastInsertRowId);
    }

    for (const r of t.lending_group_members ?? []) {
      const groupId = remapId(groupMap, r.group_id);
      const friendId = remapId(friendMap, r.friend_id);
      if (!groupId || !friendId) continue;
      await txn.runAsync(
        `INSERT INTO lending_group_members (group_id, friend_id, balance)
         VALUES (?, ?, ?);`,
        [groupId, friendId, val(r.balance)]
      );
    }

    const groupExpenseMap = new Map<number, number>();
    for (const r of t.group_expenses ?? []) {
      const groupId = remapId(groupMap, r.group_id);
      if (!groupId) continue;
      const res = await txn.runAsync(
        `INSERT INTO group_expenses
         (public_id, group_id, category_id, title, paid_by_friend_id, total_paid, your_share, your_impact, involved, tx_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          groupId,
          remapId(categoryMap, r.category_id),
          val(r.title),
          remapId(friendMap, r.paid_by_friend_id),
          val(r.total_paid),
          val(r.your_share),
          val(r.your_impact),
          val(r.involved),
          val(r.tx_date),
          val(r.note),
          val(r.created_at),
        ]
      );
      if (typeof r.id === 'number') {
        groupExpenseMap.set(r.id, res.lastInsertRowId);
      }
    }

    for (const r of t.group_expense_shares ?? []) {
      const expenseId = remapId(groupExpenseMap, r.expense_id);
      if (!expenseId) continue;
      await txn.runAsync(
        `INSERT INTO group_expense_shares (expense_id, friend_id, is_you, amount)
         VALUES (?, ?, ?, ?);`,
        [expenseId, remapId(friendMap, r.friend_id), val(r.is_you), val(r.amount)]
      );
    }

    const txMap = new Map<number, number>();
    for (const r of t.transactions ?? []) {
      const res = await txn.runAsync(
        `INSERT INTO transactions
         (public_id, user_id, kind, direction, amount, personal_share, category_id, title, note, account_id, to_account_id, credit_card_id, budget_id, source_type, source_id, tx_date, metadata_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          val(r.kind),
          val(r.direction),
          val(r.amount),
          val(r.personal_share),
          remapId(categoryMap, r.category_id),
          val(r.title),
          val(r.note),
          remapId(accountMap, r.account_id),
          remapId(accountMap, r.to_account_id),
          remapId(cardMap, r.credit_card_id),
          remapId(budgetMap, r.budget_id),
          val(r.source_type),
          val(r.source_id),
          val(r.tx_date),
          val(r.metadata_json),
          val(r.created_at),
          val(r.updated_at),
        ]
      );
      if (typeof r.id === 'number') txMap.set(r.id, res.lastInsertRowId);
    }

    for (const r of t.attachments ?? []) {
      const txId = remapId(txMap, r.transaction_id);
      const geId = remapId(groupExpenseMap, r.group_expense_id);
      if (!txId && !geId) continue;
      await txn.runAsync(
        `INSERT INTO attachments
         (public_id, user_id, transaction_id, group_expense_id, file_name, local_uri, mime_type, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          val(r.public_id),
          userId,
          txId,
          geId,
          val(r.file_name),
          val(r.local_uri),
          val(r.mime_type),
          val(r.created_at),
        ]
      );
    }
  });
}

/** Encrypts a backup snapshot with a user passphrase and integrity tag. */
export async function encryptBackupPayload(
  payload: PlutoBackupPayload,
  passphrase: string
): Promise<string> {
  if (passphrase.trim().length < 4) {
    throw new Error('Passphrase must be at least 4 characters');
  }

  const saltBytes = Crypto.getRandomBytes(16);
  const saltHex = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const json = JSON.stringify(payload);
  const plainBytes = new TextEncoder().encode(json);
  const cipherBytes = await applyKeystream(plainBytes, passphrase, saltHex);
  const cipherB64 = bytesToBase64(cipherBytes);

  const mac = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${passphrase}:${saltHex}:${cipherB64}`
  );

  return JSON.stringify({
    format: BACKUP_FORMAT,
    salt: saltHex,
    mac,
    data: cipherB64,
  });
}

/** Decrypts and validates a passphrase-encrypted Pluto backup string. */
export async function decryptBackupPayload(
  rawText: string,
  passphrase: string
): Promise<PlutoBackupPayload> {
  let envelope: { format?: string; salt?: string; mac?: string; data?: string };
  try {
    envelope = JSON.parse(rawText.trim());
  } catch {
    throw new Error('Invalid backup format');
  }

  if (
    envelope.format !== BACKUP_FORMAT ||
    !envelope.salt ||
    !envelope.mac ||
    !envelope.data
  ) {
    throw new Error('Unsupported or corrupted backup file');
  }

  const expectedMac = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${passphrase}:${envelope.salt}:${envelope.data}`
  );

  if (expectedMac !== envelope.mac) {
    throw new Error('Incorrect passphrase or tampered backup');
  }

  const cipherBytes = base64ToBytes(envelope.data);
  const plainBytes = await applyKeystream(cipherBytes, passphrase, envelope.salt);
  const json = new TextDecoder().decode(plainBytes);
  const parsed = JSON.parse(json) as PlutoBackupPayload;

  if (parsed.version !== 1 || !parsed.tables) {
    throw new Error('Invalid backup payload version');
  }

  return parsed;
}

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
