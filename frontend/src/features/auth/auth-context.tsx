import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren
} from "react";
import { api } from "../../lib/api";
import { clearStoredSession, getStoredSession, setStoredSession } from "../../lib/auth-storage";
import type { Session } from "../../lib/types";

type AuthContextValue = {
  session: Session | null;
  isReady: boolean;
  login: (payload: { email: string; password: string }) => Promise<Session>;
  register: (payload: { email: string; password: string; fullName: string }) => Promise<Session>;
  logout: () => void;
  setSession: (session: Session | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [session, setSessionState] = useState<Session | null>(() => getStoredSession());
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const sync = async () => {
      if (!session?.token) {
        setIsReady(true);
        return;
      }

      try {
        const user = await api.me();

        if (!cancelled) {
          const nextSession = { ...session, user };
          setStoredSession(nextSession);
          setSessionState(nextSession);
        }
      } catch {
        if (!cancelled) {
          clearStoredSession();
          setSessionState(null);
        }
      } finally {
        if (!cancelled) {
          setIsReady(true);
        }
      }
    };

    void sync();

    return () => {
      cancelled = true;
    };
  }, []);

  const setSession = (nextSession: Session | null) => {
    if (nextSession) {
      setStoredSession(nextSession);
    } else {
      clearStoredSession();
    }

    setSessionState(nextSession);
  };

  const login = async (payload: { email: string; password: string }) => {
    const nextSession = await api.login(payload);
    setSession(nextSession);
    return nextSession;
  };

  const register = async (payload: {
    email: string;
    password: string;
    fullName: string;
  }) => {
    const nextSession = await api.register(payload);
    setSession(nextSession);
    return nextSession;
  };

  const logout = () => {
    setSession(null);
  };

  const value = useMemo(
    () => ({
      session,
      isReady,
      login,
      register,
      logout,
      setSession
    }),
    [isReady, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};

