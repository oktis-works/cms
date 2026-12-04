import { createContext, useContext, createSignal, onMount } from 'solid-js';
import { apiClient } from './api';

interface CurrentUser {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
  roles: string[];
}

interface SessionContextValue {
  user: () => CurrentUser | null;
  tenantId: () => string | null;
  isAuthenticated: () => boolean;
  checkSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider(props: { children: any }) {
  const [user, setUser] = createSignal<CurrentUser | null>(null);
  const [tenantId, setTenantId] = createSignal<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = createSignal(false);

  const checkSession = async () => {
    try {
      const session = await apiClient.checkSession();
      if (session === 'authenticated') {
        const me = await apiClient.getMe();
        setUser({
          id: me.user.id,
          email: me.user.email,
          name: me.user.name,
          avatar: me.user.avatar ?? null,
          roles: me.roles ?? [],
        });
        setTenantId(me.tenantId ?? null);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setTenantId(null);
        setIsAuthenticated(false);
      }
    } catch {
      setUser(null);
      setTenantId(null);
      setIsAuthenticated(false);
    }
  };

  const login = async (email: string, password: string) => {
    await apiClient.login({ email, password });
    await checkSession();
  };

  const logout = async () => {
    await apiClient.logout();
    setUser(null);
    setTenantId(null);
    setIsAuthenticated(false);
  };

  onMount(() => {
    checkSession();
  });

  return (
    <SessionContext.Provider value={{
      user,
      tenantId,
      isAuthenticated,
      checkSession,
      login,
      logout,
    }}>
      {props.children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}