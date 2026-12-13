import type { LoanFrequency, LoanItem } from '@/types/finance';

export const LOAN_FREQUENCIES: readonly LoanFrequency[] = [
  'Weekly',
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
];

export const INTEREST_PERIODS: readonly LoanFrequency[] = [
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
];

export function getFrequencyUnit(frequency: LoanFrequency): string {
  switch (frequency) {
    case 'Weekly':
      return 'wk';
    case 'Monthly':
      return 'mo';
    case 'Quarterly':
      return 'qtr';
    case 'Half-Yearly':
      return '6m';
    case 'Yearly':
      return 'yr';
  }
}

function getLoanMonthlyEmi(loan: LoanItem): number {
  switch (loan.repaymentFrequency) {
    case 'Weekly':
      return Math.round((loan.emiAmount * 52) / 12);
    case 'Monthly':
      return loan.emiAmount;
    case 'Quarterly':
      return Math.round(loan.emiAmount / 3);
    case 'Half-Yearly':
      return Math.round(loan.emiAmount / 6);
    case 'Yearly':
      return Math.round(loan.emiAmount / 12);
  }
}

export function computeMonthlyEquivalentEmi(loans: LoanItem[]): number {
  return loans.reduce((sum, loan) => sum + getLoanMonthlyEmi(loan), 0);
}

function getMonthsPerInstallment(frequency: LoanFrequency): number {
  switch (frequency) {
    case 'Weekly':
      return 12 / 52;
    case 'Monthly':
      return 1;
    case 'Quarterly':
      return 3;
    case 'Half-Yearly':
      return 6;
    case 'Yearly':
      return 12;
  }
}

export function computeDebtFreeLabel(loans: LoanItem[]): string {
  const maxMonths = loans.reduce((max, loan) => {
    const remaining = Math.max(0, loan.totalInstallments - loan.paidInstallments);
    const months = Math.ceil(
      remaining * getMonthsPerInstallment(loan.repaymentFrequency)
    );
    return Math.max(max, months);
  }, 0);

  if (maxMonths === 0) return 'Debt free';
  const target = new Date();
  target.setMonth(target.getMonth() + maxMonths);
  return target.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}
