import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { ProtectedRoute } from "../features/shared/ProtectedRoute";
import { NotFoundPage } from "../features/shared/NotFoundPage";
import { RoleHomeRedirect } from "../features/shared/RoleHomeRedirect";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RoleHomeRedirect />
  },
  {
    path: "/login",
    lazy: async () => {
      const { EmployeeLoginPage: Component } = await import("../features/auth/LoginPage");
      return { Component };
    }
  },
  {
    path: "/admin-login",
    lazy: async () => {
      const { AdminLoginPage: Component } = await import("../features/auth/LoginPage");
      return { Component };
    }
  },
  {
    path: "/app",
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            element: <RoleHomeRedirect />,
            index: true
          },
          {
            element: <ProtectedRoute role="employee" />,
            children: [
              {
                path: "employee",
                lazy: async () => {
                  const { EmployeeDashboardPage: Component } = await import(
                    "../features/employee/EmployeeDashboardPage"
                  );
                  return { Component };
                }
              },
              {
                path: "employee/check-in",
                lazy: async () => {
                  const { CheckInPage: Component } = await import("../features/employee/CheckInPage");
                  return { Component };
                }
              },
              {
                path: "employee/history",
                lazy: async () => {
                  const { HistoryPage: Component } = await import("../features/employee/HistoryPage");
                  return { Component };
                }
              }
            ]
          },
          {
            element: <ProtectedRoute role="admin" />,
            children: [
              {
                path: "admin",
                lazy: async () => {
                  const { AdminDashboardPage: Component } = await import(
                    "../features/admin/AdminDashboardPage"
                  );
                  return { Component };
                }
              }
            ]
          }
        ]
      }
    ]
  },
  {
    path: "*",
    element: <NotFoundPage />
  }
]);
