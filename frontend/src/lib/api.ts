import { clearStoredSession, getStoredSession } from "./auth-storage";
import type {
  AdminOverview,
  CheckInEntry,
  CreateEmployeeInput,
  EmployeeDashboard,
  EmployeeProfile,
  Notification,
  PaginatedAdminEmployees,
  PaginatedAuditLogs,
  PaginatedHistory,
  ResetEmployeePasswordInput,
  Session,
  UpdateEmployeeInput,
  User
} from "./types";

const API_TIMEOUT_MS = 15_000;
const DEFAULT_API_PORT = import.meta.env.VITE_API_PORT ?? "4000";

const resolveApiUrl = () => {
  const explicitApiUrl = import.meta.env.VITE_API_URL?.trim();

  if (explicitApiUrl) {
    return explicitApiUrl.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    const hostname = window.location.hostname || "localhost";

    return `${protocol}//${hostname}:${DEFAULT_API_PORT}`;
  }

  return `http://localhost:${DEFAULT_API_PORT}`;
};

const API_URL = resolveApiUrl();

const withQuery = (path: string, params?: Record<string, string | number | undefined>) => {
  if (!params) {
    return path;
  }

  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value != null && value !== "") {
      search.set(key, String(value));
    }
  });

  const query = search.toString();
  return query ? `${path}?${query}` : path;
};

class ApiError extends Error {
  status: number;
  kind: "http" | "network" | "timeout";

  constructor(status: number, message: string, kind: "http" | "network" | "timeout" = "http") {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

const request = async <T>(path: string, init?: RequestInit, authenticated = true): Promise<T> => {
  const headers = new Headers(init?.headers ?? {});
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (authenticated) {
    const session = getStoredSession();

    if (session?.token) {
      headers.set("Authorization", `Bearer ${session.token}`);
    }
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal
    });
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(
        408,
        "The request timed out. Check that the backend server is running and try again.",
        "timeout"
      );
    }

    throw new ApiError(
      0,
      "Unable to reach the Thrive HQ backend. Check that the backend server is running and the API URL is correct.",
      "network"
    );
  }

  clearTimeout(timeoutId);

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
    request<Session>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify(input)
      },
      false
    ),
  demoAccess: (input: { role: "admin" | "employee"; deviceHash: string; browserToken: string }) =>
    request<Session>(
      "/api/demo/access",
      {
        method: "POST",
        body: JSON.stringify(input)
      },
      false
    ),
  me: async () => {
    const payload = await request<{ user: User }>("/api/auth/me");
    return payload.user;
  },
  notifications: async () => {
    const payload = await request<{ notifications: Notification[] }>("/api/notifications");
    return payload.notifications;
  },
  markNotificationRead: (notificationId: string) =>
    request<{ message: string }>(`/api/notifications/${notificationId}/read`, {
      method: "POST"
    }),
  employeeDashboard: () => request<EmployeeDashboard>("/api/employee/dashboard"),
  history: (params?: { page?: number; pageSize?: number }) =>
    request<PaginatedHistory>(withQuery("/api/employee/history", params)),
  submitCheckIn: async (payload: FormData) => {
    const response = await request<{ entry: CheckInEntry }>("/api/employee/check-ins", {
      method: "POST",
      body: payload
    });
    return response.entry;
  },
  adminOverview: () => request<AdminOverview>("/api/admin/overview"),
  adminEmployees: (params?: { page?: number; pageSize?: number; search?: string }) =>
    request<PaginatedAdminEmployees>(withQuery("/api/admin/employees", params)),
  adminEmployeeProfile: (employeeId: string, params?: { page?: number; pageSize?: number }) =>
    request<EmployeeProfile>(withQuery(`/api/admin/employees/${employeeId}`, params)),
  createEmployee: async (input: CreateEmployeeInput) => {
    const payload = await request<{ employee: PaginatedAdminEmployees["employees"][number] }>(
      "/api/admin/employees",
      {
        method: "POST",
        body: JSON.stringify(input)
      }
    );

    return payload.employee;
  },
  updateEmployee: async (employeeId: string, input: UpdateEmployeeInput) => {
    const payload = await request<{ employee: PaginatedAdminEmployees["employees"][number] }>(
      `/api/admin/employees/${employeeId}`,
      {
        method: "PATCH",
        body: JSON.stringify(input)
      }
    );

    return payload.employee;
  },
  deactivateEmployee: (employeeId: string) =>
    request<{ message: string }>(`/api/admin/employees/${employeeId}/deactivate`, {
      method: "POST"
    }),
  resetEmployeePassword: (employeeId: string, input: ResetEmployeePasswordInput) =>
    request<{ message: string }>(`/api/admin/employees/${employeeId}/reset-password`, {
      method: "POST",
      body: JSON.stringify(input)
    }),
  auditLogs: (params?: { page?: number; pageSize?: number }) =>
    request<PaginatedAuditLogs>(withQuery("/api/admin/audit-logs", params))
};

export { ApiError };
