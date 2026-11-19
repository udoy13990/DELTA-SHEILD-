import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, TOKEN_STORAGE_KEY } from '../lib/api';
import type { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    district?: string;
    organization?: string;
  }) => Promise<UserProfile>;
  logout: () => void;
  loginDemoRole: (role: UserRole) => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_EMAILS: Record<UserRole, string> = {
  admin: 'admin@deltashield.bd',
  farmer: 'farmer@deltashield.bd',
  verifier: 'verifier@deltashield.bd',
  contributor: 'contributor@deltashield.bd',
  auditor: 'auditor@deltashield.bd',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest<{ user: UserProfile }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    window.localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    district?: string;
    organization?: string;
  }) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    window.localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  };

  const loginDemoRole = async (role: UserRole) => {
    return login(DEMO_EMAILS[role], 'deltashield-demo');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, loginDemoRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
