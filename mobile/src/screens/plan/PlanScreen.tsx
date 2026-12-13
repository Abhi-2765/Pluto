import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { type Href, router } from 'expo-router';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { BudgetChip } from '@/components/plan/BudgetChip';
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
  const { budgets, goals } = usePlan();

  const { registerHandler } = useQuickAdd();

  useEffect(() => {
    return registerHandler('plan', (selectedId) => {
      const mode =
        selectedId === 'budget' || selectedId === 'goal'
          ? selectedId
          : filter === 'Budgets'
            ? 'budget'
            : 'goal';
      router.push(`/add?type=plan&mode=${mode}` as Href);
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
                iconName="pie-chart"
                title="No budgets yet"
                subtitle="Monthly and category spending limits will appear here."
              />
            ) : (
              budgets.map((budget) => (
                <BudgetChip key={budget.id} budget={budget} />
              ))
            )
          ) : goals.length === 0 ? (
            <EmptyState
              iconName="piggy-bank"
              title="No goals yet"
              subtitle="Your savings goals and progress will appear here."
            />
          ) : (
            goals.map((goal) => <GoalChip key={goal.id} goal={goal} />)
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: 16,
  },
  list: {
    flex: 1,
    gap: 12,
  },
});
