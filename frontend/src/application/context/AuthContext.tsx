import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../../domain/types/auth';
import { AuthApi } from '../../infrastructure/api/authApi';

export const AUTH_TOKEN_KEY = 'eventhub_token';
export const AUTH_USER_KEY = 'eventhub_user';

interface StoredSession {
  token: string | null;
  user: AuthUser | null;
}

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadStoredSession(): StoredSession {
  if (typeof window === 'undefined') {
    return { token: null, user: null };
  }
  const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
  const rawUser = window.localStorage.getItem(AUTH_USER_KEY);
  if (!token || !rawUser) {
    return { token: null, user: null };
  }
  try {
    const parsedUser = JSON.parse(rawUser) as AuthUser;
    if (!parsedUser?.id || !parsedUser?.email || !parsedUser?.role) {
      return { token: null, user: null };
    }
    return { token, user: parsedUser };
  } catch {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
    return { token: null, user: null };
  }
}

export function AuthProvider({
  authApi,
  children,
}: {
  authApi: AuthApi;
  children: ReactNode;
}) {
  const [session, setSession] = useState<StoredSession>(loadStoredSession);

  const persistSession = useCallback((auth: AuthResponse) => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, auth.token);
    window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(auth.user));
    setSession({ token: auth.token, user: auth.user });
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      persistSession(await authApi.login(payload));
    },
    [authApi, persistSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      persistSession(await authApi.register(payload));
    },
    [authApi, persistSession]
  );

  const logout = useCallback(() => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
    setSession({ token: null, user: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.user,
      token: session.token,
      isAuthenticated: Boolean(session.token && session.user),
      isAdmin: session.user?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
