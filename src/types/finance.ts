export type AccountKind = 'SAVINGS' | 'SALARY' | 'CURRENT';

export interface BankAccount {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
}

export type TransactionTone = 'expense' | 'income' | 'transfer' | 'investment' | 'neutral';

export interface ActivityTransaction {
  id: string;
  title: string;
  meta: string;
  amount: number;
  tone: TransactionTone;
  showSign?: boolean;
}

export interface DayActivity {
  dateKey: string; // YYYY-MM-DD
  spent: number;
  income: number;
  items: ActivityTransaction[];
  more: ActivityTransaction[];
}
