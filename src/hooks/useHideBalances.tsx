import React, { createContext, useCallback, useContext, useState } from 'react';
import * as Haptics from 'expo-haptics';

interface HideBalancesContextValue {
  hidden: boolean;
  revealPromptOpen: boolean;
  toggleHidden: () => void;
  completeReveal: () => void;
  cancelReveal: () => void;
}

const HideBalancesContext = createContext<HideBalancesContextValue | null>(null);

export function HideBalancesProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const [revealPromptOpen, setRevealPromptOpen] = useState(false);

  const toggleHidden = useCallback(() => {
    void Haptics.selectionAsync();
    if (!hidden) {
      setHidden(true);
      setRevealPromptOpen(false);
    } else {
      setRevealPromptOpen(true);
    }
  }, [hidden]);

  const completeReveal = useCallback(() => {
    setHidden(false);
    setRevealPromptOpen(false);
  }, []);

  const cancelReveal = useCallback(() => {
    setRevealPromptOpen(false);
  }, []);

  return (
    <HideBalancesContext.Provider
      value={{
        hidden,
        revealPromptOpen,
        toggleHidden,
        completeReveal,
        cancelReveal,
      }}
    >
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
