import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { api } from "../../lib/api";
import { clearStoredSession, getStoredSession, setStoredSession } from "../../lib/auth-storage";
import { getDemoAccessIdentity } from "../../lib/demo-access";
import type { Session } from "../../lib/types";

type AuthContextValue = {
  session: Session | null;
  isReady: boolean;
  login: (payload: { email: string; password: string }) => Promise<Session>;
  enterDemo: (role: "admin" | "employee") => Promise<Session>;
  logout: () => void;
  setSession: (session: Session | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const [session, setSessionState] = useState<Session | null>(() => getStoredSession());
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const sync = async () => {
      if (!session?.token) {
        if (!cancelled) {
          setIsReady(true);
        }
        return;
      }

      try {
        const user = await api.me();

        if (!cancelled) {
          const nextSession = {
            ...session,
            user
          };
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
  }, [session?.token]);

  const setSession = (nextSession: Session | null) => {
    const shouldResetQueries =
      !nextSession ||
      !session ||
      session.user.id !== nextSession.user.id ||
      session.user.role !== nextSession.user.role;

    if (shouldResetQueries) {
      queryClient.clear();
    }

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

  const enterDemo = async (role: "admin" | "employee") => {
    const identity = await getDemoAccessIdentity();
    const nextSession = await api.demoAccess({
      role,
      ...identity
    });
    setSession(nextSession);
    return nextSession;
  };

  const logout = () => {
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        isReady,
        login,
        enterDemo,
        logout,
        setSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};
