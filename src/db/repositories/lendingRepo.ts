import { getDb, withUniquePublicId } from '@/db/client';
import type {
  GroupExpense,
  GroupMemberShare,
  LedgerFriend,
  LedgerGroup,
  SplitDirection,
  SplitEntry,
} from '@/types/finance';

interface DbFriendRow {
  id: number;
  name: string;
  balance: number;
  updated_at: number;
}

interface DbSplitRow {
  id: number;
  friend_id: number;
  title: string;
  direction: SplitDirection;
  amount: number;
  account_id: number | null;
  tx_date: string;
  note: string | null;
}

interface DbGroupRow {
  id: number;
  name: string;
  initials: string;
  total_spent: number;
  balance: number;
}

export async function listFriendsDb(userId: number): Promise<LedgerFriend[]> {
  const db = await getDb();
  const friends = await db.getAllAsync<DbFriendRow>(
    'SELECT * FROM lending_friends WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  if (friends.length === 0) return [];

  const entries = await db.getAllAsync<DbSplitRow>(
    `SELECT se.* FROM split_entries se
     JOIN lending_friends lf ON lf.id = se.friend_id
     WHERE lf.user_id = ? AND lf.is_archived = 0
     ORDER BY se.tx_date DESC, se.id DESC;`,
    [userId]
  );

  const entryMap = new Map<number, SplitEntry[]>();
  for (const row of entries) {
    const list = entryMap.get(row.friend_id) ?? [];
    list.push({
      id: String(row.id),
      title: row.title,
      dateLabel: row.tx_date,
      amount: row.amount,
      direction: row.direction,
      accountId: row.account_id ? String(row.account_id) : undefined,
      note: row.note ?? undefined,
    });
    entryMap.set(row.friend_id, list);
  }

  return friends.map((f) => {
    const list = entryMap.get(f.id) ?? [];
    return {
      id: String(f.id),
      name: f.name,
      balance: f.balance,
      lastActivity: list[0] ? `Last activity ${list[0].dateLabel}` : 'No activity yet',
      entries: list,
    };
  });
}

export async function createFriendDb(
  userId: number,
  name: string
): Promise<LedgerFriend> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO lending_friends (public_id, user_id, name, balance, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, 0, 0, ?, ?);`,
      [publicId, userId, name.trim(), now, now]
    );
    return {
      id: String(res.lastInsertRowId),
      name: name.trim(),
      balance: 0,
      lastActivity: 'Added today',
      entries: [],
    };
  });
}

export async function renameFriendDb(
  userId: number,
  friendId: number,
  name: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE lending_friends SET name = ?, updated_at = ? WHERE id = ? AND user_id = ?;',
    [name.trim(), Date.now(), friendId, userId]
  );
}

export async function archiveFriendDb(
  userId: number,
  friendId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE lending_friends SET is_archived = 1, updated_at = ? WHERE id = ? AND user_id = ?;',
    [Date.now(), friendId, userId]
  );
}

export async function addSplitEntryDb(
  friendId: number,
  entry: Omit<SplitEntry, 'id'>,
  nextBalance: number
): Promise<SplitEntry> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    let entryId = 0;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const res = await txn.runAsync(
        `INSERT INTO split_entries (public_id, friend_id, title, direction, amount, account_id, tx_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          publicId,
          friendId,
          entry.title,
          entry.direction,
          entry.amount,
          entry.accountId && /^\d+$/.test(entry.accountId)
            ? Number(entry.accountId)
            : null,
          entry.dateLabel,
          entry.note ?? null,
          now,
        ]
      );
      entryId = res.lastInsertRowId;
      await txn.runAsync(
        'UPDATE lending_friends SET balance = ?, updated_at = ? WHERE id = ?;',
        [nextBalance, now, friendId]
      );
    });
    return { ...entry, id: String(entryId) };
  });
}

export async function deleteSplitEntryDb(
  friendId: number,
  entryId: number,
  nextBalance: number
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      'DELETE FROM split_entries WHERE id = ? AND friend_id = ?;',
      [entryId, friendId]
    );
    await txn.runAsync(
      'UPDATE lending_friends SET balance = ?, updated_at = ? WHERE id = ?;',
      [nextBalance, Date.now(), friendId]
    );
  });
}

