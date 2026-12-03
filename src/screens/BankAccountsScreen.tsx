import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { PlutoTheme } from '@/theme/tokens';

export function BankAccountsScreen() {
  return (
    <ScreenContainer showFloatingAdd>
      <TopBar title="BANK ACCOUNTS" showBack />
      <View style={styles.body}>
        <Text style={styles.placeholder}>Bank accounts — coming next</Text>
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
