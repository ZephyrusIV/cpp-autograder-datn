import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthToken,
  fetchCurrentUser,
  getAuthToken,
  loginApi,
  registerApi,
  setAuthToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getAuthToken());
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));

  useEffect(() => {
    let active = true;
    const savedToken = getAuthToken();

    if (!savedToken) {
      setLoading(false);
      return;
    }

    async function hydrate() {
      try {
        const currentUser = await fetchCurrentUser();
        if (active) {
          setUser(currentUser);
          setToken(savedToken);
        }
      } catch {
        clearAuthToken();
        if (active) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ username, password }) => {
    const result = await loginApi({ username, password });
    setAuthToken(result.token);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async ({ username, fullName, password }) => {
    const result = await registerApi({ username, fullName, password });
    setAuthToken(result.token);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
