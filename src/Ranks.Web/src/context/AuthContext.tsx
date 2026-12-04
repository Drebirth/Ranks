import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  loadSession,
  saveSession,
  sessionFromAuthResponse,
  setSessionChangeListener,
  type StoredSession,
} from '../services/apiClient';
import { authApi } from '../services/endpoints';
import type { LoginRequest, RegisterRequest, UserResponse } from '../types/api';

interface AuthContextValue {
  user: UserResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<UserResponse>;
  register: (data: RegisterRequest) => Promise<UserResponse>;
  logout: () => Promise<void>;
  updateLocalUser: (user: UserResponse) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => loadSession());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(loadSession()));

  useEffect(() => {
    setSessionChangeListener(setSession);
    return () => setSessionChangeListener(null);
  }, []);

  useEffect(() => {
    const existing = loadSession();
    if (!existing) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    authApi
      .me()
      .then((me) => {
        if (cancelled) return;
        const latest = loadSession();
        if (latest) {
          const updated: StoredSession = { ...latest, user: me };
          saveSession(updated);
          setSession(updated);
        }
      })
      .catch(() => {
        if (cancelled) return;
        saveSession(null);
        setSession(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (data: LoginRequest) => {
    const auth = await authApi.login(data);
    const next = sessionFromAuthResponse(auth);
    saveSession(next);
    setSession(next);
    return next.user;
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    const auth = await authApi.register(data);
    const next = sessionFromAuthResponse(auth);
    saveSession(next);
    setSession(next);
    return next.user;
  }, []);

  const logout = useCallback(async () => {
    const current = loadSession();
    if (current?.refreshToken) {
      try {
        await authApi.logout(current.refreshToken);
      } catch {
        // Ignora falha ao revogar token no servidor para garantir saída local
      }
    }
    saveSession(null);
    setSession(null);
  }, []);

  const updateLocalUser = useCallback((user: UserResponse) => {
    const current = loadSession();
    if (!current) return;
    const updated: StoredSession = { ...current, user };
    saveSession(updated);
    setSession(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        isLoading,
        isAuthenticated: Boolean(session?.user),
        login,
        register,
        logout,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  return ctx;
}
