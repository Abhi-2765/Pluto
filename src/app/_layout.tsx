import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  DarkTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MenuDrawer } from '@/components/layout/MenuDrawer';
import { PinLockOverlay } from '@/components/security/PinLockOverlay';
import { AccountsProvider } from '@/hooks/useAccounts';
import { CreditCardsProvider } from '@/hooks/useCreditCards';
import { HideBalancesProvider } from '@/hooks/useHideBalances';
import { InvestmentsProvider } from '@/hooks/useInvestments';
import { LendingProvider } from '@/hooks/useLending';
import { LoansProvider } from '@/hooks/useLoans';
import { MenuDrawerProvider } from '@/hooks/useMenuDrawer';
import { PlanProvider } from '@/hooks/usePlan';
import { QuickAddProvider } from '@/hooks/useQuickAdd';
import { UserProvider, useUser } from '@/hooks/useUser';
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

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isReady, lockApp } = useUser();
  const segments = useSegments();
  const router = useRouter();
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        appStateRef.current === 'active' &&
        (nextState === 'background' || nextState === 'inactive')
      ) {
        lockApp();
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [lockApp]);

  useEffect(() => {
    if (!isReady) return;
    const topRoute = segments[0];

    if (!user) {
      if (topRoute !== 'auth') {
        router.replace('/auth');
      }
      return;
    }

    if (topRoute === 'auth') {
      router.replace('/');
    }
  }, [isReady, user, segments, router]);

  if (!isReady) {
    return null;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    FlaticonRR: require('../../assets/fonts/uicons-regular-rounded.ttf'),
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
          <UserProvider>
            <AccountsProvider>
              <PlanProvider>
                <CreditCardsProvider>
                  <LoansProvider>
                    <InvestmentsProvider>
                      <LendingProvider>
                        <MenuDrawerProvider>
                          <QuickAddProvider>
                            <ThemeProvider value={PlutoNavigationTheme}>
                              <StatusBar style="light" />
                              <AuthGate>
                                <Stack
                                  screenOptions={{
                                    headerShown: false,
                                    contentStyle: {
                                      backgroundColor: PlutoTheme.colors.canvas,
                                    },
                                  }}
                                />
                                <MenuDrawer />
                                <PinLockOverlay />
                              </AuthGate>
                            </ThemeProvider>
                          </QuickAddProvider>
                        </MenuDrawerProvider>
                      </LendingProvider>
                    </InvestmentsProvider>
                  </LoansProvider>
                </CreditCardsProvider>
              </PlanProvider>
            </AccountsProvider>
          </UserProvider>
        </HideBalancesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
