import * as SQLite from 'expo-sqlite';

import { DEFAULT_CATEGORIES } from '@/data/mockCategories';
import { generatePublicId } from '@/db/publicId';
import { SCHEMA_SQL, SCHEMA_VERSION } from '@/db/schema';

const DB_NAME = 'pluto.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');

  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version;'
  );
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < SCHEMA_VERSION) {
    const needsV4Migration = currentVersion > 0 && currentVersion < 4;
    if (needsV4Migration) {
      await db.execAsync('PRAGMA foreign_keys = OFF;');
    }
    try {
      await db.withExclusiveTransactionAsync(async (txn) => {
        await txn.execAsync(SCHEMA_SQL);
        if (currentVersion > 0 && currentVersion < 3) {
          const cols = await txn.getAllAsync<{ name: string }>(
            'PRAGMA table_info(bank_accounts);'
          );
          const hasSortOrder = cols.some((c) => c.name === 'sort_order');
          if (!hasSortOrder) {
            await txn.execAsync(
              'ALTER TABLE bank_accounts ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;'
            );
          }
        }
        if (needsV4Migration) {
          await migrateLendingToV4(txn);
        }
        await txn.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
      });
    } finally {
      if (needsV4Migration) {
        await db.execAsync('PRAGMA foreign_keys = ON;');
      }
    }
  }

  await portLogOnlyInvestmentTransactions(db);
  await updateCategoryEmojisV2(db);
}

async function migrateLendingToV4(txn: SQLite.SQLiteDatabase): Promise<void> {
  const oldFriendsTable = await txn.getFirstAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='lending_friends';"
  );
  if (!oldFriendsTable) return;

  await txn.execAsync(`
    INSERT OR IGNORE INTO friends (id, public_id, user_id, friend_id, name, is_archived, created_at, updated_at)
    SELECT id, public_id, user_id, NULL, name, is_archived, created_at, updated_at
    FROM lending_friends;

    INSERT OR IGNORE INTO splits_friends (
      id, public_id, user_id, friend_id, category_id, title, paid_by, amount,
      user_share_pct, settled, account_id, tx_date, note, created_at, updated_at
    )
    SELECT
      se.id,
      se.public_id,
      lf.user_id,
      se.friend_id,
      se.category_id,
      se.title,
      CASE WHEN se.direction = 'you_owe' THEN 'friend' ELSE 'user' END,
      se.amount,
      CASE
        WHEN se.direction = 'owed_to_you' THEN 0
        ELSE 100
      END,
      CASE WHEN se.direction = 'settlement' THEN 1 ELSE 0 END,
      se.account_id,
      se.tx_date,
      se.note,
      se.created_at,
      se.created_at
    FROM split_entries se
    JOIN lending_friends lf ON lf.id = se.friend_id;

    INSERT OR IGNORE INTO friends_group (id, public_id, name, initials, is_archived, created_at, updated_at)
    SELECT id, public_id, name, initials, is_archived, created_at, updated_at
    FROM lending_groups;

    INSERT OR IGNORE INTO group_members (group_id, user_id)
    SELECT id, user_id FROM lending_groups;
  `);

  const oldGroupExpCols = await txn.getAllAsync<{ name: string }>(
    'PRAGMA table_info(group_expenses);'
  );
  if (oldGroupExpCols.some((c) => c.name === 'your_share')) {
    await txn.execAsync(`
      CREATE TABLE group_expenses_v4 (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        public_id       TEXT    NOT NULL UNIQUE,
        group_id        INTEGER NOT NULL REFERENCES friends_group(id) ON DELETE CASCADE,
        category_id     INTEGER NULL     REFERENCES categories(id) ON DELETE SET NULL,
        title           TEXT    NOT NULL,
        paid_by_user_id INTEGER NULL     REFERENCES users(id) ON DELETE SET NULL,
        total_paid      INTEGER NOT NULL CHECK(total_paid > 0),
        split_json      TEXT    NOT NULL,
        tx_date         TEXT    NOT NULL,
        note            TEXT    NULL,
        created_at      INTEGER NOT NULL,
        updated_at      INTEGER NOT NULL
      );

      INSERT INTO group_expenses_v4 (
        id, public_id, group_id, category_id, title, paid_by_user_id,
        total_paid, split_json, tx_date, note, created_at, updated_at
      )
      SELECT
        ge.id,
        ge.public_id,
        ge.group_id,
        ge.category_id,
        ge.title,
        CASE WHEN ge.paid_by_friend_id IS NULL THEN lg.user_id ELSE NULL END,
        ge.total_paid,
        '{}',
        ge.tx_date,
        ge.note,
        ge.created_at,
        ge.created_at
      FROM group_expenses ge
      JOIN lending_groups lg ON lg.id = ge.group_id;

      DROP TABLE group_expenses;
      ALTER TABLE group_expenses_v4 RENAME TO group_expenses;
    `);
  }

  await txn.execAsync(`
    DROP TABLE IF EXISTS group_expense_shares;
    DROP TABLE IF EXISTS lending_group_members;
    DROP TABLE IF EXISTS lending_groups;
    DROP TABLE IF EXISTS split_entries;
    DROP TABLE IF EXISTS lending_friends;
  `);
}

