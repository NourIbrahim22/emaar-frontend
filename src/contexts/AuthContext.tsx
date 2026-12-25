import * as api from '../lib/api';
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { UserRole } from '../types/user.types';

interface AuthContextType {
  userRole: UserRole | null;
  user: api.Profile | null;
  displayName: string;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isInitializing: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.Profile | null>(null);
  const userRole = user?.role_name ?? null;
  const displayName = user ? [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username : '';
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    const reset = () => setUser(null);
    window.addEventListener('emaar:logout', reset);
    if (localStorage.getItem('refresh')) {
      api.me().then(user => { if (active) setUser(user); })
        .catch(console.error).finally(() => { if (active) setIsInitializing(false); });
    } else setIsInitializing(false);
    return () => {
      active = false;
      window.removeEventListener('emaar:logout', reset);
    };
  }, []);

  const login = async (username: string, password: string) => {
    await api.login(username, password);
    try {
      const profile = await api.me();
      if (!profile.role_name) throw new Error('Missing account role');
      setUser(profile);
    } catch (error) {
      api.clearSession();
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    void api.logout().catch(console.error);
  };

  return (
    <AuthContext.Provider value={{ user, displayName, userRole, login, logout, isInitializing }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}