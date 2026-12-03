import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { PlutoTheme } from '@/theme/tokens';

export function PlanScreen() {
  return (
    <ScreenContainer>
      <TopBar title="PLAN" />
      <View style={styles.body}>
        <Text style={styles.placeholder}>Plan — coming next</Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
});
