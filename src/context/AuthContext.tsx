import {
  useCallback,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { readStorage, removeStorage, writeStorage } from '../services/storage';
import { apiClient, ApiError } from '../services/api/client';
import type { User } from '../services/api/types';
import { AuthContext, type AuthContextType } from './AuthContextDefinition';

const TOKEN_STORAGE_KEY = 'cvmaker_token';

export function AuthProvider({ children }: { children: ReactNode }): ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => readStorage(TOKEN_STORAGE_KEY));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    async function initAuth(): Promise<void> {
      const storedToken = readStorage(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      apiClient.setAuthToken(storedToken);

      try {
        const response = await apiClient.getMe();
        if (isMounted) {
          setUser(response.user);
          setToken(storedToken);
        }
      } catch (err) {
        if (isMounted) {
          // If the API cannot answer now, the session is kept for the next visit
          if (err instanceof ApiError && err.status === 401) removeStorage(TOKEN_STORAGE_KEY);
          apiClient.setAuthToken(null);
          setUser(null);
          setToken(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    const response = await apiClient.login({ email, password });
    writeStorage(TOKEN_STORAGE_KEY, response.token);
    apiClient.setAuthToken(response.token);
    setUser(response.user);
    setToken(response.token);
  };

  const register = async (email: string, password: string): Promise<void> => {
    const response = await apiClient.register({ email, password });
    writeStorage(TOKEN_STORAGE_KEY, response.token);
    apiClient.setAuthToken(response.token);
    setUser(response.user);
    setToken(response.token);
  };

  const logout = (): void => {
    removeStorage(TOKEN_STORAGE_KEY);
    apiClient.setAuthToken(null);
    setUser(null);
    setToken(null);
  };

  const refreshUser = useCallback(async (): Promise<void> => {
    setUser((await apiClient.getMe()).user);
  }, []);

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
