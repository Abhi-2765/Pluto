import { getDb, withUniquePublicId } from '@/db/client';
import type { CategoryItem, CategoryType } from '@/types/finance';

interface DbCategoryRow {
  id: number;
  public_id: string;
  user_id: number;
  name: string;
  type: CategoryType;
  emoji: string;
  color: string;
  group_name: string | null;
  sort_order: number;
}

export async function listCategoriesDb(userId: number): Promise<CategoryItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DbCategoryRow>(
    `SELECT * FROM categories
     WHERE user_id = ? AND is_archived = 0
     ORDER BY sort_order ASC, id ASC;`,
    [userId]
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: r.name,
    type: r.type,
    emoji: r.emoji,
    color: r.color,
    groupName: r.group_name ?? undefined,
  }));
}

/** Synchronizes the user's active category list (creates, edits, reorders, archives). */
export async function syncCategoriesDb(
  userId: number,
  nextCategories: CategoryItem[]
): Promise<CategoryItem[]> {
  const db = await getDb();
  const now = Date.now();
  const existingRows = await db.getAllAsync<DbCategoryRow>(
    'SELECT * FROM categories WHERE user_id = ? AND is_archived = 0;',
    [userId]
  );
  const existingById = new Map(existingRows.map((r) => [String(r.id), r]));
  const keptDbIds = new Set<number>();
  const resolved: CategoryItem[] = [];

  for (let i = 0; i < nextCategories.length; i++) {
    const item = nextCategories[i];
    const match = existingById.get(item.id);
    if (match) {
      keptDbIds.add(match.id);
      await db.runAsync(
        `UPDATE categories
         SET name = ?, type = ?, emoji = ?, color = ?, group_name = ?, sort_order = ?, updated_at = ?
         WHERE id = ?;`,
        [
          item.name,
          item.type,
          item.emoji,
          item.color,
          item.groupName ?? null,
          i,
          now,
          match.id,
        ]
      );
      resolved.push(item);
    } else {
      const created = await withUniquePublicId(async (publicId) => {
        const res = await db.runAsync(
          `INSERT INTO categories (public_id, user_id, name, type, emoji, color, group_name, sort_order, is_archived, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
          [
            publicId,
            userId,
            item.name,
            item.type,
            item.emoji,
            item.color,
            item.groupName ?? null,
            i,
            now,
            now,
          ]
        );
        return { ...item, id: String(res.lastInsertRowId) };
      });
      keptDbIds.add(Number(created.id));
      resolved.push(created);
    }
  }

  for (const row of existingRows) {
    if (!keptDbIds.has(row.id)) {
      await db.runAsync(
        'UPDATE categories SET is_archived = 1, updated_at = ? WHERE id = ?;',
        [now, row.id]
      );
    }
  }

  return resolved;
}
