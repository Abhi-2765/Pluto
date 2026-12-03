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
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HideBalancesProvider } from '@/hooks/useHideBalances';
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
    if (fontsLoaded) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <HideBalancesProvider>
        <ThemeProvider value={PlutoNavigationTheme}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      </HideBalancesProvider>
    </SafeAreaProvider>
  );
}
