export type SplitDirection = 'owed_to_you' | 'you_owe' | 'settlement';

export interface SplitEntry {
  id: string;
  title: string;
  dateLabel: string;
  amount: number;
  direction: SplitDirection;
  accountId?: string;
  note?: string;
}

export interface LedgerFriend {
  id: string;
  name: string;
  contactId?: string;
  phone?: string;
  balance: number; // >0: owes you, <0: you owe, 0: settled
  lastActivity: string;
  entries: SplitEntry[];
}

export interface GroupMemberShare {
  memberId: string;
  name: string;
  balance: number; // >0: owes you, <0: you owe, 0: settled
}

export interface GroupExpenseShare {
  name: string;
  amount: number;
  isYou?: boolean;
}

export interface GroupExpense {
  id: string;
  title: string;
  monthLabel: string; // e.g. 'DECEMBER 2026'
  dateShort: string; // e.g. '01 Dec'
  fullDate: string; // e.g. '01 Dec 2026'
  paidBy: string; // e.g. 'You' | 'Rohan'
  totalPaid: number;
  yourImpact: number; // +owed to you, -you owe, 0 if not involved
  involved: boolean;
  attachment?: string;
  shares: GroupExpenseShare[];
}

export interface LedgerGroup {
  id: string;
  name: string;
  initials: string;
  memberCount: number;
  memberIds: string[];
  totalSpent: number;
  balance: number; // >0: owes you, <0: you owe, 0: settled
  memberBalances: GroupMemberShare[];
  expenses: GroupExpense[];
  entries: SplitEntry[];
}

export interface SplitSubmitPayload {
  targetKind: 'Friend' | 'Group';
  targetId: string;
  title: string;
  amount: number;
  direction: SplitDirection;
  dateLabel: string;
  accountId?: string;
  note?: string;
}
