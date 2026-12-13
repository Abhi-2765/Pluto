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
