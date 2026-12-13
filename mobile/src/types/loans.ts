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
