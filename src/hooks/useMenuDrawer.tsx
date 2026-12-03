import React, { createContext, useCallback, useContext, useState } from 'react';
import * as Haptics from 'expo-haptics';

interface MenuDrawerContextValue {
  isOpen: boolean;
  openMenu: () => void;
  closeMenu: () => void;
}

const MenuDrawerContext = createContext<MenuDrawerContextValue | null>(null);

export function MenuDrawerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const openMenu = useCallback(() => {
    void Haptics.selectionAsync();
    setIsOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <MenuDrawerContext.Provider value={{ isOpen, openMenu, closeMenu }}>
      {children}
    </MenuDrawerContext.Provider>
  );
}

export function useMenuDrawer(): MenuDrawerContextValue {
  const ctx = useContext(MenuDrawerContext);
  if (!ctx) {
    throw new Error('useMenuDrawer must be used within MenuDrawerProvider');
  }
  return ctx;
}
