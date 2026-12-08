import { ScrollView, StyleSheet } from 'react-native';

import { AccountChip } from '@/components/home/AccountChip';
import { CalendarCard } from '@/components/home/CalendarCard';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { useAccounts } from '@/hooks/useAccounts';
import { PlutoTheme } from '@/theme/tokens';

export function HomeScreen() {
  const { accounts, dayActivities } = useAccounts();

  return (
    <ScreenContainer>
      <TopBar title="PLUTO" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AccountChip accounts={accounts} />
        <CalendarCard activities={dayActivities} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: PlutoTheme.spacing.sm,
    paddingBottom: 128,
  },
});
