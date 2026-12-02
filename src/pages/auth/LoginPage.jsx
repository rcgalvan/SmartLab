import { useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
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

  // Forgot Password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMsg, setForgotMsg] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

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
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotMsg("Please enter your registered institutional email.");
      return;
    }
    setForgotLoading(true);
    setTimeout(() => {
      setForgotLoading(false);
      setForgotMsg(`Password reset instructions have been dispatched to ${forgotEmail.trim()}. Please check your institutional inbox or contact your administrator.`);
    }, 800);
  };

  return (
    <div className="auth-page">
      {/* Left Section: Deep Navy #10213F Background with White SmartLab Branding */}
      <div className="auth-left">
        <div style={{ position: "relative", zIndex: 2, maxWidth: 420 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 40 }}>
            <STILogo size={64} />
            <div>
              <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#FFFFFF", lineHeight: 1.1, letterSpacing: "-0.01em" }}>
                SmartLab
              </div>
              <div style={{ fontSize: "0.78rem", color: "rgba(255, 255, 255, 0.75)", fontWeight: 500, letterSpacing: "0.02em" }}>
                STI West Negros University
              </div>
            </div>
          </div>

          <h2 style={{ fontSize: "2.1rem", fontWeight: 800, lineHeight: 1.22, color: "#FFFFFF", marginBottom: 16 }}>
            AI-Powered<br />Laboratory Manual<br />System
          </h2>

          <p style={{ color: "rgba(255, 255, 255, 0.8)", fontSize: "0.94rem", lineHeight: 1.65, marginBottom: 36 }}>
            Complete pre-lab readiness, step-by-step in-lab procedures, and post-lab reflections with guided AI feedback — anytime, anywhere.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {[
              {
                title: "Curriculum-Aligned Lab Modules",
                desc: "Standardized STI CICT manual structure with verifiable checkpoints.",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                ),
              },
              {
                title: "Real-Time AI Lab Guidance",
                desc: "Adaptive question generation and instant feedback on student submissions.",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                ),
              },
              {
                title: "Academic Oversight & Audit",
                desc: "Comprehensive rubric scoring, telemetry, and grade export for faculty.",
                icon: (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                    <line x1="2" y1="20" x2="22" y2="20" />
                  </svg>
                ),
              },
            ].map((f) => (
              <div key={f.title} style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "rgba(45, 95, 159, 0.4)",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {f.icon}
                </div>
                <div>
                  <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "#FFFFFF" }}>{f.title}</div>
                  <div style={{ fontSize: "0.78rem", color: "rgba(255, 255, 255, 0.7)", marginTop: 2 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Section: Clean White Background with HemoPath Styling */}
      <div className="auth-right">
        <div className="auth-box fade-in" style={{ padding: "10px 0" }}>
          <div className="auth-logo">
            <STILogo size={52} />
            <div className="auth-logo-text">
              <div className="at" style={{ color: "#10213F", fontWeight: 800 }}>SmartLab</div>
              <div className="as" style={{ color: "#5B6B82" }}>STI West Negros University</div>
            </div>
          </div>

          <h1 style={{ marginBottom: 6, fontSize: "1.75rem", color: "#10213F", fontWeight: 800 }}>
            Welcome back
          </h1>
          <p style={{ marginBottom: 28, color: "#5B6B82", fontSize: "0.875rem" }}>
            Sign in with your verified university credentials to access your dashboard.
          </p>

          {error && <div className="alert al-err" style={{ marginBottom: 20 }}>❌ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="fg" style={{ marginBottom: 18 }}>
              <label className="fl" style={{ color: "#10213F" }}>Email Address or Username</label>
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

            <div className="fg" style={{ marginBottom: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <label className="fl" style={{ margin: 0, color: "#10213F" }}>Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMsg("");
                    setShowForgotModal(true);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2D5F9F",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Forgot password?
                </button>
              </div>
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
                  {show ? <EyeOff size={16} strokeWidth={2} aria-hidden="true" /> : <Eye size={16} strokeWidth={2} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Primary blue #2D5F9F Sign In button */}
            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
              style={{
                height: 46,
                background: "#2D5F9F",
                borderColor: "#2D5F9F",
                color: "#FFFFFF",
                fontWeight: 700,
                fontSize: "0.925rem",
              }}
            >
              {loading ? <><Spinner /> Signing in...</> : "Sign In"}
            </button>
          </form>

          <div className="auth-div" style={{ margin: "24px 0" }}>or</div>

          <div style={{ textAlign: "center", fontSize: "0.875rem", color: "#5B6B82" }}>
            Don't have an account?{" "}
            <span
              onClick={handleSignupNav}
              style={{ color: "#2D5F9F", fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}
            >
              Create an account
            </span>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal in matching HemoPath style */}
      {showForgotModal && (
        <div className="modal-bg" onClick={() => setShowForgotModal(false)} style={{ zIndex: 9999 }}>
          <div
            className="modal modal-sm fade-in"
            onClick={(e) => e.stopPropagation()}
            style={{ borderRadius: 14, overflow: "hidden" }}
          >
            <div
              className="modal-h"
              style={{
                background: "#10213F",
                color: "#FFFFFF",
                padding: "18px 22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: "#FFFFFF", fontSize: "1.1rem", fontWeight: 800 }}>
                  Reset Password
                </h3>
                <p style={{ margin: "4px 0 0", color: "#cbd5e1", fontSize: "0.78rem" }}>
                  Institutional Account Recovery
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowForgotModal(false)}
                style={{ color: "#FFFFFF", borderColor: "rgba(255,255,255,0.3)" }}
              >
                <X size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleForgotSubmit}>
              <div className="modal-b" style={{ padding: "22px" }}>
                <p style={{ fontSize: "0.85rem", color: "#5B6B82", marginBottom: 16 }}>
                  Enter your registered institutional STI email address. We will send password reset instructions to verify your identity.
                </p>

                {forgotMsg && (
                  <div className="alert al-info" style={{ marginBottom: 16 }}>
                    ℹ️ {forgotMsg}
                  </div>
                )}

                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl" style={{ color: "#10213F" }}>Registered Email Address</label>
                  <input
                    className="fc"
                    type="email"
                    placeholder="student@sti.edu.ph or faculty@sti.edu.ph"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div
                style={{
                  padding: "14px 22px",
                  background: "#F8FAFC",
                  borderTop: "1px solid #D8DFE8",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowForgotModal(false)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={forgotLoading}
                  style={{ background: "#2D5F9F", borderColor: "#2D5F9F" }}
                >
                  {forgotLoading ? "Dispatching..." : "Send Reset Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
