import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { BudgetChip } from '@/components/plan/BudgetChip';
import { CreatePlanModal } from '@/components/plan/CreatePlanModal';
import { GoalChip } from '@/components/plan/GoalChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { usePlan } from '@/hooks/usePlan';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';
import type { PlanFilterOption } from '@/types/finance';

const PLAN_FILTERS: readonly PlanFilterOption[] = ['Budgets', 'Goals'];

export function PlanScreen() {
  const [filter, setFilter] = useState<PlanFilterOption>('Budgets');
  const { budgets, goals, createBudget, createGoal } = usePlan();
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
          {filter === 'Budgets' ? (
            budgets.length === 0 ? (
              <EmptyState
                emoji="📊"
                color={PlutoTheme.colors.green}
                title="No budgets yet"
                subtitle="Set a monthly or category spending limit to track your pace."
              />
            ) : (
              budgets.map((budget) => (
                <BudgetChip key={budget.id} budget={budget} />
              ))
            )
          ) : goals.length === 0 ? (
            <EmptyState
              emoji="🎯"
              color={PlutoTheme.colors.gold}
              title="No goals yet"
              subtitle="Create a savings goal and link it to an account or investment."
            />
          ) : (
            goals.map((goal) => <GoalChip key={goal.id} goal={goal} />)
          )}
        </View>
      </ScrollView>

      <CreatePlanModal
        visible={modalOpen}
        mode={modalMode}
        onClose={() => setModalOpen(false)}
        onCreateBudget={createBudget}
        onCreateGoal={createGoal}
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
