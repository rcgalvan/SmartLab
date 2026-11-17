import { useAuth } from "../hooks/useAuth";
import { Navigate } from "../contexts/RouterContext";
import { ROUTES } from "./routeConfig";
import Spinner from "../components/common/Spinner";

export default function ProtectedRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          alignItems: "center",
          justifyContent: "center",
          background: "#F8FAFC",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <Spinner dark />
        <span style={{ fontSize: ".9rem", color: "var(--t2)", fontWeight: 600 }}>
          Authenticating session...
        </span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return children;
}