async function portLogOnlyInvestmentTransactions(
  db: SQLite.SQLiteDatabase
): Promise<void> {
  const doneRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_meta WHERE key = 'log_only_inv_ported_v1' LIMIT 1;"
  );
  if (doneRow?.value === '1') return;

  const rows = await db.getAllAsync<{
    id: number;
    metadata_json: string | null;
  }>(
    `SELECT id, metadata_json
     FROM transactions
     WHERE account_id IS NULL
       AND (source_type LIKE 'inv:%' OR kind = 'investment');`
  );

  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const row of rows) {
      let meta: Record<string, unknown> = {};
      if (row.metadata_json) {
        try {
          meta = JSON.parse(row.metadata_json) as Record<string, unknown>;
        } catch {
          meta = {};
        }
      }
      meta.tone = 'investment';
      meta.showSign = false;
      const existingMeta = typeof meta.meta === 'string' ? meta.meta : '';
      if (!existingMeta.includes('Log only')) {
        meta.meta = existingMeta ? `${existingMeta} · Log only` : 'Log only';
      }
      await txn.runAsync(
        `UPDATE transactions
         SET kind = 'investment',
             direction = 'inflow',
             amount = ABS(amount),
             metadata_json = ?
         WHERE id = ?;`,
        [JSON.stringify(meta), row.id]
      );
    }

    await txn.runAsync(
      `INSERT OR REPLACE INTO app_meta (key, value) VALUES ('log_only_inv_ported_v1', '1');`
    );
  });
}

const CATEGORY_EMOJI_UPDATES_V2: ReadonlyArray<readonly [string, string, string]> = [
  ['Food Delivery', '🛵', '🥡'],
  ['Mutual Funds', '🧺', '📊'],
  ['ETFs', '📊', '🌐'],
  ['Gold', '🪙', '🥇'],
  ['Silver', '🥈', '⚪'],
  ['Pension', '🪑', '📜'],
];

async function updateCategoryEmojisV2(db: SQLite.SQLiteDatabase): Promise<void> {
  const doneRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_meta WHERE key = 'category_emojis_v2' LIMIT 1;"
  );
  if (doneRow?.value === '1') return;

  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const [name, oldEmoji, newEmoji] of CATEGORY_EMOJI_UPDATES_V2) {
      await txn.runAsync(
        `UPDATE categories
         SET emoji = ?, updated_at = ?
         WHERE name = ? AND emoji = ?;`,
        [newEmoji, Date.now(), name, oldEmoji]
      );
    }

    await txn.runAsync(
      `INSERT OR REPLACE INTO app_meta (key, value) VALUES ('category_emojis_v2', '1');`
    );
  });
}

/** Seeds default categories for a newly registered user inside an active DB transaction. */
export async function seedDefaultCategoriesForUser(
  txn: SQLite.SQLiteDatabase,
  userId: number
): Promise<void> {
  const existing = await txn.getFirstAsync<{ id: number }>(
    'SELECT id FROM categories WHERE user_id = ? LIMIT 1;',
    [userId]
  );
  if (existing) return;

  const now = Date.now();
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const cat = DEFAULT_CATEGORIES[i];
    await txn.runAsync(
      `INSERT INTO categories (public_id, user_id, name, type, emoji, color, group_name, sort_order, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
      [
        generatePublicId(),
        userId,
        cat.name,
        cat.type,
        cat.emoji,
        cat.color,
        cat.groupName ?? null,
        i,
        now,
        now,
      ]
    );
  }
}

/** Returns the initialized SQLite database singleton (runs migrations once). */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrate(db);
      return db;
    })();
  }
  return dbPromise;
}

/** Retries an insert callback if a rare public_id UNIQUE collision occurs. */
export async function withUniquePublicId<T>(
  attempt: (publicId: string) => Promise<T>,
  maxRetries = 5
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await attempt(generatePublicId());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('UNIQUE constraint failed') && msg.includes('public_id')) {
        lastError = err;
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

/** Wipes all user data and metadata from SQLite (intended for __DEV__ testing only). */
export async function wipeAllData(): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM users;');
    await txn.runAsync('DELETE FROM app_meta;');
  });
}
