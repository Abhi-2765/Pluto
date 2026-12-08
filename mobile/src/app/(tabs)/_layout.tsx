import { useEffect, useState } from 'react';
import { type Href, router, Tabs } from 'expo-router';

import { BottomBar } from '@/components/layout/BottomBar';
import { AddTransactionModal } from '@/components/transactions/AddTransactionModal';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';
import type { TxModalType } from '@/types/finance';

export default function TabsLayout() {
  const { registerHandler } = useQuickAdd();
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txInitialType, setTxInitialType] = useState<TxModalType>('Expense');

  useEffect(() => {
    const unsubHome = registerHandler('home', (chosenId) => {
      if (!chosenId || chosenId === 'Expense') {
        setTxInitialType('Expense');
        setTxModalOpen(true);
      } else {
        router.push(chosenId as Href);
      }
    });
    const unsubExpense = registerHandler('expense', (selectedType) => {
      setTxInitialType((selectedType as TxModalType) || 'Expense');
      setTxModalOpen(true);
    });
    const unsubInvest = registerHandler('invest', (selectedType) => {
      setTxInitialType((selectedType as TxModalType) || 'Investment');
      setTxModalOpen(true);
    });
    return () => {
      unsubHome();
      unsubExpense();
      unsubInvest();
    };
  }, [registerHandler]);

  return (
    <>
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

      <AddTransactionModal
        visible={txModalOpen}
        initialType={txInitialType}
        onClose={() => setTxModalOpen(false)}
      />
    </>
  );
}
