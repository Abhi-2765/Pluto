import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { SplitSubmitPayload } from '@/components/lending/SplitModal';
import { SYSTEM_TX_META } from '@/utils/categories';
import { makeInitials } from '@/utils/lending';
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
  renameGroupDb,
  toggleGroupMemberDb,
  updateGroupExpenseDb,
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
  paymentMode?: string;
  note?: string;
  category?: CategoryItem;
}

interface LendingContextValue {
  friends: LedgerFriend[];
  groups: LedgerGroup[];
  addFriend: (
    name: string,
    contactMeta?: { contactId?: string; phone?: string }
  ) => Promise<LedgerFriend>;
  renameFriend: (id: string, name: string) => void;
  deleteFriend: (id: string) => void;
  deleteFriendEntry: (friendId: string, entryId: string) => void;
  addGroup: (
    name: string,
    memberCount: number,
    explicitFriendIds?: string[]
  ) => Promise<LedgerGroup>;
  renameGroup: (id: string, name: string) => void;
  toggleGroupMember: (groupId: string, friendId: string) => void;
  deleteGroup: (id: string) => void;
  submitSplit: (payload: SplitSubmitPayload) => void;
  submitIndividualSplit: (payload: IndividualSplitPayload) => void;
  submitGroupSplit: (payload: GroupSplitPayload) => void;
  markGroupSettled: (groupId: string, accountId?: string) => void;
  deleteGroupExpense: (groupId: string, expenseId: string) => void;
  updateGroupExpense: (
    groupId: string,
    expenseId: string,
    patch: {
      amount: number;
      title?: string;
      dateLabel?: string;
      note?: string;
      accountId?: string;
    }
  ) => void;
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
    adjustAccountBalanceOnly,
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
    async (
      name: string,
      contactMeta?: { contactId?: string; phone?: string }
    ) => {
      const cleanName = name.trim();
      const cleanContactId = contactMeta?.contactId?.trim();
      const cleanPhone = contactMeta?.phone?.trim();
      const normPhone = cleanPhone?.replace(/\D/g, '') ?? '';

      const existing = friends.find(
        (f) =>
          (cleanContactId && f.contactId === cleanContactId) ||
          (normPhone.length >= 7 &&
            f.phone?.replace(/\D/g, '') === normPhone)
      );
      if (existing) return existing;

      if (!user) {
        return {
          id: `fr-${Date.now()}`,
          name: cleanName,
          contactId: cleanContactId,
          phone: cleanPhone,
          balance: 0,
          lastActivity: 'Added today',
          entries: [],
        };
      }
      const created = await createFriendDb(user.id, cleanName, null, {
        contactId: cleanContactId,
        phone: cleanPhone,
      });
      setFriends((prev) => [created, ...prev]);
      return created;
    },
    [friends, user]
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
    async (
      name: string,
      memberCount: number,
      explicitFriendIds?: string[]
    ) => {
      const cleanName = name.trim();
      const extraCount = Math.max(1, memberCount - 1);
      const seededFriends = explicitFriendIds?.length
        ? friends.filter((f) => explicitFriendIds.includes(f.id))
        : friends.slice(0, extraCount);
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

  const renameGroup = useCallback(
    (id: string, name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const initials = makeInitials(clean);
      setGroups((prev) =>
        prev.map((g) => (g.id === id ? { ...g, name: clean, initials } : g))
      );
      if (user && /^\d+$/.test(id)) {
        void renameGroupDb(Number(id), clean, initials);
      }
    },
    [user]
  );

  const toggleGroupMember = useCallback(
    (groupId: string, friendId: string) => {
      const friend = friends.find((f) => f.id === friendId);
      const targetGroup = groups.find((g) => g.id === groupId);
      const exists = targetGroup?.memberIds.includes(friendId) ?? false;
      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== groupId) return g;
          const isMember = g.memberIds.includes(friendId);
          const nextIds = isMember
            ? g.memberIds.filter((id) => id !== friendId)
            : [...g.memberIds, friendId];

          let nextBalances: GroupMemberShare[] = g.memberBalances;
          if (isMember) {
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
      if (user && /^\d+$/.test(groupId) && /^\d+$/.test(friendId)) {
        void toggleGroupMemberDb(Number(groupId), Number(friendId), !exists);
      }
    },
    [friends, groups, user]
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

      const dateKey = parseDateLabelToKey(payload.dateLabel);
      const recordSplitLedgerTx = (sourceRef: string) => {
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
      };

      if (payload.targetKind === 'Friend') {
        const target = friends.find((f) => f.id === payload.targetId);
        if (!target) return;
        targetName = target.name;
        prevBalance = target.balance;
        const nextBalance = computeNextBalance(target.balance);
        const tempEntry: SplitEntry = { id: `sp-${stamp}`, ...entryData };
        const settlementPaidBy: 'user' | 'friend' | undefined =
          payload.direction === 'settlement'
            ? prevBalance < 0
              ? 'user'
              : 'friend'
            : undefined;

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

        if (user && /^\d+$/.test(payload.targetId)) {
          void addSplitEntryDb(
            Number(payload.targetId),
            entryData,
            nextBalance,
            settlementPaidBy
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
            recordSplitLedgerTx(
              `split:Friend:${payload.targetId}:${savedEntry.id}`
            );
          });
        } else {
          recordSplitLedgerTx(`split:Friend:${payload.targetId}:${tempEntry.id}`);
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

        const isSettlement = payload.direction === 'settlement';
        const paidByYou =
          payload.direction === 'owed_to_you' ||
          (isSettlement && prevBalance < 0);
        const newExpense: GroupExpense = {
          id: `ge-${stamp}`,
          title: payload.title,
          monthLabel: getMonthLabel(payload.dateLabel),
          dateShort: formatShortDate(payload.dateLabel),
          fullDate: payload.dateLabel,
          paidBy: paidByYou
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

        const nextTotalSpent = isSettlement
          ? target.totalSpent
          : target.totalSpent + payload.amount;
        const nextBalance = computeNextBalance(target.balance);
        const tempEntry: SplitEntry = { id: `ge-${stamp}`, ...entryData };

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

        if (user && /^\d+$/.test(payload.targetId)) {
          const accountIdNum =
            payload.accountId && /^\d+$/.test(payload.accountId)
              ? Number(payload.accountId)
              : null;
          void updateGroupStateDb(
            Number(payload.targetId),
            nextTotalSpent,
            nextBalance,
            target.memberBalances
          );
          void addGroupExpenseDb(
            Number(payload.targetId),
            newExpense,
            paidByYou ? user.id : null,
            perPerson,
            dateKey,
            payload.note,
            {
              accountId: accountIdNum,
              paidByName: newExpense.paidBy,
              isSettlement,
            }
          ).then((dbId) => {
            const realId = String(dbId);
            setGroups((prev) =>
              prev.map((g) =>
                g.id === payload.targetId
                  ? {
                      ...g,
                      expenses: g.expenses.map((e) =>
                        e.id === newExpense.id ? { ...e, id: realId } : e
                      ),
                      entries: g.entries.map((e) =>
                        e.id === tempEntry.id ? { ...e, id: realId } : e
                      ),
                    }
                  : g
              )
            );
            recordSplitLedgerTx(`gexp:${payload.targetId}:${realId}`);
          });
        } else {
          recordSplitLedgerTx(`gexp:${payload.targetId}:${newExpense.id}`);
        }
      }
    },
    [friends, groups, recordExpenseTransaction, recordIncomeTransaction, user]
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

      const recordSettlementTx = (sourceRef: string) => {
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
      };

      if (user && /^\d+$/.test(groupId)) {
        const accountIdNum =
          accountId && /^\d+$/.test(accountId) ? Number(accountId) : null;
        void updateGroupStateDb(
          Number(groupId),
          target.totalSpent,
          0,
          zeroMembers
        );
        void addGroupExpenseDb(
          Number(groupId),
          settlementExpense,
          wasOwedToYou ? null : user.id,
          0,
          TODAY_DATE_KEY,
          undefined,
          {
            accountId: accountIdNum,
            paidByName: settlementExpense.paidBy,
            isSettlement: true,
          }
        ).then((dbId) => {
          const realId = String(dbId);
          setGroups((prev) =>
            prev.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    expenses: g.expenses.map((e) =>
                      e.id === expId ? { ...e, id: realId } : e
                    ),
                  }
                : g
            )
          );
          recordSettlementTx(`gexp:${groupId}:${realId}`);
        });
      } else {
        recordSettlementTx(`gexp:${groupId}:${expId}`);
      }
    },
    [groups, recordExpenseTransaction, recordIncomeTransaction, user]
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
            entries: g.entries.filter((e) => e.id !== expenseId),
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
          e.id === expenseId ||
          (e.title === targetExpense.title &&
            e.dateLabel === targetExpense.dateShort)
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

  const updateGroupExpense = useCallback(
    (
      groupId: string,
      expenseId: string,
      patch: {
        amount: number;
        title?: string;
        dateLabel?: string;
        note?: string;
        accountId?: string;
      }
    ) => {
      const targetGroup = groups.find((g) => g.id === groupId);
      const targetExpense = targetGroup?.expenses.find(
        (e) => e.id === expenseId
      );
      if (!targetGroup || !targetExpense) return;

      const round2 = (v: number) => Math.round(v * 100) / 100;
      const youPaid = targetExpense.paidBy === 'You';
      const nextAmount = Math.max(0, round2(patch.amount));

      let nextTotalPaid = targetExpense.totalPaid;
      let nextShares = targetExpense.shares;
      let nextYourImpact = targetExpense.yourImpact;

      if (youPaid) {
        nextTotalPaid = nextAmount;
        const activeNames = targetExpense.shares
          .filter((s) => s.amount > 0)
          .map((s) => s.name);
        const splitNames =
          activeNames.length > 0
            ? activeNames
            : targetExpense.shares.map((s) => s.name);

        const totalPaise = Math.round(nextAmount * 100);
        const base =
          splitNames.length > 0 ? Math.floor(totalPaise / splitNames.length) : 0;
        const rem = totalPaise - base * splitNames.length;
        const newShareByName = new Map<string, number>();
        splitNames.forEach((name, idx) => {
          newShareByName.set(name, (base + (idx < rem ? 1 : 0)) / 100);
        });

        nextShares = targetExpense.shares.map((s) => ({
          ...s,
          amount: newShareByName.get(s.name) ?? 0,
        }));
        const nextYourShare =
          nextShares.find((s) => s.isYou)?.amount ?? 0;
        nextYourImpact = round2(nextTotalPaid - nextYourShare);
      } else {
        const oldYourShare =
          targetExpense.shares.find((s) => s.isYou)?.amount ??
          Math.abs(targetExpense.yourImpact);
        const deltaYourShare = round2(nextAmount - oldYourShare);
        nextTotalPaid = Math.max(
          0,
          round2(targetExpense.totalPaid + deltaYourShare)
        );
        nextShares = targetExpense.shares.map((s) =>
          s.isYou ? { ...s, amount: nextAmount } : s
        );
        nextYourImpact = -nextAmount;
      }

      const nextMembers = targetGroup.memberBalances.map((m) => {
        if (youPaid) {
          const oldShare =
            targetExpense.shares.find((s) => s.name === m.name)?.amount ?? 0;
          const newShare =
            nextShares.find((s) => s.name === m.name)?.amount ?? 0;
          const delta = round2(newShare - oldShare);
          return delta !== 0
            ? { ...m, balance: round2(m.balance + delta) }
            : m;
        }
        if (m.name === targetExpense.paidBy) {
          const oldYourShare =
            targetExpense.shares.find((s) => s.isYou)?.amount ??
            Math.abs(targetExpense.yourImpact);
          const deltaYourShare = round2(nextAmount - oldYourShare);
          return deltaYourShare !== 0
            ? { ...m, balance: round2(m.balance - deltaYourShare) }
            : m;
        }
        return m;
      });

      const nextTotalSpent = Math.max(
        0,
        round2(targetGroup.totalSpent - targetExpense.totalPaid + nextTotalPaid)
      );
      const nextBalance = round2(
        targetGroup.balance - targetExpense.yourImpact + nextYourImpact
      );
      const nextTitle = patch.title?.trim() || targetExpense.title;
      const nextFullDate = patch.dateLabel ?? targetExpense.fullDate;
      const nextDateShort = patch.dateLabel
        ? formatShortDate(patch.dateLabel)
        : targetExpense.dateShort;
      const nextMonthLabel = patch.dateLabel
        ? getMonthLabel(patch.dateLabel)
        : targetExpense.monthLabel;

      const updatedExpense: GroupExpense = {
        ...targetExpense,
        title: nextTitle,
        fullDate: nextFullDate,
        dateShort: nextDateShort,
        monthLabel: nextMonthLabel,
        totalPaid: nextTotalPaid,
        yourImpact: nextYourImpact,
        shares: nextShares,
      };

      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== groupId) return g;
          return {
            ...g,
            totalSpent: nextTotalSpent,
            balance: nextBalance,
            memberBalances: nextMembers,
            expenses: g.expenses.map((e) =>
              e.id === expenseId ? updatedExpense : e
            ),
            entries: g.entries.map((entry) =>
              entry.id === expenseId ||
              (entry.title === targetExpense.title &&
                entry.dateLabel === targetExpense.dateShort)
                ? {
                    ...entry,
                    title: nextTitle,
                    dateLabel: nextDateShort,
                    amount: Math.abs(nextYourImpact),
                    direction:
                      nextYourImpact >= 0 ? 'owed_to_you' : 'you_owe',
                    accountId: patch.accountId ?? entry.accountId,
                    note: patch.note ?? entry.note,
                  }
                : entry
            ),
          };
        })
      );

      const nextYourShareVal =
        nextShares.find((s) => s.isYou)?.amount ?? 0;
      const nextDateKey = parseDateLabelToKey(nextFullDate);

      if (user && /^\d+$/.test(groupId)) {
        void updateGroupStateDb(
          Number(groupId),
          nextTotalSpent,
          nextBalance,
          nextMembers
        );
        if (/^\d+$/.test(expenseId)) {
          void updateGroupExpenseDb(
            Number(groupId),
            Number(expenseId),
            updatedExpense,
            nextYourShareVal,
            nextDateKey,
            patch.note
          );
        }
      }

      const matchingEntry = targetGroup.entries.find(
        (e) =>
          e.id === expenseId ||
          (e.title === targetExpense.title &&
            e.dateLabel === targetExpense.dateShort)
      );
      const effectiveAccountId = patch.accountId ?? matchingEntry?.accountId;
      if (youPaid && effectiveAccountId && nextTotalPaid !== targetExpense.totalPaid) {
        adjustAccountBalanceOnly(
          effectiveAccountId,
          round2(targetExpense.totalPaid - nextTotalPaid)
        );
      }
      const sourceRef = `gexp:${groupId}:${expenseId}`;
      if (youPaid) {
        recordExpenseTransaction({
          title: `${targetGroup.name} · ${nextTitle}`,
          amount: nextTotalPaid,
          accountId: effectiveAccountId,
          skipBalanceUpdate: true,
          kind: 'expense',
          tone: 'expense',
          emoji: SYSTEM_TX_META.expense.emoji,
          categoryId: 'exp-misc',
          categoryName: 'Expense',
          categoryColor: SYSTEM_TX_META.expense.color,
          metaPrefix: 'Expense',
          note: patch.note ?? matchingEntry?.note,
          dateKey: nextDateKey,
          sourceRef,
        });
      }
    },
    [
      adjustAccountBalanceOnly,
      groups,
      recordExpenseTransaction,
      user,
    ]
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

        const friendLabel =
          involvedNames.length === 1
            ? involvedNames[0]
            : `${involvedNames.length} friends`;

        const recordIndTx = (sourceRef: string) => {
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
            sourceRef,
          });
        };

        const pendingDbSaves: Promise<{ friendId: string; tempId: string; saved: SplitEntry }>[] = [];
        const tempEntriesByFriend = new Map<string, { tempId: string; entryData: Omit<SplitEntry, 'id'>; nextBal: number }>();

        friends.forEach((f, idx) => {
          const share = shareById.get(f.id);
          if (!share) return;
          const entryData: Omit<SplitEntry, 'id'> = {
            title: payload.title,
            dateLabel: shortDate,
            amount: share,
            direction: 'owed_to_you',
            accountId: payload.accountId,
            note: payload.note,
          };
          const tempId = `se-${stamp}-${idx}`;
          const nextBal = f.balance + share;
          tempEntriesByFriend.set(f.id, { tempId, entryData, nextBal });
          if (user && /^\d+$/.test(f.id)) {
            pendingDbSaves.push(
              addSplitEntryDb(Number(f.id), entryData, nextBal).then((saved) => ({
                friendId: f.id,
                tempId,
                saved,
              }))
            );
          }
        });

        setFriends((prev) =>
          prev.map((f) => {
            const item = tempEntriesByFriend.get(f.id);
            if (!item) return f;
            return {
              ...f,
              balance: item.nextBal,
              lastActivity: `Last activity ${shortDate}`,
              entries: [{ id: item.tempId, ...item.entryData }, ...f.entries],
            };
          })
        );

        if (pendingDbSaves.length > 0) {
          void Promise.all(pendingDbSaves).then((results) => {
            setFriends((prev) =>
              prev.map((f) => {
                const match = results.find((r) => r.friendId === f.id);
                if (!match) return f;
                return {
                  ...f,
                  entries: f.entries.map((e) =>
                    e.id === match.tempId ? match.saved : e
                  ),
                };
              })
            );
            const singleResult = results.length === 1 && shareById.size === 1 ? results[0] : null;
            recordIndTx(
              singleResult
                ? `split:Friend:${singleResult.friendId}:${singleResult.saved.id}`
                : `split-ind:${stamp}`
            );
          });
        } else {
          const onlyFriendId =
            shareById.size === 1 ? Array.from(shareById.keys())[0] : null;
          const onlyTempId = onlyFriendId
            ? tempEntriesByFriend.get(onlyFriendId)?.tempId
            : null;
          recordIndTx(
            onlyFriendId && onlyTempId
              ? `split:Friend:${onlyFriendId}:${onlyTempId}`
              : `split-ind:${stamp}`
          );
        }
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

        const recordOweTx = (resolvedEntryId: string) => {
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
            sourceRef: `split:Friend:${payerId}:${resolvedEntryId}`,
          });
        };

        if (user && /^\d+$/.test(payerId)) {
          void addSplitEntryDb(Number(payerId), entryData, nextBal).then(
            (savedEntry) => {
              setFriends((prev) =>
                prev.map((f) =>
                  f.id === payerId
                    ? {
                        ...f,
                        entries: f.entries.map((e) =>
                          e.id === entryId ? savedEntry : e
                        ),
                      }
                    : f
                )
              );
              recordOweTx(savedEntry.id);
            }
          );
        } else {
          recordOweTx(entryId);
        }
      }
    },
    [friends, recordExpenseTransaction, user]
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
        id: expenseId,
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

      const recordGroupTx = (resolvedExpenseId: string) => {
        if (!youPaid) return;
        const sourceRef = `gexp:${target.id}:${resolvedExpenseId}`;
        recordExpenseTransaction({
          title: `${target.name} · ${payload.title}`,
          amount: payload.totalAmount,
          accountId: payload.accountId,
          skipBalanceUpdate: !payload.accountId,
          kind: 'expense',
          tone: 'expense',
          emoji: payload.category?.emoji ?? SYSTEM_TX_META.expense.emoji,
          categoryId: payload.category?.id ?? 'exp-misc',
          categoryName: payload.category?.name ?? 'Expense',
          categoryColor: payload.category?.color ?? SYSTEM_TX_META.expense.color,
          metaPrefix: payload.paymentMode ?? 'Expense',
          note: payload.note,
          dateKey,
          sourceRef,
        });
      };

      if (user && /^\d+$/.test(payload.groupId)) {
        const accountIdNum =
          payload.accountId && /^\d+$/.test(payload.accountId)
            ? Number(payload.accountId)
            : null;
        void updateGroupStateDb(
          Number(payload.groupId),
          nextTotalSpent,
          nextBalance,
          nextMembers
        );
        void addGroupExpenseDb(
          Number(payload.groupId),
          newExpense,
          youPaid ? user.id : null,
          payload.yourShare,
          dateKey,
          payload.note,
          {
            accountId: accountIdNum,
            paidByName: newExpense.paidBy,
            isSettlement: false,
          }
        ).then((dbId) => {
          const realId = String(dbId);
          setGroups((prev) =>
            prev.map((g) =>
              g.id === payload.groupId
                ? {
                    ...g,
                    expenses: g.expenses.map((e) =>
                      e.id === expenseId ? { ...e, id: realId } : e
                    ),
                    entries: g.entries.map((e) =>
                      e.id === summaryEntry.id ? { ...e, id: realId } : e
                    ),
                  }
                : g
            )
          );
          recordGroupTx(realId);
        });
      } else {
        recordGroupTx(expenseId);
      }
    },
    [groups, recordExpenseTransaction, user]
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
        updateGroupExpense,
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
