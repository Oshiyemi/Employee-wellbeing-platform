import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";

type ProtectedRouteProps = {
  role?: "admin" | "employee";
};

export const ProtectedRoute = ({ role }: ProtectedRouteProps) => {
  const { isReady, session } = useAuth();
  const location = useLocation();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="panel w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 h-3 w-24 animate-pulse rounded-full bg-brand/25" />
          <p className="text-sm text-muted">Loading Thrive HQ...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    const loginPath =
      role === "admin" || location.pathname.startsWith("/app/admin") ? "/admin-login" : "/login";

    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }

  if (role && session.user.role !== role) {
    return <Navigate to={session.user.role === "admin" ? "/app/admin" : "/app/employee"} replace />;
  }

  return <Outlet />;
};
