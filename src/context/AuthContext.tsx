import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { UserProfile } from '../domain/types';
import { getVaultService, type IVaultService } from '../services';
import { AuthContext, type AuthContextValue } from './useAuth';

export function AuthProvider({
  children,
  serviceOverride,
}: {
  children: React.ReactNode;
  serviceOverride?: IVaultService;
}) {
  const service = useMemo(() => serviceOverride ?? getVaultService(), [serviceOverride]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const current = await service.getCurrentSessionUser();
      setUser(current);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const loggedIn = await service.signIn(email, password);
      setUser(loggedIn);
      return loggedIn;
    },
    [service]
  );

  const signOut = useCallback(async () => {
    await service.signOut();
    setUser(null);
  }, [service]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      service,
      signIn,
      signOut,
      refreshSession,
    }),
    [user, loading, service, signIn, signOut, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
