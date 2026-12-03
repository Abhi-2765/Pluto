import { ScrollView, StyleSheet } from 'react-native';

import { AccountChip } from '@/components/home/AccountChip';
import { CalendarCard } from '@/components/home/CalendarCard';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { MOCK_ACCOUNTS, MOCK_DAY_ACTIVITIES } from '@/data/mockHome';
import { PlutoTheme } from '@/theme/tokens';

export function HomeScreen() {
  return (
    <ScreenContainer>
      <TopBar title="PLUTO" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AccountChip accounts={MOCK_ACCOUNTS} />
        <CalendarCard activities={MOCK_DAY_ACTIVITIES} />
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
