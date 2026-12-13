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
