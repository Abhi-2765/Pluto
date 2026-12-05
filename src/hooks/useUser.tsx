import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  createUser,
  type CreateUserInput,
  type DbUser,
  findUserByIdentifier,
  getActiveUser,
  getAppLockEnabled,
  getLastBackupAt,
  setActiveUserId,
  setAppLockEnabledDb,
  setLastBackupAt,
  setUserPin,
  updateUserProfile,
  verifyUserPin,
  wipeAllData,
} from '@/db';

interface UserContextValue {
  user: DbUser | null;
  isReady: boolean;
  appLockEnabled: boolean;
  isLocked: boolean;
  lastBackupAt: number | null;
  signUp: (input: CreateUserInput) => Promise<void>;
  signIn: (identifier: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  wipeLocalData: () => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<CreateUserInput, 'name' | 'email' | 'username' | 'phone'>>
  ) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<boolean>;
  lockApp: () => void;
  setPin: (pin: string) => Promise<void>;
  verifyCurrentPin: (pin: string) => Promise<boolean>;
  toggleAppLock: (enabled: boolean) => Promise<void>;
  markBackupCompleted: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DbUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [appLockEnabled, setAppLockEnabled] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [lastBackupAt, setLastBackupAtState] = useState<number | null>(null);

  const loadUserPrefs = useCallback(async (u: DbUser) => {
    const [lockOn, backupTs] = await Promise.all([
      getAppLockEnabled(u.id),
      getLastBackupAt(u.id),
    ]);
    const shouldLock = lockOn && Boolean(u.pin_hash);
    setAppLockEnabled(lockOn);
    setIsLocked(shouldLock);
    setLastBackupAtState(backupTs);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const active = await getActiveUser();
        if (mounted && active) {
          setUser(active);
          await loadUserPrefs(active);
        }
      } finally {
        if (mounted) setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadUserPrefs]);

  const signUp = useCallback(
    async (input: CreateUserInput) => {
      const created = await createUser(input);
      await setActiveUserId(created.id);
      setUser(created);
      await loadUserPrefs(created);
    },
    [loadUserPrefs]
  );

  const signIn = useCallback(
    async (identifier: string) => {
      const found = await findUserByIdentifier(identifier);
      if (!found) return false;
      await setActiveUserId(found.id);
      setUser(found);
      await loadUserPrefs(found);
      return true;
    },
    [loadUserPrefs]
  );

  const signOut = useCallback(async () => {
    await setActiveUserId(null);
    setUser(null);
    setAppLockEnabled(false);
    setIsLocked(false);
    setLastBackupAtState(null);
  }, []);

  const wipeLocalData = useCallback(async () => {
    if (!__DEV__) return;
    await wipeAllData();
    setUser(null);
    setAppLockEnabled(false);
    setIsLocked(false);
    setLastBackupAtState(null);
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<CreateUserInput, 'name' | 'email' | 'username' | 'phone'>
      >
    ) => {
      if (!user) return;
      await updateUserProfile(user.id, patch);
      const refreshed = await getActiveUser();
      if (refreshed) setUser(refreshed);
    },
    [user]
  );

  const unlockWithPin = useCallback(
    async (pin: string) => {
      if (!user) return false;
      const ok = await verifyUserPin(user.id, pin);
      if (ok) setIsLocked(false);
      return ok;
    },
    [user]
  );

  const lockApp = useCallback(() => {
    if (user && appLockEnabled && user.pin_hash) {
      setIsLocked(true);
    }
  }, [user, appLockEnabled]);

  const setPin = useCallback(
    async (pin: string) => {
      if (!user) return;
      await setUserPin(user.id, pin);
      const refreshed = await getActiveUser();
      if (refreshed) setUser(refreshed);
    },
    [user]
  );

  const verifyCurrentPin = useCallback(
    async (pin: string) => {
      if (!user) return false;
      return verifyUserPin(user.id, pin);
    },
    [user]
  );

  const toggleAppLock = useCallback(
    async (enabled: boolean) => {
      if (!user) return;
      await setAppLockEnabledDb(user.id, enabled);
      setAppLockEnabled(enabled);
      if (!enabled) setIsLocked(false);
    },
    [user]
  );

  const markBackupCompleted = useCallback(async () => {
    if (!user) return;
    const now = Date.now();
    await setLastBackupAt(user.id, now);
    setLastBackupAtState(now);
  }, [user]);

  const refreshUser = useCallback(async () => {
    const active = await getActiveUser();
    if (active) {
      // Spread creates a fresh reference so dependent providers reload from SQLite.
      setUser({ ...active });
    }
  }, []);

  return (
    <UserContext.Provider
      value={{
        user,
        isReady,
        appLockEnabled,
        isLocked,
        lastBackupAt,
        signUp,
        signIn,
        signOut,
        wipeLocalData,
        updateProfile,
        unlockWithPin,
        lockApp,
        setPin,
        verifyCurrentPin,
        toggleAppLock,
        markBackupCompleted,
        refreshUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUser must be used within UserProvider');
  }
  return ctx;
}
