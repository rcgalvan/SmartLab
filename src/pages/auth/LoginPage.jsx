import { useState } from "react";
import Spinner from "../../components/common/Spinner";
import STILogo from "../../components/common/STILogo";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { useAuth } from "../../hooks/useAuth";

export default function LoginPage({ onLogin, goSignup }) {
  const router = useRouter();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignupNav = () => {
    if (goSignup) goSignup();
    else if (router?.navigate) router.navigate(ROUTES.SIGNUP);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const idVal = identifier.trim();
    if (!idVal || !password) {
      setError("Please enter your email or username and password.");
      return;
    }

    setLoading(true);
    const res = await login(idVal, password);
    if (res && res.error) {
      setError(res.error);
      setLoading(false);
    } else if (onLogin && res && res.user) {
      onLogin(res.user);
    }
    // on success, AuthContext triggers authenticated session routing
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div style={{ position: "relative", zIndex: 1 }}>
          <div className="fac gap12" style={{ marginBottom: 36 }}>
            <STILogo size={60} />
            <div>
              <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>SmartLab</div>
              <div style={{ fontSize: ".75rem", color: "rgba(255,255,255,.75)" }}>STI West Negros University</div>
            </div>
          </div>
          <h2>AI-Powered<br />Laboratory Manual<br />System</h2>
          <p style={{ marginTop: 14 }}>Complete pre-lab, in-lab, and post-lab activities with personalized AI feedback — anytime, anywhere.</p>
          <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 13 }}>
            {[["🤖", "AI-generated questions tailored to your topic"], ["💬", "Instant, personalized feedback on your answers"], ["📊", "Track your progress across all lab activities"]].map(([ic, t]) => (
              <div key={t} className="fac gap12" style={{ color: "rgba(255,255,255,.85)" }}>
                <div style={{ width: 30, height: 30, background: "rgba(255,255,255,.15)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{ic}</div>
                <span style={{ fontSize: ".875rem" }}>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-box fade-in" style={{ padding: "10px 0" }}>
          <div className="auth-logo">
            <STILogo size={52} />
            <div className="auth-logo-text">
              <div className="at">SmartLab</div>
              <div className="as">STI West Negros University</div>
            </div>
          </div>
          <h1 style={{ marginBottom: 6, fontSize: "1.75rem" }}>Welcome back</h1>
          <p className="tl ts" style={{ marginBottom: 28, color: "var(--t2)" }}>
            Sign in with your verified university credentials to access your dashboard.
          </p>
          {error && <div className="alert al-err" style={{ marginBottom: 20 }}>❌ {error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="fg" style={{ marginBottom: 18 }}>
              <label className="fl">Email Address or Username</label>
              <input
                className="fc"
                type="text"
                placeholder="you@sti.edu.ph or username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="fg" style={{ marginBottom: 24 }}>
              <label className="fl">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  className="fc"
                  type={show ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="toggle-pw"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {show ? "🙈" : "👁"}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ height: 46 }}>
              {loading ? <><Spinner /> Signing in...</> : "Sign In"}
            </button>
          </form>
          <div className="auth-div" style={{ margin: "24px 0" }}>or</div>
          <div style={{ textAlign: "center", fontSize: ".875rem", color: "var(--t2)" }}>
            Don't have an account?{" "}
            <span onClick={handleSignupNav} style={{ color: "var(--p)", fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>
              Create an account
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

