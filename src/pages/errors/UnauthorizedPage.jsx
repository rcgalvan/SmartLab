import { useAuth } from "../../hooks/useAuth";
import AppIcon from "../../components/common/AppIcon";
import { useNavigate } from "../../hooks/useRouter";
import { getHomeRouteForRole, ROUTES } from "../../routes/routeConfig";

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleReturn = () => {
    if (user && user.role) {
      navigate(getHomeRouteForRole(user.role));
    } else {
      navigate(ROUTES.LOGIN);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#F8FAFC",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      <div
        className="card fade-in"
        style={{
          maxWidth: 480,
          width: "100%",
          textAlign: "center",
          padding: "40px 32px",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1)",
        }}
      >
        <div style={{ marginBottom: 16 }}><AppIcon name="shield" size={48} style={{ color: "#dc2626" }} /></div>
        <h1 style={{ fontSize: "1.8rem", color: "var(--err)", marginBottom: 8 }}>
          Access Restricted
        </h1>
        <p style={{ color: "var(--t2)", fontSize: ".92rem", marginBottom: 24, lineHeight: 1.6 }}>
          You do not have the required permissions to view this page. This area is restricted to authorized roles only.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button className="btn btn-primary" onClick={handleReturn}>
            ← Return to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

