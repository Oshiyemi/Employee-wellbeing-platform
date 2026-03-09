import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/auth-context";

export const RoleHomeRedirect = () => {
  const { session } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={session.user.role === "admin" ? "/app/admin" : "/app/employee"} replace />;
};

