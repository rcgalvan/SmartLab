import { useAuth } from "../../hooks/useAuth";
import AppIcon from "../../components/common/AppIcon";
import { useNavigate } from "../../hooks/useRouter";
import { getHomeRouteForRole, ROUTES } from "../../routes/routeConfig";

export default function NotFoundPage() {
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
        <div style={{ marginBottom: 16 }}><AppIcon name="search" size={48} style={{ color: "#2D5F9F" }} /></div>
        <h1 style={{ fontSize: "2rem", color: "var(--p)", marginBottom: 8 }}>
          404 - Page Not Found
        </h1>
        <p style={{ color: "var(--t2)", fontSize: ".92rem", marginBottom: 24, lineHeight: 1.6 }}>
          The page you are looking for does not exist or has been moved.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button className="btn btn-primary" onClick={handleReturn}>
            ← Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

