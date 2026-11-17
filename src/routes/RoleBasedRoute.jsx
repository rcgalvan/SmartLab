import { useAuth } from "../hooks/useAuth";
import UnauthorizedPage from "../pages/errors/UnauthorizedPage";
import ProtectedRoute from "./ProtectedRoute";

export default function RoleBasedRoute({ allowedRoles = [], children }) {
  return (
    <ProtectedRoute>
      <RoleChecker allowedRoles={allowedRoles}>{children}</RoleChecker>
    </ProtectedRoute>
  );
}

function RoleChecker({ allowedRoles, children }) {
  const { user } = useAuth();

  if (!user) return null;

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <UnauthorizedPage />;
  }

  return children;
}

