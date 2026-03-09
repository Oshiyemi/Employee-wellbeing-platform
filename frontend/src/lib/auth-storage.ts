import type { Session } from "./types";

const SESSION_KEY = "thrive-hq-session";

export const getStoredSession = (): Session | null => {
  const raw = window.localStorage.getItem(SESSION_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as Session;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
};

export const setStoredSession = (session: Session) => {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
};

export const clearStoredSession = () => {
  window.localStorage.removeItem(SESSION_KEY);
};
