import { clearStoredSession, getStoredSession } from "./auth-storage";
import type {
  AdminOverview,
  EmployeeOverview,
  Entry,
  PaginatedAdminEmployees,
  PaginatedHistory,
  Recommendation,
  Session,
  User
} from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

const withQuery = (path: string, params?: Record<string, string | number | undefined>) => {
  if (!params) {
    return path;
  }

  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value != null) {
      search.set(key, String(value));
    }
  });

  const query = search.toString();
  return query ? `${path}?${query}` : path;
};

class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const request = async <T>(path: string, init?: RequestInit, authenticated = true): Promise<T> => {
  const headers = new Headers(init?.headers ?? {});

  if (!(init?.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (authenticated) {
    const session = getStoredSession();

    if (session?.token) {
      headers.set("Authorization", `Bearer ${session.token}`);
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers
  });

  const payload = (await response.json().catch(() => ({}))) as { message?: string };

  if (!response.ok) {
    if (response.status === 401) {
      clearStoredSession();
    }

    throw new ApiError(response.status, payload.message ?? "Request failed");
  }

  return payload as T;
};

export const api = {
  login: (input: { email: string; password: string }) =>
    request<Session>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input)
    }, false),
  register: (input: { email: string; password: string; fullName: string }) =>
    request<Session>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input)
    }, false),
  me: async () => {
    const payload = await request<{ user: User }>("/api/auth/me");
    return payload.user;
  },
  employeeOverview: () => request<EmployeeOverview>("/api/wellbeing/overview"),
  history: (params?: { page?: number; pageSize?: number }) =>
    request<PaginatedHistory>(withQuery("/api/wellbeing/history", params)),
  recommendations: async () => {
    const payload = await request<{ recommendations: Recommendation[] }>(
      "/api/wellbeing/recommendations"
    );
    return payload.recommendations;
  },
  submitCheckIn: async (payload: FormData) => {
    const response = await request<{ entry: Entry }>(
      "/api/wellbeing/check-ins",
      {
        method: "POST",
        body: payload
      }
    );
    return response.entry;
  },
  adminOverview: () => request<AdminOverview>("/api/admin/overview"),
  adminEmployees: (params?: { page?: number; pageSize?: number }) =>
    request<PaginatedAdminEmployees>(withQuery("/api/admin/employees", params))
};

export { ApiError };
