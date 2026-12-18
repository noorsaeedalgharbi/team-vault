import { createContext, useContext } from 'react';
import type { UserProfile } from '../domain/types';
import type { IVaultService } from '../services';

export interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  service: IVaultService;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
