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
  setActiveUserId,
  updateUserProfile,
  wipeAllData,
} from '@/db';

interface UserContextValue {
  user: DbUser | null;
  isReady: boolean;
  signUp: (input: CreateUserInput) => Promise<void>;
  signIn: (identifier: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  wipeLocalData: () => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<CreateUserInput, 'name' | 'email' | 'username' | 'phone'>>
  ) => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DbUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const active = await getActiveUser();
        if (mounted && active) {
          setUser(active);
        }
      } finally {
        if (mounted) setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const signUp = useCallback(async (input: CreateUserInput) => {
    const created = await createUser(input);
    await setActiveUserId(created.id);
    setUser(created);
  }, []);

  const signIn = useCallback(async (identifier: string) => {
    const found = await findUserByIdentifier(identifier);
    if (!found) return false;
    await setActiveUserId(found.id);
    setUser(found);
    return true;
  }, []);

  const signOut = useCallback(async () => {
    await setActiveUserId(null);
    setUser(null);
  }, []);

  const wipeLocalData = useCallback(async () => {
    if (!__DEV__) return;
    await wipeAllData();
    setUser(null);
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

  return (
    <UserContext.Provider
      value={{
        user,
        isReady,
        signUp,
        signIn,
        signOut,
        wipeLocalData,
        updateProfile,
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
