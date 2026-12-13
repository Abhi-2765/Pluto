import { useEffect } from 'react';
import { type Href, router, Tabs } from 'expo-router';

import { BottomBar } from '@/components/layout/BottomBar';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';

export default function TabsLayout() {
  const { registerHandler } = useQuickAdd();

  useEffect(() => {
    const unsubHome = registerHandler('home', (chosenId) => {
      if (!chosenId || chosenId === 'Expense') {
        router.push('/add?type=transaction&mode=Expense' as Href);
      } else {
        router.push(chosenId as Href);
      }
    });
    const unsubExpense = registerHandler('expense', (selectedType) => {
      const mode =
        selectedType === 'Income' || selectedType === 'Transfer'
          ? selectedType
          : 'Expense';
      router.push(`/add?type=transaction&mode=${mode}` as Href);
    });
    const unsubInvest = registerHandler('invest', (selectedType) => {
      const mode =
        selectedType === 'SIP' || selectedType === 'Sell' ? selectedType : 'Buy';
      router.push(`/add?type=investment&mode=${mode}` as Href);
    });
    return () => {
      unsubHome();
      unsubExpense();
      unsubInvest();
    };
  }, [registerHandler]);

  return (
    <Tabs
      tabBar={(props) => <BottomBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: PlutoTheme.colors.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Transactions' }} />
      <Tabs.Screen name="invest" options={{ title: 'Invest' }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan' }} />
    </Tabs>
  );
}
