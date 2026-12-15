import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authApi, TOKEN_KEY } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const sessionSeqRef = useRef(0);

  const loadSession = useCallback(async () => {
    const seq = ++sessionSeqRef.current;
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setSession(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await authApi.me();
      if (seq !== sessionSeqRef.current) return null;
      setSession(data);
      return data;
    } catch (error) {
      if (seq !== sessionSeqRef.current) return null;
      if (localStorage.getItem(TOKEN_KEY) === token) {
        localStorage.removeItem(TOKEN_KEY);
      }
      setSession(null);
      return null;
    } finally {
      if (seq === sessionSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadSession();

    const handleUnauthorized = () => {
      sessionSeqRef.current += 1;
      setSession(null);
    };
    window.addEventListener('kaamly:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('kaamly:unauthorized', handleUnauthorized);
  }, [loadSession]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    sessionSeqRef.current += 1;
    localStorage.setItem(TOKEN_KEY, data.token);
    setSession(data);
    setLoading(false);
    return data;
  }, []);

  /** Signs in with an email code; the API returns the same session shape. */
  const loginWithOtp = useCallback(async (payload) => {
    const data = await authApi.verifyOtp(payload);
    sessionSeqRef.current += 1;
    localStorage.setItem(TOKEN_KEY, data.token);
    setSession(data);
    setLoading(false);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    sessionSeqRef.current += 1;
    localStorage.setItem(TOKEN_KEY, data.token);
    setSession(data);
    setLoading(false);
    return data;
  }, []);

  const logout = useCallback(() => {
    sessionSeqRef.current += 1;
    localStorage.removeItem(TOKEN_KEY);
    setSession(null);
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    const data = await loadSession();
    return data;
  }, [loadSession]);

  /** Replaces the session after profile updates so the UI sees new values. */
  const updateSession = useCallback((updates) => {
    setSession((current) => (current ? { ...current, ...updates } : current));
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      role: session?.user?.role || null,
      isAuthenticated: Boolean(session?.user),
      loading,
      login,
      loginWithOtp,
      register,
      logout,
      refresh,
      updateSession,
    }),
    [session, loading, login, loginWithOtp, register, logout, refresh, updateSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

/** Landing route for each role after sign in. */
export const ROLE_HOME = {
  worker: '/worker/dashboard',
  employer: '/employer/dashboard',
  admin: '/admin/dashboard',
};
