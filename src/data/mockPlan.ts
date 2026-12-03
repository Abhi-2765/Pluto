import type { BudgetItem, GoalItem } from '@/types/finance';

export const MOCK_BUDGETS: BudgetItem[] = [
  {
    id: 'b-1',
    name: 'December Living',
    recurrence: 'Monthly',
    periodLabel: 'DEC 2026',
    spent: 18400,
    limit: 25000,
  },
  {
    id: 'b-2',
    name: 'Groceries',
    recurrence: 'Monthly',
    periodLabel: 'DEC 2026',
    spent: 5400,
    limit: 6000,
  },
  {
    id: 'b-3',
    name: 'Transport',
    recurrence: 'Monthly',
    periodLabel: 'DEC 2026',
    spent: 3200,
    limit: 3000,
  },
  {
    id: 'b-4',
    name: 'Dining & Coffee',
    recurrence: 'Weekly',
    periodLabel: 'THIS WEEK',
    spent: 1035,
    limit: 1500,
  },
];

export const MOCK_GOALS: GoalItem[] = [
  {
    id: 'g-1',
    name: 'Emergency Fund',
    saved: 195000,
    target: 300000,
    whereSaving: 'HDFC Savings · Liquid',
    monthlyPace: 15000,
    targetDate: 'JUL 2027',
  },
  {
    id: 'g-2',
    name: 'Japan Trip',
    saved: 92000,
    target: 180000,
    whereSaving: 'ICICI RD · Auto-sweep',
    monthlyPace: 10000,
    targetDate: 'NOV 2027',
  },
  {
    id: 'g-3',
    name: 'Home Downpayment',
    saved: 640000,
    target: 1500000,
    whereSaving: 'Parag Parikh Flexi Cap',
    monthlyPace: 25000,
    targetDate: 'DEC 2029',
  },
];
