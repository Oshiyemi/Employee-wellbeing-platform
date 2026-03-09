import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { LandingPage } from "../public/LandingPage";

export const LandingGate = () => {
  const { isReady, session } = useAuth();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="panel max-w-md p-10 text-center">
          <div className="mx-auto mb-4 h-3 w-24 animate-pulse rounded-full bg-brand/25" />
          <p className="text-sm text-muted">Loading Thrive HQ...</p>
        </div>
      </div>
    );
  }

  if (session) {
    return <Navigate to={session.user.role === "admin" ? "/app/admin" : "/app/employee"} replace />;
  }

  return <LandingPage />;
};
