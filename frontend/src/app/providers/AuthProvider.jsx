import { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { onApiUnauthorized } from '../../shared/api/http-client.js';
import { authApi } from '../../features/auth/services/auth.api.js';
import { AuthContext } from '../../features/auth/hooks/useAuth.js';

export function AuthProvider({ children, skipInitialCheck = false }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(!skipInitialCheck);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await authApi.me();
      setUser(data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!skipInitialCheck) {
      refreshUser();
    }
  }, [refreshUser, skipInitialCheck]);

  useEffect(() => onApiUnauthorized(() => setUser(null)), []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    setUser(data?.user || null);
    return data?.user || null;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
  skipInitialCheck: PropTypes.bool,
};
