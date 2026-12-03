import React, { createContext, useCallback, useContext, useRef } from 'react';

type QuickAddHandler = (actionId: string) => void;

interface QuickAddContextValue {
  registerHandler: (actionId: string, handler: QuickAddHandler) => () => void;
  triggerAction: (actionId: string) => void;
}

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const handlersRef = useRef<Record<string, QuickAddHandler>>({});

  const registerHandler = useCallback(
    (actionId: string, handler: QuickAddHandler) => {
      handlersRef.current[actionId] = handler;
      return () => {
        delete handlersRef.current[actionId];
      };
    },
    []
  );

  const triggerAction = useCallback((actionId: string) => {
    handlersRef.current[actionId]?.(actionId);
  }, []);

  return (
    <QuickAddContext.Provider value={{ registerHandler, triggerAction }}>
      {children}
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd(): QuickAddContextValue {
  const ctx = useContext(QuickAddContext);
  if (!ctx) {
    throw new Error('useQuickAdd must be used within QuickAddProvider');
  }
  return ctx;
}
