import { getDb, withUniquePublicId } from '@/db/client';
import type {
  GroupExpense,
  GroupExpenseShare,
  GroupMemberShare,
  LedgerFriend,
  LedgerGroup,
  SplitDirection,
  SplitEntry,
} from '@/types/finance';

interface DbFriendRow {
  id: number;
  display_name: string;
  contact_id: string | null;
  phone: string | null;
  updated_at: number;
}

interface DbSplitRow {
  id: number;
  friend_id: number;
  title: string;
  paid_by: 'user' | 'friend';
  amount: number;
  user_share_pct: number;
  settled: number;
  account_id: number | null;
  tx_date: string;
  note: string | null;
}

interface DbGroupRow {
  id: number;
  name: string;
  initials: string;
}

function splitRowToDirectionAndImpact(row: DbSplitRow): {
  direction: SplitDirection;
  impact: number;
} {
  if (row.settled === 1) {
    // paid_by === 'user' means you paid friend to settle your debt (+impact).
    // paid_by === 'friend' means friend paid you to settle their debt (-impact).
    return {
      direction: 'settlement',
      impact: row.paid_by === 'user' ? row.amount : -row.amount,
    };
  }
  if (row.paid_by === 'user') {
    const friendShare = Math.round((row.amount * (100 - row.user_share_pct)) / 100);
    return { direction: 'owed_to_you', impact: friendShare };
  }
  const userShare = Math.round((row.amount * row.user_share_pct) / 100);
  return { direction: 'you_owe', impact: -userShare };
}

function parseSplitJson(raw: string): Record<string, number> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const out: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          out[k] = v;
        }
      }
      return out;
    }
  } catch {
    // ignore malformed split_json
  }
  return {};
}

export async function listFriendsDb(userId: number): Promise<LedgerFriend[]> {
  const db = await getDb();
  const friends = await db.getAllAsync<DbFriendRow>(
    `SELECT f.id, COALESCE(u.name, f.name) AS display_name, f.contact_id, f.phone, f.updated_at
     FROM friends f
     LEFT JOIN users u ON u.id = f.friend_id
     WHERE f.user_id = ? AND f.is_archived = 0
     ORDER BY f.id DESC;`,
    [userId]
  );
  if (friends.length === 0) return [];

  const entries = await db.getAllAsync<DbSplitRow>(
    `SELECT sf.*
     FROM splits_friends sf
     JOIN friends f ON f.id = sf.friend_id
     WHERE sf.user_id = ? AND f.is_archived = 0
     ORDER BY sf.tx_date DESC, sf.id DESC;`,
    [userId]
  );

  const entryMap = new Map<number, SplitEntry[]>();
  const balanceMap = new Map<number, number>();
  for (const row of entries) {
    const { direction, impact } = splitRowToDirectionAndImpact(row);
    balanceMap.set(row.friend_id, (balanceMap.get(row.friend_id) ?? 0) + impact);

    const list = entryMap.get(row.friend_id) ?? [];
    list.push({
      id: String(row.id),
      title: row.title,
      dateLabel: row.tx_date,
      amount: row.amount,
      direction,
      accountId: row.account_id ? String(row.account_id) : undefined,
      note: row.note ?? undefined,
    });
    entryMap.set(row.friend_id, list);
  }

  return friends.map((f) => {
    const list = entryMap.get(f.id) ?? [];
    return {
      id: String(f.id),
      name: f.display_name,
      contactId: f.contact_id ?? undefined,
      phone: f.phone ?? undefined,
      balance: balanceMap.get(f.id) ?? 0,
      lastActivity: list[0] ? `Last activity ${list[0].dateLabel}` : 'No activity yet',
      entries: list,
    };
  });
}

