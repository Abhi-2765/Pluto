export type AccountKind = 'Saving' | 'Current' | 'Salary' | (string & {});

export interface BankAccount {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
  isPrimary?: boolean;
}

export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex' | 'Other';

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
