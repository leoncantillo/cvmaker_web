import { createContext } from 'react';
import type { User } from '../services/api/types';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** There is a session, but the server could not confirm it. */
  isUnreachable: boolean;
  retry: () => void;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  /** Reads the account again, for example after buying premium. */
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
