import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { SplitSubmitPayload } from '@/components/lending/SplitModal';
import { SYSTEM_TX_META } from '@/data/mockCategories';
import { makeInitials } from '@/data/mockLending';
import {
  addGroupExpenseDb,
  addSplitEntryDb,
  archiveFriendDb,
  archiveGroupDb,
  createFriendDb,
  createGroupDb,
  deleteGroupExpenseDb,
  deleteSplitEntryDb,
  listFriendsDb,
  listGroupsDb,
  renameFriendDb,
  updateGroupStateDb,
} from '@/db';
import { type BalanceAdjustment, useAccounts } from '@/hooks/useAccounts';
import { useUser } from '@/hooks/useUser';
import type {
  CategoryItem,
  GroupExpense,
  GroupMemberShare,
  LedgerFriend,
  LedgerGroup,
  SplitEntry,
} from '@/types/finance';
import {
  getTodayLabel,
  MONTH_FULL,
  parseDateLabelToKey,
  TODAY_DATE_KEY,
} from '@/utils/ledger';

export interface IndividualSplitShare {
  friendId: string;
  amount: number;
}

export interface IndividualSplitPayload {
  totalAmount: number;
  title: string;
  dateLabel: string;
  paidBy: 'you' | string;
  yourShare: number;
  friendShares: IndividualSplitShare[];
  accountId?: string;
  note?: string;
  category?: CategoryItem;
}

export interface GroupSplitMemberShare {
  memberId: string;
  name: string;
  amount: number;
}

export interface GroupSplitPayload {
  groupId: string;
  totalAmount: number;
  title: string;
  dateLabel: string;
  paidBy: 'you' | string;
  yourShare: number;
  memberShares: GroupSplitMemberShare[];
  accountId?: string;
  note?: string;
  category?: CategoryItem;
}

interface LendingContextValue {
  friends: LedgerFriend[];
  groups: LedgerGroup[];
  addFriend: (name: string) => Promise<LedgerFriend>;
  renameFriend: (id: string, name: string) => void;
  deleteFriend: (id: string) => void;
  deleteFriendEntry: (friendId: string, entryId: string) => void;
  addGroup: (name: string, memberCount: number) => Promise<LedgerGroup>;
  renameGroup: (id: string, name: string) => void;
  toggleGroupMember: (groupId: string, friendId: string) => void;
  deleteGroup: (id: string) => void;
  submitSplit: (payload: SplitSubmitPayload) => void;
  submitIndividualSplit: (payload: IndividualSplitPayload) => void;
  submitGroupSplit: (payload: GroupSplitPayload) => void;
  markGroupSettled: (groupId: string, accountId?: string) => void;
  deleteGroupExpense: (groupId: string, expenseId: string) => void;
}

const LendingContext = createContext<LendingContextValue | null>(null);

function formatShortDate(dateLabel: string): string {
  const parts = dateLabel.trim().split(/\s+/);
  return parts.length >= 2 ? `${parts[0]} ${parts[1]}` : dateLabel;
}

function getMonthLabel(dateLabel: string): string {
  const dateKey = parseDateLabelToKey(dateLabel);
  const year = dateKey.slice(0, 4);
  const mIdx = Number.parseInt(dateKey.slice(5, 7), 10) - 1;
  const fullMonth = (MONTH_FULL[mIdx] ?? 'December').toUpperCase();
  return `${fullMonth} ${year}`;
}