export async function listGroupsDb(userId: number): Promise<LedgerGroup[]> {
  const db = await getDb();
  const groups = await db.getAllAsync<DbGroupRow>(
    'SELECT * FROM lending_groups WHERE user_id = ? AND is_archived = 0 ORDER BY id DESC;',
    [userId]
  );
  if (groups.length === 0) return [];

  const members = await db.getAllAsync<{
    group_id: number;
    friend_id: number;
    name: string;
    balance: number;
  }>(
    `SELECT lgm.group_id, lgm.friend_id, lf.name, lgm.balance
     FROM lending_group_members lgm
     JOIN lending_friends lf ON lf.id = lgm.friend_id
     JOIN lending_groups lg ON lg.id = lgm.group_id
     WHERE lg.user_id = ? AND lg.is_archived = 0;`,
    [userId]
  );

  const expenses = await db.getAllAsync<{
    id: number;
    group_id: number;
    title: string;
    paid_by_friend_id: number | null;
    payer_name: string | null;
    total_paid: number;
    your_impact: number;
    involved: number;
    tx_date: string;
  }>(
    `SELECT ge.*, lf.name AS payer_name
     FROM group_expenses ge
     LEFT JOIN lending_friends lf ON lf.id = ge.paid_by_friend_id
     JOIN lending_groups lg ON lg.id = ge.group_id
     WHERE lg.user_id = ? AND lg.is_archived = 0
     ORDER BY ge.tx_date DESC, ge.id DESC;`,
    [userId]
  );

  const membersByGroup = new Map<number, GroupMemberShare[]>();
  for (const m of members) {
    const list = membersByGroup.get(m.group_id) ?? [];
    list.push({
      memberId: String(m.friend_id),
      name: m.name,
      balance: m.balance,
    });
    membersByGroup.set(m.group_id, list);
  }

  const expByGroup = new Map<number, GroupExpense[]>();
  for (const e of expenses) {
    const list = expByGroup.get(e.group_id) ?? [];
    list.push({
      id: String(e.id),
      title: e.title,
      monthLabel: e.tx_date.slice(0, 7),
      dateShort: e.tx_date,
      fullDate: e.tx_date,
      paidBy: e.paid_by_friend_id ? e.payer_name ?? 'Member' : 'You',
      totalPaid: e.total_paid,
      yourImpact: e.your_impact,
      involved: e.involved === 1,
      shares: [],
    });
    expByGroup.set(e.group_id, list);
  }

  return groups.map((g) => {
    const mList = membersByGroup.get(g.id) ?? [];
    return {
      id: String(g.id),
      name: g.name,
      initials: g.initials,
      memberCount: 1 + mList.length,
      memberIds: mList.map((m) => m.memberId),
      totalSpent: g.total_spent,
      balance: g.balance,
      memberBalances: mList,
      expenses: expByGroup.get(g.id) ?? [],
      entries: [],
    };
  });
}

export async function createGroupDb(
  userId: number,
  name: string,
  initials: string,
  memberFriendIds: number[]
): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    let groupId = 0;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const res = await txn.runAsync(
        `INSERT INTO lending_groups (public_id, user_id, name, initials, total_spent, balance, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, 0, 0, ?, ?);`,
        [publicId, userId, name, initials, now, now]
      );
      groupId = res.lastInsertRowId;
      for (const fId of memberFriendIds) {
        await txn.runAsync(
          'INSERT OR IGNORE INTO lending_group_members (group_id, friend_id, balance) VALUES (?, ?, 0);',
          [groupId, fId]
        );
      }
    });
    return groupId;
  });
}

export async function updateGroupStateDb(
  groupId: number,
  totalSpent: number,
  balance: number,
  memberBalances: GroupMemberShare[]
): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      'UPDATE lending_groups SET total_spent = ?, balance = ?, updated_at = ? WHERE id = ?;',
      [totalSpent, balance, Date.now(), groupId]
    );
    for (const m of memberBalances) {
      if (/^\d+$/.test(m.memberId)) {
        await txn.runAsync(
          'UPDATE lending_group_members SET balance = ? WHERE group_id = ? AND friend_id = ?;',
          [m.balance, groupId, Number(m.memberId)]
        );
      }
    }
  });
}

export async function archiveGroupDb(
  userId: number,
  groupId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE lending_groups SET is_archived = 1, updated_at = ? WHERE id = ? AND user_id = ?;',
    [Date.now(), groupId, userId]
  );
}

export async function addGroupExpenseDb(
  groupId: number,
  expense: Omit<GroupExpense, 'id'>,
  paidByFriendId: number | null,
  yourShare: number,
  txDate: string,
  note?: string
): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO group_expenses (
         public_id, group_id, title, paid_by_friend_id, total_paid,
         your_share, your_impact, involved, tx_date, note, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        publicId,
        groupId,
        expense.title,
        paidByFriendId,
        expense.totalPaid,
        yourShare,
        expense.yourImpact,
        expense.involved ? 1 : 0,
        txDate,
        note ?? null,
        now,
      ]
    );
    return res.lastInsertRowId;
  });
}

export async function deleteGroupExpenseDb(
  groupId: number,
  expenseId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'DELETE FROM group_expenses WHERE id = ? AND group_id = ?;',
    [expenseId, groupId]
  );
}
