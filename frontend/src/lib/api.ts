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

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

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

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const request = async <T>(path: string, init?: RequestInit, authenticated = true): Promise<T> => {
  const headers = new Headers(init?.headers ?? {});

  if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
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
