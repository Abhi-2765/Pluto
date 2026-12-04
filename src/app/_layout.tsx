import { useEffect } from 'react';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MenuDrawer } from '@/components/layout/MenuDrawer';
import { AccountsProvider } from '@/hooks/useAccounts';
import { HideBalancesProvider } from '@/hooks/useHideBalances';
import { InvestmentsProvider } from '@/hooks/useInvestments';
import { LendingProvider } from '@/hooks/useLending';
import { MenuDrawerProvider } from '@/hooks/useMenuDrawer';
import { QuickAddProvider } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

const PlutoNavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: PlutoTheme.colors.canvas,
    card: PlutoTheme.colors.surfaceRaised,
    text: PlutoTheme.colors.textPrimary,
    border: PlutoTheme.colors.hairline,
    primary: PlutoTheme.colors.green,
  },
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(PlutoTheme.colors.canvas);
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <HideBalancesProvider>
          <AccountsProvider>
            <InvestmentsProvider>
              <LendingProvider>
                <MenuDrawerProvider>
                  <QuickAddProvider>
                    <ThemeProvider value={PlutoNavigationTheme}>
                      <StatusBar style="light" />
                      <Stack
                        screenOptions={{
                          headerShown: false,
                          contentStyle: { backgroundColor: PlutoTheme.colors.canvas },
                        }}
                      />
                      <MenuDrawer />
                    </ThemeProvider>
                  </QuickAddProvider>
                </MenuDrawerProvider>
              </LendingProvider>
            </InvestmentsProvider>
          </AccountsProvider>
        </HideBalancesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
