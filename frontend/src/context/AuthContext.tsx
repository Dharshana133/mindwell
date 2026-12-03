import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStorage } from '../services/api';
import type { User, UserSettings } from '../types';

interface AuthContextValue {
  user: User | null;
  settings: UserSettings | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    if (!tokenStorage.get()) return;
    try {
      const s = await api.getSettings();
      setSettings(s);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.get();
    if (!token) {
      setUser(null);
      setSettings(null);
      setLoading(false);
      return;
    }
    try {
      const [me, userSettings] = await Promise.all([api.me(), api.getSettings()]);
      setUser(me);
      setSettings(userSettings);
    } catch {
      tokenStorage.clear();
      setUser(null);
      setSettings(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    tokenStorage.set(res.access_token);
    setUser(res.user);
    try {
      const s = await api.getSettings();
      setSettings(s);
    } catch {
      // ignore
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.register({ name, email, password });
    tokenStorage.set(res.access_token);
    setUser(res.user);
    try {
      const s = await api.getSettings();
      setSettings(s);
    } catch {
      // ignore
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // proceed to clear local state regardless
    }
    tokenStorage.clear();
    setUser(null);
    setSettings(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        loading,
        login,
        register,
        logout,
        refreshUser,
        refreshSettings,
        setSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
