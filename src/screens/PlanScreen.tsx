import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { BudgetChip } from '@/components/plan/BudgetChip';
import { CreatePlanModal } from '@/components/plan/CreatePlanModal';
import { GoalChip } from '@/components/plan/GoalChip';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { MOCK_BUDGETS, MOCK_GOALS } from '@/data/mockPlan';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';
import type { BudgetItem, GoalItem, PlanFilterOption } from '@/types/finance';

const PLAN_FILTERS: readonly PlanFilterOption[] = ['Budgets', 'Goals'];

export function PlanScreen() {
  const [filter, setFilter] = useState<PlanFilterOption>('Budgets');
  const [budgets, setBudgets] = useState<BudgetItem[]>(MOCK_BUDGETS);
  const [goals, setGoals] = useState<GoalItem[]>(MOCK_GOALS);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'budget' | 'goal'>('budget');

  const { registerHandler } = useQuickAdd();

  useEffect(() => {
    return registerHandler('plan', (selectedId) => {
      if (selectedId === 'budget' || selectedId === 'goal') {
        setModalMode(selectedId);
      } else {
        setModalMode(filter === 'Budgets' ? 'budget' : 'goal');
      }
      setModalOpen(true);
    });
  }, [registerHandler, filter]);

  return (
    <ScreenContainer>
      <TopBar title="PLAN" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <SegmentedTabs
          options={PLAN_FILTERS}
          value={filter}
          onChange={setFilter}
        />

        <View style={styles.list}>
          {filter === 'Budgets'
            ? budgets.map((budget) => (
                <BudgetChip key={budget.id} budget={budget} />
              ))
            : goals.map((goal) => <GoalChip key={goal.id} goal={goal} />)}
        </View>
      </ScrollView>

      <CreatePlanModal
        visible={modalOpen}
        mode={modalMode}
        onClose={() => setModalOpen(false)}
        onCreateBudget={(budget) => setBudgets((prev) => [budget, ...prev])}
        onCreateGoal={(goal) => setGoals((prev) => [goal, ...prev])}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: 16,
  },
  list: {
    gap: 12,
  },
});