export async function createFriendDb(
  userId: number,
  name: string,
  linkedUserId?: number | null,
  contactMeta?: { contactId?: string; phone?: string }
): Promise<LedgerFriend> {
  const db = await getDb();
  const now = Date.now();
  const cleanName = name.trim();
  const cleanContactId = contactMeta?.contactId?.trim() || null;
  const cleanPhone = contactMeta?.phone?.trim() || null;

  let displayName = cleanName;
  if (linkedUserId) {
    const userRow = await db.getFirstAsync<{ name: string }>(
      'SELECT name FROM users WHERE id = ? LIMIT 1;',
      [linkedUserId]
    );
    if (userRow?.name) {
      displayName = userRow.name;
    }
  }

  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO friends (public_id, user_id, friend_id, name, contact_id, phone, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?);`,
      [
        publicId,
        userId,
        linkedUserId ?? null,
        linkedUserId ? null : cleanName,
        cleanContactId,
        cleanPhone,
        now,
        now,
      ]
    );
    return {
      id: String(res.lastInsertRowId),
      name: displayName,
      contactId: cleanContactId ?? undefined,
      phone: cleanPhone ?? undefined,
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
    `UPDATE friends
     SET name = ?, updated_at = ?
     WHERE id = ? AND user_id = ? AND friend_id IS NULL;`,
    [name.trim(), Date.now(), friendId, userId]
  );
}

export async function archiveFriendDb(
  userId: number,
  friendId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE friends SET is_archived = 1, updated_at = ? WHERE id = ? AND user_id = ?;',
    [Date.now(), friendId, userId]
  );
}

export async function addSplitEntryDb(
  friendId: number,
  entry: Omit<SplitEntry, 'id'>,
  _nextBalance: number,
  settlementPaidBy?: 'user' | 'friend'
): Promise<SplitEntry> {
  const db = await getDb();
  const now = Date.now();
  const friendRow = await db.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM friends WHERE id = ? LIMIT 1;',
    [friendId]
  );
  if (!friendRow) {
    throw new Error(`Friend ${friendId} not found`);
  }

  const paidBy: 'user' | 'friend' =
    entry.direction === 'you_owe'
      ? 'friend'
      : entry.direction === 'settlement'
        ? settlementPaidBy ?? 'user'
        : 'user';
  const userSharePct = entry.direction === 'owed_to_you' ? 0 : 100;
  const settled = entry.direction === 'settlement' ? 1 : 0;

  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO splits_friends (
         public_id, user_id, friend_id, title, paid_by, amount,
         user_share_pct, settled, account_id, tx_date, note, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        publicId,
        friendRow.user_id,
        friendId,
        entry.title,
        paidBy,
        entry.amount,
        userSharePct,
        settled,
        entry.accountId && /^\d+$/.test(entry.accountId)
          ? Number(entry.accountId)
          : null,
        entry.dateLabel,
        entry.note ?? null,
        now,
        now,
      ]
    );
    return { ...entry, id: String(res.lastInsertRowId) };
  });
}

export async function deleteSplitEntryDb(
  friendId: number,
  entryId: number,
  _nextBalance: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'DELETE FROM splits_friends WHERE id = ? AND friend_id = ?;',
    [entryId, friendId]
  );
}

export async function listGroupsDb(userId: number): Promise<LedgerGroup[]> {
  const db = await getDb();
  const groups = await db.getAllAsync<DbGroupRow>(
    `SELECT fg.id, fg.name, fg.initials
     FROM friends_group fg
     JOIN group_members gm ON gm.group_id = fg.id
     WHERE gm.user_id = ? AND fg.is_archived = 0
     ORDER BY fg.id DESC;`,
    [userId]
  );
  if (groups.length === 0) return [];

  const members = await db.getAllAsync<{
    group_id: number;
    user_id: number;
    name: string;
  }>(
    `SELECT gm.group_id, gm.user_id, u.name
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     JOIN friends_group fg ON fg.id = gm.group_id
     WHERE fg.is_archived = 0
       AND EXISTS (
         SELECT 1 FROM group_members gm2
         WHERE gm2.group_id = fg.id AND gm2.user_id = ?
       );`,
    [userId]
  );

  const friendMembers = await db.getAllAsync<{
    group_id: number;
    friend_id: number;
    linked_user_id: number | null;
    name: string;
  }>(
    `SELECT gfm.group_id, gfm.friend_id, f.friend_id AS linked_user_id,
            COALESCE(u.name, f.name) AS name
     FROM group_friend_members gfm
     JOIN friends f ON f.id = gfm.friend_id
     LEFT JOIN users u ON u.id = f.friend_id
     JOIN friends_group fg ON fg.id = gfm.group_id
     WHERE fg.is_archived = 0 AND f.is_archived = 0
       AND EXISTS (
         SELECT 1 FROM group_members gm2
         WHERE gm2.group_id = fg.id AND gm2.user_id = ?
       );`,
    [userId]
  );

  const expenses = await db.getAllAsync<{
    id: number;
    group_id: number;
    title: string;
    paid_by_user_id: number | null;
    paid_by_name: string | null;
    account_id: number | null;
    is_settlement: number;
    payer_name: string | null;
    total_paid: number;
    split_json: string;
    tx_date: string;
    note: string | null;
  }>(
    `SELECT ge.id, ge.group_id, ge.title, ge.paid_by_user_id, ge.paid_by_name,
            ge.account_id, ge.is_settlement, u.name AS payer_name,
            ge.total_paid, ge.split_json, ge.tx_date, ge.note
     FROM group_expenses ge
     LEFT JOIN users u ON u.id = ge.paid_by_user_id
     JOIN friends_group fg ON fg.id = ge.group_id
     WHERE fg.is_archived = 0
       AND EXISTS (
         SELECT 1 FROM group_members gm
         WHERE gm.group_id = fg.id AND gm.user_id = ?
       )
     ORDER BY ge.tx_date DESC, ge.id DESC;`,
    [userId]
  );

  const memberNameById = new Map<string, string>();
  const otherMembersByGroup = new Map<
    number,
    { memberId: string; name: string }[]
  >();
  const totalMemberCountByGroup = new Map<number, number>();

  for (const g of groups) {
    const groupFriendRows = friendMembers.filter((fm) => fm.group_id === g.id);
    const groupUserRows = members.filter((m) => m.group_id === g.id);
    const linkedUserIds = new Set(
      groupFriendRows
        .map((fm) => fm.linked_user_id)
        .filter((id): id is number => id !== null)
    );

    const others: { memberId: string; name: string }[] = [];
    for (const fm of groupFriendRows) {
      memberNameById.set(String(fm.friend_id), fm.name);
      others.push({ memberId: String(fm.friend_id), name: fm.name });
    }
    for (const m of groupUserRows) {
      memberNameById.set(String(m.user_id), m.name);
      if (m.user_id !== userId && !linkedUserIds.has(m.user_id)) {
        others.push({ memberId: String(m.user_id), name: m.name });
      }
    }
    otherMembersByGroup.set(g.id, others);
    totalMemberCountByGroup.set(g.id, 1 + others.length);
  }

  const expByGroup = new Map<number, GroupExpense[]>();
  const entryByGroup = new Map<number, SplitEntry[]>();
  const totalSpentByGroup = new Map<number, number>();
  const balanceByGroup = new Map<number, number>();
  const memberBalancesByGroup = new Map<number, Map<string, number>>();

  // Process newest-first for lists, and oldest-first for running member balances.
  for (let i = expenses.length - 1; i >= 0; i--) {
    const e = expenses[i];
    const pctMap = parseSplitJson(e.split_json);
    const isSettlement = e.is_settlement === 1 || pctMap._settlement === 1;
    const paidByYou =
      e.paid_by_user_id === userId || e.paid_by_name === 'You';

    let memberMap = memberBalancesByGroup.get(e.group_id);
    if (!memberMap) {
      memberMap = new Map<string, number>();
      memberBalancesByGroup.set(e.group_id, memberMap);
    }

    if (isSettlement) {
      for (const k of memberMap.keys()) {
        memberMap.set(k, 0);
      }
      continue;
    }

    const userPct = pctMap[String(userId)] ?? pctMap.you ?? 0;
    const yourShare = Math.round((e.total_paid * userPct) / 100);
    const payerName = e.paid_by_name ?? e.payer_name ?? 'Member';

    if (paidByYou) {
      for (const [key, pct] of Object.entries(pctMap)) {
        if (key === String(userId) || key === 'you' || key === '_settlement') {
          continue;
        }
        const shareAmt = Math.round((e.total_paid * pct) / 100);
        const resolvedName = memberNameById.get(key) ?? key;
        memberMap.set(
          resolvedName,
          Math.round(((memberMap.get(resolvedName) ?? 0) + shareAmt) * 100) / 100
        );
      }
    } else if (yourShare > 0) {
      memberMap.set(
        payerName,
        Math.round(((memberMap.get(payerName) ?? 0) - yourShare) * 100) / 100
      );
    }
  }

  for (const e of expenses) {
    const pctMap = parseSplitJson(e.split_json);
    const isSettlement = e.is_settlement === 1 || pctMap._settlement === 1;
    const paidByYou =
      e.paid_by_user_id === userId || e.paid_by_name === 'You';

    let yourImpact = 0;
    let involved = true;
    let shares: GroupExpenseShare[] = [];
    let paidBy = 'You';

    if (isSettlement) {
      yourImpact = paidByYou ? e.total_paid : -e.total_paid;
      shares = [{ name: 'You', amount: e.total_paid, isYou: true }];
      paidBy = paidByYou ? 'You' : e.paid_by_name ?? e.payer_name ?? 'Group';
    } else {
      totalSpentByGroup.set(
        e.group_id,
        (totalSpentByGroup.get(e.group_id) ?? 0) + e.total_paid
      );
      const userPct = pctMap[String(userId)] ?? pctMap.you ?? 0;
      const yourShare = Math.round((e.total_paid * userPct) / 100);
      yourImpact = paidByYou ? e.total_paid - yourShare : -yourShare;
      involved = userPct > 0 || paidByYou;
      paidBy = paidByYou ? 'You' : e.paid_by_name ?? e.payer_name ?? 'Member';
      shares = Object.entries(pctMap)
        .filter(([id]) => id !== '_settlement')
        .map(([id, pct]) => {
          const isYou = id === String(userId) || id === 'you';
          return {
            name: isYou ? 'You' : memberNameById.get(id) ?? id,
            amount: Math.round((e.total_paid * pct) / 100),
            isYou,
          };
        });
    }

    balanceByGroup.set(
      e.group_id,
      (balanceByGroup.get(e.group_id) ?? 0) + yourImpact
    );

    const list = expByGroup.get(e.group_id) ?? [];
    list.push({
      id: String(e.id),
      title: e.title,
      monthLabel: e.tx_date.slice(0, 7),
      dateShort: e.tx_date,
      fullDate: e.tx_date,
      paidBy,
      totalPaid: e.total_paid,
      yourImpact,
      involved,
      shares,
    });
    expByGroup.set(e.group_id, list);

    const entries = entryByGroup.get(e.group_id) ?? [];
    entries.push({
      id: String(e.id),
      title: e.title,
      dateLabel: e.tx_date,
      amount: Math.abs(yourImpact),
      direction: isSettlement
        ? 'settlement'
        : yourImpact >= 0
          ? 'owed_to_you'
          : 'you_owe',
      accountId: e.account_id ? String(e.account_id) : undefined,
      note: e.note ?? undefined,
    });
    entryByGroup.set(e.group_id, entries);
  }

  return groups.map((g) => {
    const others = otherMembersByGroup.get(g.id) ?? [];
    const memberBalMap = memberBalancesByGroup.get(g.id);
    const memberBalances: GroupMemberShare[] = others.map((m) => ({
      memberId: m.memberId,
      name: m.name,
      balance: memberBalMap?.get(m.name) ?? 0,
    }));
    return {
      id: String(g.id),
      name: g.name,
      initials: g.initials,
      memberCount: Math.max(1, totalMemberCountByGroup.get(g.id) ?? 1),
      memberIds: memberBalances.map((m) => m.memberId),
      totalSpent: totalSpentByGroup.get(g.id) ?? 0,
      balance: balanceByGroup.get(g.id) ?? 0,
      memberBalances,
      expenses: expByGroup.get(g.id) ?? [],
      entries: entryByGroup.get(g.id) ?? [],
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
        `INSERT INTO friends_group (public_id, name, initials, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, 0, ?, ?);`,
        [publicId, name, initials, now, now]
      );
      groupId = res.lastInsertRowId;

      await txn.runAsync(
        'INSERT OR IGNORE INTO group_members (group_id, user_id) VALUES (?, ?);',
        [groupId, userId]
      );

      for (const fId of memberFriendIds) {
        await txn.runAsync(
          'INSERT OR IGNORE INTO group_friend_members (group_id, friend_id) VALUES (?, ?);',
          [groupId, fId]
        );
        const friendRow = await txn.getFirstAsync<{ friend_id: number | null }>(
          'SELECT friend_id FROM friends WHERE id = ? LIMIT 1;',
          [fId]
        );
        if (friendRow?.friend_id) {
          await txn.runAsync(
            'INSERT OR IGNORE INTO group_members (group_id, user_id) VALUES (?, ?);',
            [groupId, friendRow.friend_id]
          );
        }
      }
    });
    return groupId;
  });
}

export async function renameGroupDb(
  groupId: number,
  name: string,
  initials: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE friends_group SET name = ?, initials = ?, updated_at = ? WHERE id = ?;',
    [name.trim(), initials, Date.now(), groupId]
  );
}

export async function toggleGroupMemberDb(
  groupId: number,
  friendId: number,
  add: boolean
): Promise<void> {
  const db = await getDb();
  const friendRow = await db.getFirstAsync<{ friend_id: number | null }>(
    'SELECT friend_id FROM friends WHERE id = ? LIMIT 1;',
    [friendId]
  );
  if (add) {
    await db.runAsync(
      'INSERT OR IGNORE INTO group_friend_members (group_id, friend_id) VALUES (?, ?);',
      [groupId, friendId]
    );
    if (friendRow?.friend_id) {
      await db.runAsync(
        'INSERT OR IGNORE INTO group_members (group_id, user_id) VALUES (?, ?);',
        [groupId, friendRow.friend_id]
      );
    }
  } else {
    await db.runAsync(
      'DELETE FROM group_friend_members WHERE group_id = ? AND friend_id = ?;',
      [groupId, friendId]
    );
    if (friendRow?.friend_id) {
      await db.runAsync(
        'DELETE FROM group_members WHERE group_id = ? AND user_id = ?;',
        [groupId, friendRow.friend_id]
      );
    }
  }
}

export async function updateGroupStateDb(
  _groupId: number,
  _totalSpent: number,
  _balance: number,
  _memberBalances: GroupMemberShare[]
): Promise<void> {
  // Group totals and member balances are computed dynamically from group_expenses.
}

export async function archiveGroupDb(
  userId: number,
  groupId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE friends_group
     SET is_archived = 1, updated_at = ?
     WHERE id = ?
       AND EXISTS (
         SELECT 1 FROM group_members gm WHERE gm.group_id = ? AND gm.user_id = ?
       );`,
    [Date.now(), groupId, groupId, userId]
  );
}

