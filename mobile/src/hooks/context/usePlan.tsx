import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  addBudgetSpendDb,
  createBudgetDb,
  createGoalDb,
  listBudgetsDb,
  listGoalsDb,
} from '@/db';
import { useUser } from '@/hooks/context/useUser';
import type { BudgetItem, GoalItem } from '@/types/finance';

export type NewBudgetInput = Omit<BudgetItem, 'id'>;
export type NewGoalInput = Omit<GoalItem, 'id'>;

interface PlanContextValue {
  budgets: BudgetItem[];
  goals: GoalItem[];
  createBudget: (budget: NewBudgetInput) => void;
  createGoal: (goal: NewGoalInput) => void;
  recordBudgetSpend: (budgetName: string, amount: number) => void;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setBudgets([]);
      setGoals([]);
      return;
    }
    (async () => {
      const [dbBudgets, dbGoals] = await Promise.all([
        listBudgetsDb(user.id),
        listGoalsDb(user.id),
      ]);
      if (!mounted) return;
      setBudgets(dbBudgets);
      setGoals(dbGoals);
    })();
    return () => {
      mounted = false;
    };
  }, [user]);

  const createBudget = useCallback(
    (budget: NewBudgetInput) => {
      if (!user) return;
      void createBudgetDb(user.id, budget).then((created) => {
        setBudgets((prev) => [created, ...prev]);
      });
    },
    [user]
  );

  const createGoal = useCallback(
    (goal: NewGoalInput) => {
      if (!user) return;
      void createGoalDb(user.id, goal).then((created) => {
        setGoals((prev) => [created, ...prev]);
      });
    },
    [user]
  );

  const recordBudgetSpend = useCallback(
    (budgetName: string, amount: number) => {
      if (!budgetName || budgetName === 'None' || amount <= 0) return;
      const absAmount = Math.round(amount * 100) / 100;
      const target = budgets.find((b) => b.name === budgetName);
      if (!target) return;
      setBudgets((prev) =>
        prev.map((b) =>
          b.id === target.id
            ? { ...b, spent: Math.round((b.spent + absAmount) * 100) / 100 }
            : b
        )
      );
      if (user && /^\d+$/.test(target.id)) {
        void addBudgetSpendDb(user.id, Number(target.id), absAmount);
      }
    },
    [budgets, user]
  );

  return (
    <PlanContext.Provider
      value={{
        budgets,
        goals,
        createBudget,
        createGoal,
        recordBudgetSpend,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) {
    throw new Error('usePlan must be used within PlanProvider');
  }
  return ctx;
}