export function LendingProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const {
    recordExpenseTransaction,
    recordIncomeTransaction,
    removeSyncedTransaction,
  } = useAccounts();

  const [friends, setFriends] = useState<LedgerFriend[]>([]);
  const [groups, setGroups] = useState<LedgerGroup[]>([]);

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setFriends([]);
      setGroups([]);
      return;
    }
    (async () => {
      const [dbFriends, dbGroups] = await Promise.all([
        listFriendsDb(user.id),
        listGroupsDb(user.id),
      ]);
      if (!mounted) return;
      setFriends(dbFriends);
      setGroups(dbGroups);
    })();
    return () => {
      mounted = false;
    };
  }, [user]);

  const addFriend = useCallback(
    async (name: string) => {
      if (!user) {
        return {
          id: `fr-${Date.now()}`,
          name: name.trim(),
          balance: 0,
          lastActivity: 'Added today',
          entries: [],
        };
      }
      const created = await createFriendDb(user.id, name);
      setFriends((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const renameFriend = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setFriends((prev) =>
        prev.map((f) => (f.id === id ? { ...f, name: trimmed } : f))
      );
      if (user && /^\d+$/.test(id)) {
        void renameFriendDb(user.id, Number(id), trimmed);
      }
    },
    [user]
  );

  const deleteFriend = useCallback(
    (id: string) => {
      const targetFriend = friends.find((f) => f.id === id);
      setFriends((prev) => prev.filter((f) => f.id !== id));
      if (user && /^\d+$/.test(id)) {
        void archiveFriendDb(user.id, Number(id));
      }
      if (targetFriend) {
        for (const entry of targetFriend.entries) {
          const adjustments: BalanceAdjustment[] = [];
          if (entry.accountId) {
            const reversal =
              entry.direction === 'you_owe' ? -entry.amount : entry.amount;
            adjustments.push({ accountId: entry.accountId, delta: reversal });
          }
          removeSyncedTransaction(
            `split:Friend:${id}:${entry.id}`,
            adjustments
          );
        }
      }
    },
    [friends, removeSyncedTransaction, user]
  );

  const deleteFriendEntry = useCallback(
    (friendId: string, entryId: string) => {
      const targetFriend = friends.find((f) => f.id === friendId);
      const targetEntry = targetFriend?.entries.find((e) => e.id === entryId);
      if (!targetFriend || !targetEntry) return;

      const remaining = targetFriend.entries.filter((e) => e.id !== entryId);
      let delta = 0;
      if (targetEntry.direction === 'owed_to_you') {
        delta = -targetEntry.amount;
      } else if (targetEntry.direction === 'you_owe') {
        delta = targetEntry.amount;
      } else if (targetFriend.balance !== 0) {
        delta =
          targetFriend.balance > 0
            ? targetEntry.amount
            : -targetEntry.amount;
      }
      const nextBalance = targetFriend.balance + delta;

      setFriends((prev) =>
        prev.map((f) =>
          f.id === friendId
            ? { ...f, balance: nextBalance, entries: remaining }
            : f
        )
      );

      if (/^\d+$/.test(friendId) && /^\d+$/.test(entryId)) {
        void deleteSplitEntryDb(
          Number(friendId),
          Number(entryId),
          nextBalance
        );
      }

      const adjustments: BalanceAdjustment[] = [];
      if (targetEntry.accountId) {
        const reversal =
          targetEntry.direction === 'you_owe'
            ? -targetEntry.amount
            : targetEntry.amount;
        adjustments.push({
          accountId: targetEntry.accountId,
          delta: reversal,
        });
      }
      removeSyncedTransaction(
        `split:Friend:${friendId}:${entryId}`,
        adjustments
      );
    },
    [friends, removeSyncedTransaction]
  );

  const addGroup = useCallback(
    async (name: string, memberCount: number) => {
      const cleanName = name.trim();
      const extraCount = Math.max(1, memberCount - 1);
      const seededFriends = friends.slice(0, extraCount);
      const friendIds = seededFriends
        .map((f) => Number(f.id))
        .filter((n) => Number.isFinite(n) && n > 0);

      const groupId = user
        ? await createGroupDb(
            user.id,
            cleanName,
            makeInitials(cleanName),
            friendIds
          )
        : Date.now();

      const created: LedgerGroup = {
        id: String(groupId),
        name: cleanName,
        initials: makeInitials(cleanName),
        memberCount: Math.max(2, memberCount),
        memberIds: seededFriends.map((f) => f.id),
        totalSpent: 0,
        balance: 0,
        memberBalances: seededFriends.map((f) => ({
          memberId: f.id,
          name: f.name,
          balance: 0,
        })),
        expenses: [],
        entries: [],
      };
      setGroups((prev) => [created, ...prev]);
      return created;
    },
    [friends, user]
  );

  const renameGroup = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setGroups((prev) =>
      prev.map((g) =>
        g.id === id ? { ...g, name: clean, initials: makeInitials(clean) } : g
      )
    );
  }, []);

  const toggleGroupMember = useCallback(
    (groupId: string, friendId: string) => {
      const friend = friends.find((f) => f.id === friendId);
      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== groupId) return g;
          const exists = g.memberIds.includes(friendId);
          const nextIds = exists
            ? g.memberIds.filter((id) => id !== friendId)
            : [...g.memberIds, friendId];

          let nextBalances: GroupMemberShare[] = g.memberBalances;
          if (exists) {
            nextBalances = g.memberBalances.filter(
              (m) => m.memberId !== friendId
            );
          } else if (friend) {
            nextBalances = [
              ...g.memberBalances,
              { memberId: friend.id, name: friend.name, balance: 0 },
            ];
          }

          return {
            ...g,
            memberIds: nextIds,
            memberCount: 1 + nextIds.length,
            memberBalances: nextBalances,
          };
        })
      );
    },
    [friends]
  );

  const deleteGroup = useCallback(
    (id: string) => {
      const targetGroup = groups.find((g) => g.id === id);
      setGroups((prev) => prev.filter((g) => g.id !== id));
      if (user && /^\d+$/.test(id)) {
        void archiveGroupDb(user.id, Number(id));
      }
      if (targetGroup) {
        for (const expense of targetGroup.expenses) {
          removeSyncedTransaction(`gexp:${id}:${expense.id}`);
        }
        for (const entry of targetGroup.entries) {
          removeSyncedTransaction(`split:Group:${id}:${entry.id}`);
        }
      }
    },
    [groups, removeSyncedTransaction, user]
  );

  const submitSplit = useCallback(
    (payload: SplitSubmitPayload) => {
      const stamp = Date.now();
      const entryData: Omit<SplitEntry, 'id'> = {
        title: payload.title,
        dateLabel: payload.dateLabel,
        amount: payload.amount,
        direction: payload.direction,
        accountId: payload.accountId,
        note: payload.note,
      };

      const computeNextBalance = (current: number) => {
        if (payload.direction === 'owed_to_you') return current + payload.amount;
        if (payload.direction === 'you_owe') return current - payload.amount;
        if (current > 0) return Math.max(0, current - payload.amount);
        if (current < 0) return Math.min(0, current + payload.amount);
        return 0;
      };

      let targetName = '';
      let prevBalance = 0;

      if (payload.targetKind === 'Friend') {
        const target = friends.find((f) => f.id === payload.targetId);
        if (!target) return;
        targetName = target.name;
        prevBalance = target.balance;
        const nextBalance = computeNextBalance(target.balance);
        const tempEntry: SplitEntry = { id: `sp-${stamp}`, ...entryData };

        setFriends((prev) =>
          prev.map((f) =>
            f.id === payload.targetId
              ? {
                  ...f,
                  balance: nextBalance,
                  lastActivity: `Last activity ${payload.dateLabel}`,
                  entries: [tempEntry, ...f.entries],
                }
              : f
          )
        );

        if (/^\d+$/.test(payload.targetId)) {
          void addSplitEntryDb(
            Number(payload.targetId),
            entryData,
            nextBalance
          ).then((savedEntry) => {
            setFriends((prev) =>
              prev.map((f) =>
                f.id === payload.targetId
                  ? {
                      ...f,
                      entries: f.entries.map((e) =>
                        e.id === tempEntry.id ? savedEntry : e
                      ),
                    }
                  : f
              )
            );
          });
        }
      } else {
        const target = groups.find((g) => g.id === payload.targetId);
        if (!target) return;
        targetName = target.name;
        prevBalance = target.balance;

        const memberCount = Math.max(2, target.memberCount);
        const perPerson = Math.round((payload.amount / memberCount) * 100) / 100;
        const impact =
          payload.direction === 'owed_to_you'
            ? payload.amount - perPerson
            : payload.direction === 'you_owe'
              ? -perPerson
              : prevBalance > 0
                ? -payload.amount
                : payload.amount;

        const newExpense: GroupExpense = {
          id: `ge-${stamp}`,
          title: payload.title,
          monthLabel: getMonthLabel(payload.dateLabel),
          dateShort: formatShortDate(payload.dateLabel),
          fullDate: payload.dateLabel,
          paidBy:
            payload.direction === 'owed_to_you'
              ? 'You'
              : target.memberBalances[0]?.name ?? 'Member',
          totalPaid: payload.amount,
          yourImpact: impact,
          involved: true,
          shares: [
            { name: 'You', amount: perPerson, isYou: true },
            ...target.memberBalances.map((m) => ({
              name: m.name,
              amount: perPerson,
            })),
          ],
        };

        const nextTotalSpent =
          payload.direction === 'settlement'
            ? target.totalSpent
            : target.totalSpent + payload.amount;
        const nextBalance = computeNextBalance(target.balance);
        const tempEntry: SplitEntry = { id: `sp-${stamp}`, ...entryData };

        setGroups((prev) =>
          prev.map((g) =>
            g.id === payload.targetId
              ? {
                  ...g,
                  balance: nextBalance,
                  totalSpent: nextTotalSpent,
                  expenses: [newExpense, ...g.expenses],
                  entries: [tempEntry, ...g.entries],
                }
              : g
          )
        );

        if (/^\d+$/.test(payload.targetId)) {
          void updateGroupStateDb(
            Number(payload.targetId),
            nextTotalSpent,
            nextBalance,
            target.memberBalances
          );
          void addGroupExpenseDb(
            Number(payload.targetId),
            newExpense,
            null,
            perPerson,
            parseDateLabelToKey(payload.dateLabel),
            payload.note
          );
        }
      }

      const dateKey = parseDateLabelToKey(payload.dateLabel);
      const sourceRef = `split:${payload.targetKind}:${payload.targetId}:sp-${stamp}`;

      if (payload.direction === 'owed_to_you') {
        recordExpenseTransaction({
          title: `${targetName} · ${payload.title}`,
          amount: payload.amount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          badge: 'Lent',
          kind: 'lending',
          emoji: SYSTEM_TX_META.lent.emoji,
          categoryId: 'lnd-lent',
          categoryName: 'Lent',
          categoryColor: SYSTEM_TX_META.lent.color,
          metaPrefix: 'Lent',
          note: payload.note,
          dateKey,
          sourceRef,
        });
      } else if (payload.direction === 'you_owe') {
        recordIncomeTransaction({
          title: `${targetName} · ${payload.title}`,
          amount: payload.amount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          badge: 'Borrowed',
          kind: 'lending',
          emoji: SYSTEM_TX_META.borrowed.emoji,
          categoryId: 'lnd-borrowed',
          categoryName: 'Borrowed',
          categoryColor: SYSTEM_TX_META.borrowed.color,
          metaPrefix: 'Borrowed',
          note: payload.note,
          dateKey,
          sourceRef,
        });
      } else if (prevBalance < 0) {
        recordExpenseTransaction({
          title: `Paid ${targetName}`,
          amount: payload.amount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          badge: 'Settled',
          kind: 'lending',
          emoji: SYSTEM_TX_META.settled.emoji,
          categoryId: 'lnd-settled',
          categoryName: 'Settled',
          categoryColor: SYSTEM_TX_META.settled.color,
          metaPrefix: 'Paid split',
          note: payload.note,
          dateKey,
          sourceRef,
        });
      } else {
        recordIncomeTransaction({
          title: `Received · ${targetName}`,
          amount: payload.amount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          badge: 'Received',
          kind: 'lending',
          emoji: SYSTEM_TX_META.settled.emoji,
          categoryId: 'lnd-settled',
          categoryName: 'Settled',
          categoryColor: SYSTEM_TX_META.settled.color,
          metaPrefix: 'Received split',
          note: payload.note,
          dateKey,
          sourceRef,
        });
      }
    },
    [friends, groups, recordExpenseTransaction, recordIncomeTransaction]
  );

  const markGroupSettled = useCallback(
    (groupId: string, accountId?: string) => {
      const target = groups.find((g) => g.id === groupId);
      if (!target || target.balance === 0) return;

      const amount = Math.abs(target.balance);
      const wasOwedToYou = target.balance > 0;
      const expId = `ge-${Date.now()}`;
      const fullDate = getTodayLabel();

      const settlementExpense: GroupExpense = {
        id: expId,
        title: wasOwedToYou ? 'Marked as received' : 'Settled balance',
        monthLabel: getMonthLabel(fullDate),
        dateShort: formatShortDate(fullDate),
        fullDate,
        paidBy: wasOwedToYou ? 'Group' : 'You',
        totalPaid: amount,
        yourImpact: wasOwedToYou ? -amount : amount,
        involved: true,
        shares: [{ name: 'You', amount, isYou: true }],
      };

      const zeroMembers = target.memberBalances.map((m) => ({
        ...m,
        balance: 0,
      }));

      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? {
                ...g,
                balance: 0,
                memberBalances: zeroMembers,
                expenses: [settlementExpense, ...g.expenses],
              }
            : g
        )
      );

      if (/^\d+$/.test(groupId)) {
        void updateGroupStateDb(
          Number(groupId),
          target.totalSpent,
          0,
          zeroMembers
        );
        void addGroupExpenseDb(
          Number(groupId),
          settlementExpense,
          null,
          0,
          TODAY_DATE_KEY
        );
      }

      const sourceRef = `gexp:${groupId}:${expId}`;
      if (wasOwedToYou) {
        recordIncomeTransaction({
          title: `Received · ${target.name}`,
          amount,
          accountId,
          skipBalanceUpdate: !accountId,
          badge: 'Settled',
          kind: 'lending',
          emoji: SYSTEM_TX_META.settled.emoji,
          categoryId: 'lnd-settled',
          categoryName: 'Settled',
          categoryColor: SYSTEM_TX_META.settled.color,
          metaPrefix: 'Received split',
          dateKey: TODAY_DATE_KEY,
          sourceRef,
        });
      } else {
        recordExpenseTransaction({
          title: `Paid · ${target.name}`,
          amount,
          accountId,
          skipBalanceUpdate: !accountId,
          badge: 'Settled',
          kind: 'lending',
          emoji: SYSTEM_TX_META.settled.emoji,
          categoryId: 'lnd-settled',
          categoryName: 'Settled',
          categoryColor: SYSTEM_TX_META.settled.color,
          metaPrefix: 'Paid split',
          dateKey: TODAY_DATE_KEY,
          sourceRef,
        });
      }
    },
    [groups, recordExpenseTransaction, recordIncomeTransaction]
  );

  const deleteGroupExpense = useCallback(
    (groupId: string, expenseId: string) => {
      const targetGroup = groups.find((g) => g.id === groupId);
      const targetExpense = targetGroup?.expenses.find(
        (e) => e.id === expenseId
      );
      if (!targetGroup || !targetExpense) return;

      const youPaid = targetExpense.paidBy === 'You';
      const nextMembers = targetGroup.memberBalances.map((m) => {
        const share = targetExpense.shares.find((s) => s.name === m.name);
        if (!share || share.amount <= 0) return m;
        if (youPaid) {
          return { ...m, balance: m.balance - share.amount };
        }
        if (m.name === targetExpense.paidBy) {
          const yourShare =
            targetExpense.shares.find((s) => s.isYou)?.amount ??
            Math.abs(targetExpense.yourImpact);
          return { ...m, balance: m.balance + yourShare };
        }
        return m;
      });
      const nextTotalSpent = Math.max(
        0,
        targetGroup.totalSpent - targetExpense.totalPaid
      );
      const nextBalance = targetGroup.balance - targetExpense.yourImpact;

      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== groupId) return g;
          return {
            ...g,
            totalSpent: nextTotalSpent,
            balance: nextBalance,
            memberBalances: nextMembers,
            expenses: g.expenses.filter((e) => e.id !== expenseId),
          };
        })
      );

      if (/^\d+$/.test(groupId)) {
        void updateGroupStateDb(
          Number(groupId),
          nextTotalSpent,
          nextBalance,
          nextMembers
        );
        if (/^\d+$/.test(expenseId)) {
          void deleteGroupExpenseDb(Number(groupId), Number(expenseId));
        }
      }

      const matchingEntry = targetGroup.entries.find(
        (e) =>
          e.title === targetExpense.title &&
          e.dateLabel === targetExpense.dateShort
      );
      const adjustments: BalanceAdjustment[] = [];
      if (youPaid && matchingEntry?.accountId) {
        adjustments.push({
          accountId: matchingEntry.accountId,
          delta: targetExpense.totalPaid,
        });
      }

      removeSyncedTransaction(`gexp:${groupId}:${expenseId}`, adjustments);
    },
    [groups, removeSyncedTransaction]
  );

  const submitIndividualSplit = useCallback(
    (payload: IndividualSplitPayload) => {
      const shortDate = formatShortDate(payload.dateLabel);
      const dateKey = parseDateLabelToKey(payload.dateLabel);
      const stamp = Date.now();

      if (payload.paidBy === 'you') {
        const shareById = new Map<string, number>();
        for (const item of payload.friendShares) {
          if (item.amount > 0) {
            shareById.set(item.friendId, item.amount);
          }
        }
        if (shareById.size === 0) return;

        const involvedNames = friends
          .filter((f) => shareById.has(f.id))
          .map((f) => f.name);

        setFriends((prev) =>
          prev.map((f, idx) => {
            const share = shareById.get(f.id);
            if (!share) return f;
            const entryData: Omit<SplitEntry, 'id'> = {
              title: payload.title,
              dateLabel: shortDate,
              amount: share,
              direction: 'owed_to_you',
              accountId: payload.accountId,
              note: payload.note,
            };
            const nextBal = f.balance + share;
            if (/^\d+$/.test(f.id)) {
              void addSplitEntryDb(Number(f.id), entryData, nextBal);
            }
            return {
              ...f,
              balance: nextBal,
              lastActivity: `Last activity ${shortDate}`,
              entries: [{ id: `se-${stamp}-${idx}`, ...entryData }, ...f.entries],
            };
          })
        );

        const friendLabel =
          involvedNames.length === 1
            ? involvedNames[0]
            : `${involvedNames.length} friends`;

        recordExpenseTransaction({
          title: payload.title,
          amount: payload.totalAmount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          badge: 'Split',
          kind: 'lending',
          emoji: payload.category?.emoji ?? SYSTEM_TX_META.split.emoji,
          categoryId: payload.category?.id ?? 'lnd-split',
          categoryName: payload.category?.name ?? 'Split Bill',
          categoryColor: payload.category?.color ?? SYSTEM_TX_META.split.color,
          metaPrefix: `Split with ${friendLabel}`,
          note: payload.note,
          personalShare: payload.yourShare > 0 ? payload.yourShare : undefined,
          dateKey,
          sourceRef: `split-ind:${stamp}`,
        });
      } else {
        const payerId = payload.paidBy;
        const payer = friends.find((f) => f.id === payerId);
        const shareToOwe = Math.max(0, Math.round(payload.yourShare * 100) / 100);
        if (!payer || shareToOwe <= 0) return;

        const entryId = `se-${stamp}`;
        const entryData: Omit<SplitEntry, 'id'> = {
          title: payload.title,
          dateLabel: shortDate,
          amount: shareToOwe,
          direction: 'you_owe',
          accountId: payload.accountId,
          note: payload.note,
        };
        const nextBal = payer.balance - shareToOwe;

        setFriends((prev) =>
          prev.map((f) =>
            f.id === payerId
              ? {
                  ...f,
                  balance: nextBal,
                  lastActivity: `Last activity ${shortDate}`,
                  entries: [{ id: entryId, ...entryData }, ...f.entries],
                }
              : f
          )
        );

        if (/^\d+$/.test(payerId)) {
          void addSplitEntryDb(Number(payerId), entryData, nextBal);
        }

        recordExpenseTransaction({
          title: payload.title,
          amount: shareToOwe,
          skipBalanceUpdate: true,
          badge: 'You owe',
          kind: 'lending',
          emoji: payload.category?.emoji ?? SYSTEM_TX_META.borrowed.emoji,
          categoryId: payload.category?.id ?? 'lnd-borrowed',
          categoryName: payload.category?.name ?? 'Borrowed',
          categoryColor:
            payload.category?.color ?? SYSTEM_TX_META.borrowed.color,
          metaPrefix: `${payer.name} paid`,
          note: payload.note,
          personalShare: shareToOwe > 0 ? shareToOwe : undefined,
          dateKey,
          sourceRef: `split:Friend:${payerId}:${entryId}`,
        });
      }
    },
    [friends, recordExpenseTransaction]
  );

  const submitGroupSplit = useCallback(
    (payload: GroupSplitPayload) => {
      const target = groups.find((g) => g.id === payload.groupId);
      if (!target) return;

      const shortDate = formatShortDate(payload.dateLabel);
      const dateKey = parseDateLabelToKey(payload.dateLabel);
      const monthLabel = getMonthLabel(payload.dateLabel);
      const stamp = Date.now();
      const youPaid = payload.paidBy === 'you';

      const shareByMemberId = new Map<string, number>();
      for (const s of payload.memberShares) {
        if (s.amount > 0) {
          shareByMemberId.set(s.memberId, s.amount);
        }
      }

      const payerMember = youPaid
        ? null
        : target.memberBalances.find((m) => m.memberId === payload.paidBy) ??
          null;

      const owedByOthers = payload.memberShares.reduce(
        (sum, s) => sum + Math.max(0, s.amount),
        0
      );
      const yourImpact = youPaid
        ? owedByOthers
        : -Math.max(0, Math.round(payload.yourShare * 100) / 100);

      const expenseId = `ge-${stamp}`;
      const newExpense: GroupExpense = {
        id: expenseId,
        title: payload.title,
        monthLabel,
        dateShort: shortDate,
        fullDate: payload.dateLabel,
        paidBy: youPaid ? 'You' : payerMember?.name ?? 'Member',
        totalPaid: payload.totalAmount,
        yourImpact,
        involved: true,
        shares: [
          { name: 'You', amount: payload.yourShare, isYou: true },
          ...payload.memberShares.map((s) => ({
            name: s.name,
            amount: s.amount,
          })),
        ],
      };

      const summaryEntry: SplitEntry = {
        id: `se-${stamp}`,
        title: payload.title,
        dateLabel: shortDate,
        amount: Math.abs(yourImpact),
        direction: yourImpact >= 0 ? 'owed_to_you' : 'you_owe',
        accountId: payload.accountId,
        note: payload.note,
      };

      const nextMembers = target.memberBalances.map((m) => {
        if (youPaid) {
          const delta = shareByMemberId.get(m.memberId) ?? 0;
          return delta > 0 ? { ...m, balance: m.balance + delta } : m;
        }
        if (m.memberId === payload.paidBy) {
          return {
            ...m,
            balance:
              Math.round(
                (m.balance - Math.max(0, Math.round(payload.yourShare * 100) / 100)) *
                  100
              ) / 100,
          };
        }
        return m;
      });
      const nextTotalSpent = target.totalSpent + payload.totalAmount;
      const nextBalance = target.balance + yourImpact;

      setGroups((prev) =>
        prev.map((g) =>
          g.id === payload.groupId
            ? {
                ...g,
                balance: nextBalance,
                totalSpent: nextTotalSpent,
                memberBalances: nextMembers,
                expenses: [newExpense, ...g.expenses],
                entries: [summaryEntry, ...g.entries],
              }
            : g
        )
      );

      if (/^\d+$/.test(payload.groupId)) {
        void updateGroupStateDb(
          Number(payload.groupId),
          nextTotalSpent,
          nextBalance,
          nextMembers
        );
        const payerFriendNum =
          !youPaid && /^\d+$/.test(payload.paidBy)
            ? Number(payload.paidBy)
            : null;
        void addGroupExpenseDb(
          Number(payload.groupId),
          newExpense,
          payerFriendNum,
          payload.yourShare,
          dateKey,
          payload.note
        );
      }

      const sourceRef = `gexp:${target.id}:${expenseId}`;
      if (youPaid) {
        recordExpenseTransaction({
          title: `${target.name} · ${payload.title}`,
          amount: payload.totalAmount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          badge: 'Split',
          kind: 'lending',
          emoji: payload.category?.emoji ?? SYSTEM_TX_META.split.emoji,
          categoryId: payload.category?.id ?? 'lnd-split',
          categoryName: payload.category?.name ?? 'Split Bill',
          categoryColor: payload.category?.color ?? SYSTEM_TX_META.split.color,
          metaPrefix: 'Group split',
          note: payload.note,
          personalShare: payload.yourShare > 0 ? payload.yourShare : undefined,
          dateKey,
          sourceRef,
        });
      } else if (payload.yourShare > 0) {
        recordExpenseTransaction({
          title: `${target.name} · ${payload.title}`,
          amount: payload.yourShare,
          skipBalanceUpdate: true,
          badge: 'You owe',
          kind: 'lending',
          emoji: payload.category?.emoji ?? SYSTEM_TX_META.borrowed.emoji,
          categoryId: payload.category?.id ?? 'lnd-borrowed',
          categoryName: payload.category?.name ?? 'Borrowed',
          categoryColor:
            payload.category?.color ?? SYSTEM_TX_META.borrowed.color,
          metaPrefix: `${payerMember?.name ?? 'Member'} paid`,
          note: payload.note,
          personalShare: payload.yourShare,
          dateKey,
          sourceRef,
        });
      }
    },
    [groups, recordExpenseTransaction]
  );

  return (
    <LendingContext.Provider
      value={{
        friends,
        groups,
        addFriend,
        renameFriend,
        deleteFriend,
        deleteFriendEntry,
        addGroup,
        renameGroup,
        toggleGroupMember,
        deleteGroup,
        submitSplit,
        submitIndividualSplit,
        submitGroupSplit,
        markGroupSettled,
        deleteGroupExpense,
      }}
    >
      {children}
    </LendingContext.Provider>
  );
}

export function useLending(): LendingContextValue {
  const ctx = useContext(LendingContext);
  if (!ctx) {
    throw new Error('useLending must be used within LendingProvider');
  }
  return ctx;
}
