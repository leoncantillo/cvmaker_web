import type { ReactElement, ReactNode } from 'react';
import type { Plan } from '../src/services/api/types';
import { AuthContext } from '../src/context/AuthContextDefinition';
import { LIFETIME } from './plans';

const unused = (): Promise<void> => Promise.resolve();

/** Session already started, so pages work with the CVs of the account. */
export default function SignedIn({ children, plan = LIFETIME }: { children: ReactNode; plan?: Plan }): ReactElement {
  return (
    <AuthContext.Provider
      value={{
        user: { id: 'u-1', email: 'ana@test.com', plan },
        token: 'token',
        isAuthenticated: true,
        isLoading: false,
        isUnreachable: false,
        retry: () => undefined,
        login: unused,
        register: unused,
        logout: () => undefined,
        refreshUser: unused,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
