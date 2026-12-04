import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';

import type { SplitSubmitPayload } from '@/components/lending/SplitModal';
import {
  makeInitials,
  MOCK_LEDGER_FRIENDS,
  MOCK_LEDGER_GROUPS,
} from '@/data/mockLending';
import { useAccounts } from '@/hooks/useAccounts';
import type {
  GroupExpense,
  GroupMemberShare,
  LedgerFriend,
  LedgerGroup,
  SplitEntry,
} from '@/types/finance';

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
}

interface LendingContextValue {
  friends: LedgerFriend[];
  groups: LedgerGroup[];
  addFriend: (name: string) => LedgerFriend;
  renameFriend: (id: string, name: string) => void;
  deleteFriend: (id: string) => void;
  deleteFriendEntry: (friendId: string, entryId: string) => void;
  addGroup: (name: string, memberCount: number) => LedgerGroup;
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
  const upper = dateLabel.toUpperCase();
  if (upper.includes('NOV')) return 'NOVEMBER 2026';
  if (upper.includes('OCT')) return 'OCTOBER 2026';
  return 'DECEMBER 2026';
}

export function LendingProvider({ children }: { children: React.ReactNode }) {
  const { recordExpenseTransaction, recordIncomeTransaction } = useAccounts();

  const [friends, setFriends] = useState<LedgerFriend[]>(MOCK_LEDGER_FRIENDS);
  const [groups, setGroups] = useState<LedgerGroup[]>(MOCK_LEDGER_GROUPS);

  const addFriend = useCallback((name: string) => {
    const created: LedgerFriend = {
      id: `fr-${Date.now()}`,
      name: name.trim(),
      balance: 0,
      lastActivity: 'Added today',
      entries: [],
    };
    setFriends((prev) => [created, ...prev]);
    return created;
  }, []);

  const renameFriend = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setFriends((prev) =>
      prev.map((f) => (f.id === id ? { ...f, name: trimmed } : f))
    );
  }, []);

  const deleteFriend = useCallback((id: string) => {
    setFriends((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const deleteFriendEntry = useCallback((friendId: string, entryId: string) => {
    setFriends((prev) =>
      prev.map((f) => {
        if (f.id !== friendId) return f;
        const target = f.entries.find((e) => e.id === entryId);
        if (!target) return f;
        const remaining = f.entries.filter((e) => e.id !== entryId);

        let delta = 0;
        if (target.direction === 'owed_to_you') {
          delta = -target.amount;
        } else if (target.direction === 'you_owe') {
          delta = target.amount;
        } else {
          const remainingNet = remaining.reduce(
            (sum, e) =>
              sum +
              (e.direction === 'owed_to_you'
                ? e.amount
                : e.direction === 'you_owe'
                  ? -e.amount
                  : 0),
            0
          );
          if (f.balance !== 0) {
            delta = f.balance > 0 ? target.amount : -target.amount;
          } else if (remainingNet !== 0) {
            delta = remainingNet > 0 ? target.amount : -target.amount;
          }
        }

        return {
          ...f,
          balance: f.balance + delta,
          entries: remaining,
        };
      })
    );
  }, []);

  const addGroup = useCallback(
    (name: string, memberCount: number) => {
      const cleanName = name.trim();
      const extraCount = Math.max(1, memberCount - 1);
      const seededFriends = friends.slice(0, extraCount);
      const created: LedgerGroup = {
        id: `grp-${Date.now()}`,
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
    [friends]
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

  const deleteGroup = useCallback((id: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const submitSplit = useCallback(
    (payload: SplitSubmitPayload) => {
      const newEntry: SplitEntry = {
        id: `sp-${Date.now()}`,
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
        setFriends((prev) =>
          prev.map((f) =>
            f.id === payload.targetId
              ? {
                  ...f,
                  balance: computeNextBalance(f.balance),
                  lastActivity: `Last activity ${payload.dateLabel}`,
                  entries: [newEntry, ...f.entries],
                }
              : f
          )
        );
      } else {
        const target = groups.find((g) => g.id === payload.targetId);
        if (!target) return;
        targetName = target.name;
        prevBalance = target.balance;

        const memberCount = Math.max(2, target.memberCount);
        const perPerson = Math.round(payload.amount / memberCount);
        const impact =
          payload.direction === 'owed_to_you'
            ? payload.amount - perPerson
            : payload.direction === 'you_owe'
              ? -perPerson
              : prevBalance > 0
                ? -payload.amount
                : payload.amount;

        const newExpense: GroupExpense = {
          id: `ge-${Date.now()}`,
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

        setGroups((prev) =>
          prev.map((g) =>
            g.id === payload.targetId
              ? {
                  ...g,
                  balance: computeNextBalance(g.balance),
                  totalSpent:
                    payload.direction === 'settlement'
                      ? g.totalSpent
                      : g.totalSpent + payload.amount,
                  expenses: [newExpense, ...g.expenses],
                  entries: [newEntry, ...g.entries],
                }
              : g
          )
        );
      }

      if (payload.accountId) {
        if (payload.direction === 'owed_to_you') {
          recordExpenseTransaction({
            title: `${targetName} · ${payload.title}`,
            amount: payload.amount,
            accountId: payload.accountId,
            badge: 'Lent',
            metaPrefix: 'Lent',
          });
        } else if (payload.direction === 'you_owe') {
          recordIncomeTransaction({
            title: `${targetName} · ${payload.title}`,
            amount: payload.amount,
            accountId: payload.accountId,
            badge: 'Borrowed',
            metaPrefix: 'Borrowed',
          });
        } else if (prevBalance < 0) {
          recordExpenseTransaction({
            title: `Settled · ${targetName}`,
            amount: payload.amount,
            accountId: payload.accountId,
            badge: 'Settled',
            metaPrefix: 'Paid split',
          });
        } else {
          recordIncomeTransaction({
            title: `Settled · ${targetName}`,
            amount: payload.amount,
            accountId: payload.accountId,
            badge: 'Settled',
            metaPrefix: 'Received split',
          });
        }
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

      const settlementExpense: GroupExpense = {
        id: `ge-${Date.now()}`,
        title: wasOwedToYou ? 'Marked as received' : 'Settled balance',
        monthLabel: 'DECEMBER 2026',
        dateShort: '04 Dec',
        fullDate: '04 Dec 2026',
        paidBy: wasOwedToYou ? 'Group' : 'You',
        totalPaid: amount,
        yourImpact: wasOwedToYou ? -amount : amount,
        involved: true,
        shares: [
          { name: 'You', amount, isYou: true },
        ],
      };

      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? {
                ...g,
                balance: 0,
                memberBalances: g.memberBalances.map((m) => ({
                  ...m,
                  balance: 0,
                })),
                expenses: [settlementExpense, ...g.expenses],
              }
            : g
        )
      );

      if (accountId) {
        if (wasOwedToYou) {
          recordIncomeTransaction({
            title: `Settled · ${target.name}`,
            amount,
            accountId,
            badge: 'Settled',
            metaPrefix: 'Received split',
          });
        } else {
          recordExpenseTransaction({
            title: `Settled · ${target.name}`,
            amount,
            accountId,
            badge: 'Settled',
            metaPrefix: 'Paid split',
          });
        }
      }
    },
    [groups, recordExpenseTransaction, recordIncomeTransaction]
  );

  const deleteGroupExpense = useCallback(
    (groupId: string, expenseId: string) => {
      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== groupId) return g;
          const target = g.expenses.find((e) => e.id === expenseId);
          if (!target) return g;
          return {
            ...g,
            totalSpent: Math.max(0, g.totalSpent - target.totalPaid),
            balance: g.balance - target.yourImpact,
            expenses: g.expenses.filter((e) => e.id !== expenseId),
          };
        })
      );
    },
    []
  );

  const submitIndividualSplit = useCallback(
    (payload: IndividualSplitPayload) => {
      const shortDate = formatShortDate(payload.dateLabel);
      const stamp = Date.now();

      if (payload.paidBy === 'you') {
        const shareById = new Map<string, number>();
        for (const item of payload.friendShares) {
          if (item.amount > 0) {
            shareById.set(item.friendId, item.amount);
          }
        }
        if (shareById.size === 0) return;

        setFriends((prev) =>
          prev.map((f, idx) => {
            const share = shareById.get(f.id);
            if (!share) return f;
            const entry: SplitEntry = {
              id: `se-${stamp}-${idx}`,
              title: payload.title,
              dateLabel: shortDate,
              amount: share,
              direction: 'owed_to_you',
              accountId: payload.accountId,
              note: payload.note,
            };
            return {
              ...f,
              balance: f.balance + share,
              lastActivity: `Last activity ${shortDate}`,
              entries: [entry, ...f.entries],
            };
          })
        );

        if (payload.accountId) {
          recordExpenseTransaction({
            title: payload.title,
            amount: payload.totalAmount,
            accountId: payload.accountId,
            badge: 'Split',
            metaPrefix: 'Paid split',
          });
        }
      } else {
        const payerId = payload.paidBy;
        const shareToOwe = Math.max(0, Math.round(payload.yourShare));
        if (shareToOwe <= 0) return;

        setFriends((prev) =>
          prev.map((f) => {
            if (f.id !== payerId) return f;
            const entry: SplitEntry = {
              id: `se-${stamp}`,
              title: payload.title,
              dateLabel: shortDate,
              amount: shareToOwe,
              direction: 'you_owe',
              accountId: payload.accountId,
              note: payload.note,
            };
            return {
              ...f,
              balance: f.balance - shareToOwe,
              lastActivity: `Last activity ${shortDate}`,
              entries: [entry, ...f.entries],
            };
          })
        );
      }
    },
    [recordExpenseTransaction]
  );

  const submitGroupSplit = useCallback(
    (payload: GroupSplitPayload) => {
      const target = groups.find((g) => g.id === payload.groupId);
      if (!target) return;

      const shortDate = formatShortDate(payload.dateLabel);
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
        : -Math.max(0, Math.round(payload.yourShare));

      const newExpense: GroupExpense = {
        id: `ge-${stamp}`,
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

      setGroups((prev) =>
        prev.map((g) => {
          if (g.id !== payload.groupId) return g;
          return {
            ...g,
            balance: g.balance + yourImpact,
            totalSpent: g.totalSpent + payload.totalAmount,
            memberBalances: g.memberBalances.map((m) => {
              if (youPaid) {
                const delta = shareByMemberId.get(m.memberId) ?? 0;
                return delta > 0 ? { ...m, balance: m.balance + delta } : m;
              }
              if (m.memberId === payload.paidBy) {
                return {
                  ...m,
                  balance: m.balance - Math.max(0, Math.round(payload.yourShare)),
                };
              }
              return m;
            }),
            expenses: [newExpense, ...g.expenses],
            entries: [summaryEntry, ...g.entries],
          };
        })
      );

      if (youPaid && payload.accountId) {
        recordExpenseTransaction({
          title: `${target.name} · ${payload.title}`,
          amount: payload.totalAmount,
          accountId: payload.accountId,
          badge: 'Split',
          metaPrefix: 'Group split',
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
