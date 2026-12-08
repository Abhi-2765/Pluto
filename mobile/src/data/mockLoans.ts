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

export const MOCK_LOANS: LoanItem[] = [
  {
    id: 'loan-car',
    name: 'Car Loan · HDFC',
    outstanding: 310000,
    emiAmount: 18500,
    interestRate: 8.9,
    interestPeriod: 'Yearly',
    repaymentFrequency: 'Monthly',
    dueDay: 7,
    paidInstallments: 18,
    totalInstallments: 36,
    isCurrentPeriodPaid: false,
  },
  {
    id: 'loan-macbook',
    name: 'MacBook No-Cost EMI',
    outstanding: 16800,
    emiAmount: 4200,
    interestRate: 0,
    interestPeriod: 'Monthly',
    repaymentFrequency: 'Monthly',
    dueDay: 12,
    paidInstallments: 5,
    totalInstallments: 9,
    isCurrentPeriodPaid: true,
  },
  {
    id: 'loan-edu',
    name: 'Education Loan',
    outstanding: 155200,
    emiAmount: 12000,
    interestRate: 9.5,
    interestPeriod: 'Yearly',
    repaymentFrequency: 'Monthly',
    dueDay: 15,
    paidInstallments: 14,
    totalInstallments: 24,
    isCurrentPeriodPaid: false,
  },
];

const SHORT_UNIT: Record<LoanFrequency, string> = {
  Weekly: 'wk',
  Monthly: 'mo',
  Quarterly: 'qtr',
  'Half-Yearly': '6mo',
  Yearly: 'yr',
};

const MONTHS_PER_CYCLE: Record<LoanFrequency, number> = {
  Weekly: 1 / 4.33,
  Monthly: 1,
  Quarterly: 3,
  'Half-Yearly': 6,
  Yearly: 12,
};

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function getFrequencyUnit(freq: LoanFrequency): string {
  return SHORT_UNIT[freq];
}

export function computeMonthlyEquivalentEmi(loans: LoanItem[]): number {
  return Math.round(
    loans.reduce((sum, loan) => {
      if (loan.outstanding <= 0) return sum;
      const monthly = loan.emiAmount / MONTHS_PER_CYCLE[loan.repaymentFrequency];
      return sum + monthly;
    }, 0)
  );
}

export function computeDebtFreeLabel(loans: LoanItem[]): string {
  let maxMonthsLeft = 0;
  for (const loan of loans) {
    if (loan.outstanding <= 0) continue;
    const remainingCount = Math.max(
      0,
      loan.totalInstallments - loan.paidInstallments
    );
    const months =
      remainingCount > 0
        ? remainingCount * MONTHS_PER_CYCLE[loan.repaymentFrequency]
        : loan.emiAmount > 0
          ? (loan.outstanding / loan.emiAmount) *
            MONTHS_PER_CYCLE[loan.repaymentFrequency]
          : 0;
    if (months > maxMonthsLeft) {
      maxMonthsLeft = months;
    }
  }

  if (maxMonthsLeft <= 0) return 'Debt-free now';

  const base = new Date(2026, 11, 1); // Dec 2026
  const target = new Date(
    base.getFullYear(),
    base.getMonth() + Math.ceil(maxMonthsLeft),
    1
  );
  return `Debt-free ${MONTH_NAMES[target.getMonth()]} ${target.getFullYear()}`;
}