function buildSplitPctMap(
  expense: Omit<GroupExpense, 'id'>,
  yourShare: number,
  isSettlement?: boolean
): Record<string, number> {
  if (isSettlement) {
    return { _settlement: 1 };
  }
  const pctMap: Record<string, number> = {};
  if (expense.shares.length > 0 && expense.totalPaid > 0) {
    for (const s of expense.shares) {
      const key = s.isYou ? 'you' : s.name;
      pctMap[key] = Math.round((s.amount / expense.totalPaid) * 10000) / 100;
    }
  } else if (expense.totalPaid > 0 && yourShare > 0) {
    pctMap.you = Math.round((yourShare / expense.totalPaid) * 10000) / 100;
  }
  return pctMap;
}

export async function addGroupExpenseDb(
  groupId: number,
  expense: Omit<GroupExpense, 'id'>,
  paidByUserId: number | null,
  yourShare: number,
  txDate: string,
  note?: string,
  options?: {
    accountId?: number | null;
    paidByName?: string | null;
    isSettlement?: boolean;
  }
): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  const pctMap = buildSplitPctMap(expense, yourShare, options?.isSettlement);

  return withUniquePublicId(async (publicId) => {
    const res = await db.runAsync(
      `INSERT INTO group_expenses (
         public_id, group_id, title, paid_by_user_id, paid_by_name,
         account_id, is_settlement, total_paid,
         split_json, tx_date, note, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        publicId,
        groupId,
        expense.title,
        paidByUserId,
        options?.paidByName ?? expense.paidBy,
        options?.accountId ?? null,
        options?.isSettlement ? 1 : 0,
        expense.totalPaid,
        JSON.stringify(pctMap),
        txDate,
        note ?? null,
        now,
        now,
      ]
    );
    return res.lastInsertRowId;
  });
}

export async function updateGroupExpenseDb(
  groupId: number,
  expenseId: number,
  expense: Omit<GroupExpense, 'id'>,
  yourShare: number,
  txDate: string,
  note?: string
): Promise<void> {
  const db = await getDb();
  const pctMap = buildSplitPctMap(expense, yourShare, false);
  await db.runAsync(
    `UPDATE group_expenses
     SET title = ?, total_paid = ?, split_json = ?, tx_date = ?,
         note = COALESCE(?, note), updated_at = ?
     WHERE id = ? AND group_id = ?;`,
    [
      expense.title,
      expense.totalPaid,
      JSON.stringify(pctMap),
      txDate,
      note ?? null,
      Date.now(),
      expenseId,
      groupId,
    ]
  );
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
