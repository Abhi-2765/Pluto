export const DEFAULT_TEST_USER = {
  id: 1,
  publicId: 'usr_test_01',
  name: 'Test User',
  email: 'test@pluto.app',
  username: 'testuser',
  phone: '9999999999',
  avatarUri: null,
};

let currentUser = { ...DEFAULT_TEST_USER };

export function setMockUser(user) {
  currentUser = user;
}

export function useUser() {
  return {
    user: currentUser,
    loading: false,
    updateProfile: () => {},
    signOut: () => {},
  };
}

export function UserProvider({ children }) {
  return typeof children === 'function' ? children() : children;
}
