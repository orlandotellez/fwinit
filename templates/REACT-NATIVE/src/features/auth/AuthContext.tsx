// In-memory authentication context shared by the app shell, login and profile screens.
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

interface AuthContextValue {
  loggedIn: boolean;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [loggedIn, setLoggedIn] = useState(false);
  const login = useCallback(() => {
    setLoggedIn(true);
  }, []);
  const logout = useCallback(() => {
    setLoggedIn(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ loggedIn, login, logout }),
    [loggedIn, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
