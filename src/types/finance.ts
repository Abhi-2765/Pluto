export type AccountKind = 'Saving' | 'Current' | 'Salary' | (string & {});

export interface BankAccount {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
  isPrimary?: boolean;
}

export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex';

export interface CreditCardItem {
  id: string;
  name: string;
  network: CardNetwork;
  last4: string;
  outstanding: number;
  limit: number;
  dueDay: number;
  billingDay: number;
}

export type LoanFrequency =
  | 'Weekly'
  | 'Monthly'
  | 'Quarterly'
  | 'Half-Yearly'
  | 'Yearly';

export interface LoanItem {
  id: string;
  name: string;
  outstanding: number;
  emiAmount: number;
  interestRate: number;
  interestPeriod: LoanFrequency;
  repaymentFrequency: LoanFrequency;
  dueDay: number;
  paidInstallments: number;
  totalInstallments: number;
  isCurrentPeriodPaid: boolean;
}

export type InvestmentCategory =
  | 'Mutual Funds'
  | 'Stocks'
  | 'ETFs'
  | 'Bonds'
  | 'Gold'
  | 'Silver'
  | 'F&O'
  | 'Commodities';

export type SipStatus = 'Active' | 'Skipped';
export type HoldingTxType = 'Buy' | 'SIP' | 'Sell';

export interface HoldingTransaction {
  id: string;
  dateLabel: string;
  type: HoldingTxType;
  amount: number; // positive amount; Sell subtracts from invested total
  accountId?: string;
  note?: string;
}

export interface InvestmentItem {
  id: string;
  name: string;
  category: InvestmentCategory;
  invested: number;
  isSip?: boolean;
  sipAmount?: number;
  sipStatus?: SipStatus;
  sipFrequency?: 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';
  nextSipLabel?: string;
  transactions: HoldingTransaction[];
}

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
  dateShort: string;  // e.g. '01 Dec'
  fullDate: string;   // e.g. '01 Dec 2026'
  paidBy: string;     // e.g. 'You' | 'Rohan'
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

export type TransactionTone =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'investment'
  | 'neutral';

export type TransactionIconKey =
  | 'coffee'
  | 'bag'
  | 'transfer'
  | 'income'
  | 'fuel'
  | 'car'
  | 'tv'
  | 'wifi';

export type LedgerFilterOption =
  | 'All'
  | 'Expenses'
  | 'Income'
  | 'Transfers'
  | 'Lent & Borrowed';

export type TransactionKind = 'expense' | 'income' | 'transfer' | 'lending';

export interface ActivityTransaction {
  id: string;
  title: string;
  meta: string;
  amount: number;
  tone: TransactionTone;
  showSign?: boolean;
  icon?: TransactionIconKey;
  badge?: string;
  kind?: TransactionKind;
  accountId?: string;
}

export interface DayActivity {
  dateKey: string; // YYYY-MM-DD
  spent: number;
  income: number;
  items: ActivityTransaction[];
  more: ActivityTransaction[];
}

export interface CategorySlice {
  label: string;
  pct: number;
  amount: number;
  color: string;
}

export interface TransactionGroup {
  label: string;
  items: ActivityTransaction[];
}

export interface MonthTransactions {
  key: string; // YYYY-MM
  label: string;
  spent: number;
  income: number;
  categories: CategorySlice[];
  groups: TransactionGroup[];
}

export type PlanFilterOption = 'Budgets' | 'Goals';

export type BudgetRecurrence =
  | 'One-time'
  | 'Weekly'
  | 'Monthly'
  | 'Quarterly'
  | 'Yearly';

export interface BudgetItem {
  id: string;
  name: string;
  recurrence: BudgetRecurrence;
  periodLabel: string;
  startDate?: string;
  endDate?: string;
  spent: number;
  limit: number;
}

export interface GoalItem {
  id: string;
  name: string;
  saved: number;
  target: number;
  whereSaving: string;
  monthlyPace?: number;
  targetDate: string;
}

export type TxModalType =
  | 'Expense'
  | 'Income'
  | 'Lent'
  | 'Borrowed'
  | 'Investment'
  | 'Transfer';

export type CategoryType = 'Expense' | 'Income' | 'Investment';

export type CategoryIconName =
  | 'utensils'
  | 'car'
  | 'shopping-bag'
  | 'receipt'
  | 'heart-pulse'
  | 'film'
  | 'graduation-cap'
  | 'home'
  | 'briefcase'
  | 'percent'
  | 'gift'
  | 'circle-dot'
  | 'coffee'
  | 'fuel'
  | 'smartphone'
  | 'zap'
  | 'plane'
  | 'dumbbell'
  | 'music'
  | 'book-open'
  | 'shirt'
  | 'laptop'
  | 'landmark'
  | 'trending-up';

export interface CategoryItem {
  id: string;
  name: string;
  type: CategoryType;
  icon: CategoryIconName;
  subCategories?: CategoryItem[];
}
