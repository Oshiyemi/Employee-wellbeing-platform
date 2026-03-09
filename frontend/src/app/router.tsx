import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { LandingGate } from "../features/shared/LandingGate";
import { NotFoundPage } from "../features/shared/NotFoundPage";
import { ProtectedRoute } from "../features/shared/ProtectedRoute";
import { RoleHomeRedirect } from "../features/shared/RoleHomeRedirect";
import { RouteErrorPage } from "../features/shared/RouteErrorPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingGate />,
    errorElement: <RouteErrorPage />
  },
  {
    path: "/login",
    lazy: async () => {
      const { EmployeeLoginPage: Component } = await import("../features/auth/LoginPage");
      return { Component };
    },
    errorElement: <RouteErrorPage />
  },
  {
    path: "/admin-login",
    lazy: async () => {
      const { AdminLoginPage: Component } = await import("../features/auth/LoginPage");
      return { Component };
    },
    errorElement: <RouteErrorPage />
  },
  {
    path: "/app",
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage />,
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
              },
              {
                path: "admin/employees",
                lazy: async () => {
                  const { EmployeeManagementPage: Component } = await import(
                    "../features/admin/EmployeeManagementPage"
                  );
                  return { Component };
                }
              },
              {
                path: "admin/employees/:employeeId",
                lazy: async () => {
                  const { AdminEmployeeProfilePage: Component } = await import(
                    "../features/admin/AdminEmployeeProfilePage"
                  );
                  return { Component };
                }
              },
              {
                path: "admin/audit",
                lazy: async () => {
                  const { AdminAuditPage: Component } = await import(
                    "../features/admin/AdminAuditPage"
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
