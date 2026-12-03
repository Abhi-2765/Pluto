import React, { createContext, useCallback, useContext, useState } from 'react';
import * as Haptics from 'expo-haptics';

interface HideBalancesContextValue {
  hidden: boolean;
  toggleHidden: () => void;
}

const HideBalancesContext = createContext<HideBalancesContextValue | null>(null);

export function HideBalancesProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);

  const toggleHidden = useCallback(() => {
    void Haptics.selectionAsync();
    setHidden((prev) => !prev);
  }, []);

  return (
    <HideBalancesContext.Provider value={{ hidden, toggleHidden }}>
      {children}
    </HideBalancesContext.Provider>
  );
}

export function useHideBalances(): HideBalancesContextValue {
  const ctx = useContext(HideBalancesContext);
  if (!ctx) {
    throw new Error('useHideBalances must be used within HideBalancesProvider');
  }
  return ctx;
}
