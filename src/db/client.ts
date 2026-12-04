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
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(SCHEMA_SQL);
      await txn.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
    });
  }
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
