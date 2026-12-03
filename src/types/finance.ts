export type AccountKind = 'SAVINGS' | 'SALARY' | 'CURRENT';

export interface BankAccount {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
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
