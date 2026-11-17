import { AuthProvider } from "./contexts/AuthContext";
import { RouterProvider } from "./contexts/RouterContext";
import Navbar from "./components/layout/Navbar";
import AppRoutes from "./routes/AppRoutes";
import { useAuth } from "./hooks/useAuth";
import { useRouter } from "./hooks/useRouter";
import { ROUTES } from "./routes/routeConfig";
import "./styles/global.css";

function AppContent() {
  const { user, logout } = useAuth();
  const { pathname } = useRouter();

  // Hide the navbar on unauthenticated and dedicated error/auth pages
  const isAuthOrErrorPage =
    pathname === ROUTES.LOGIN ||
    pathname === ROUTES.SIGNUP ||
    pathname === ROUTES.NOT_FOUND ||
    pathname === ROUTES.UNAUTHORIZED;

  return (
    <>
      {user && !isAuthOrErrorPage && <Navbar user={user} onLogout={logout} />}
      <AppRoutes />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider>
        <AppContent />
      </RouterProvider>
    </AuthProvider>
  );
}
