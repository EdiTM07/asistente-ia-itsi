import { createContext, useContext } from 'react';

export const AuthContext = createContext({
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

/**
 * Accesses the authenticated staff/admin user state and session actions.
 */
export function useAuth() {
  return useContext(AuthContext);
}
