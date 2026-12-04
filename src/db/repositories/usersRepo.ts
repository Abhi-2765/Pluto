import {
  getDb,
  seedDefaultCategoriesForUser,
  withUniquePublicId,
} from '@/db/client';

export interface DbUser {
  id: number;
  public_id: string;
  name: string;
  email: string;
  username: string;
  phone: string | null;
  biometric_enabled: number;
  pin_hash: string | null;
  created_at: number;
  updated_at: number;
}

export interface CreateUserInput {
  name: string;
  email: string;
  username: string;
  phone?: string | null;
}

export async function getAppMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?;',
    [key]
  );
  return row?.value ?? null;
}

export async function setAppMeta(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO app_meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [key, value]
  );
}

export async function deleteAppMeta(key: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM app_meta WHERE key = ?;', [key]);
}

export async function getActiveUser(): Promise<DbUser | null> {
  const activeId = await getAppMeta('active_user_id');
  if (!activeId) return null;
  const db = await getDb();
  return db.getFirstAsync<DbUser>('SELECT * FROM users WHERE id = ? LIMIT 1;', [
    Number(activeId),
  ]);
}

export async function setActiveUserId(userId: number | null): Promise<void> {
  if (userId === null) {
    await deleteAppMeta('active_user_id');
  } else {
    await setAppMeta('active_user_id', String(userId));
  }
}

export async function hasCompletedOnboarding(userId: number): Promise<boolean> {
  const val = await getAppMeta(`onboarding_done_${userId}`);
  return val === '1';
}

export async function markOnboardingCompleted(userId: number): Promise<void> {
  await setAppMeta(`onboarding_done_${userId}`, '1');
}

export async function listUsers(): Promise<DbUser[]> {
  const db = await getDb();
  return db.getAllAsync<DbUser>('SELECT * FROM users ORDER BY id ASC;');
}

export async function findUserByIdentifier(
  identifier: string
): Promise<DbUser | null> {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;
  const db = await getDb();
  return db.getFirstAsync<DbUser>(
    'SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1;',
    [clean, clean]
  );
}

export async function createUser(input: CreateUserInput): Promise<DbUser> {
  const db = await getDb();
  const now = Date.now();
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();
  const phone = input.phone?.trim() || null;

  return withUniquePublicId(async (publicId) => {
    let insertedId = 0;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const res = await txn.runAsync(
        `INSERT INTO users (public_id, name, email, username, phone, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [publicId, name, email, username, phone, now, now]
      );
      insertedId = res.lastInsertRowId;
      await seedDefaultCategoriesForUser(txn, insertedId);
    });

    const created = await db.getFirstAsync<DbUser>(
      'SELECT * FROM users WHERE id = ?;',
      [insertedId]
    );
    if (!created) {
      throw new Error('Failed to load created user');
    }
    return created;
  });
}

export async function updateUserProfile(
  userId: number,
  patch: Partial<Pick<CreateUserInput, 'name' | 'email' | 'username' | 'phone'>>
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<DbUser>(
    'SELECT * FROM users WHERE id = ?;',
    [userId]
  );
  if (!existing) return;

  await db.runAsync(
    `UPDATE users
     SET name = ?, email = ?, username = ?, phone = ?, updated_at = ?
     WHERE id = ?;`,
    [
      patch.name !== undefined ? patch.name.trim() : existing.name,
      patch.email !== undefined
        ? patch.email.trim().toLowerCase()
        : existing.email,
      patch.username !== undefined
        ? patch.username.trim().toLowerCase()
        : existing.username,
      patch.phone !== undefined ? patch.phone?.trim() || null : existing.phone,
      Date.now(),
      userId,
    ]
  );
}
