import type { ReactElement, ReactNode } from 'react';
import { AuthContext } from '../src/context/AuthContextDefinition';

const unused = (): Promise<void> => Promise.resolve();

/** Session already started, so pages work with the CVs of the account. */
export default function SignedIn({ children }: { children: ReactNode }): ReactElement {
  return (
    <AuthContext.Provider
      value={{
        user: { id: 'u-1', email: 'ana@test.com' },
        token: 'token',
        isAuthenticated: true,
        isLoading: false,
        login: unused,
        register: unused,
        logout: () => undefined,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
