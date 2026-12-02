import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import AppIcon from "../common/AppIcon";
import { changeStudentPassword } from "../../dataLayer";
import Spinner from "../common/Spinner";
import STILogo from "../common/STILogo";

export default function ForcePasswordChangeModal({ user, onPasswordChanged }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Password strength calculation
  const getStrength = () => {
    let s = 0;
    if (newPassword.length >= 8) s++;
    if (/[A-Z]/.test(newPassword)) s++;
    if (/[0-9]/.test(newPassword)) s++;
    if (/[^A-Za-z0-9]/.test(newPassword)) s++;
    return s;
  };
  const strength = getStrength();
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["", "#ef4444", "#f59e0b", "#10b981", "#059669"];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!newPassword || newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please verify.");
      return;
    }
    if (strength < 2) {
      setError("Please choose a stronger password (include uppercase letters, numbers, or symbols).");
      return;
    }

    setLoading(true);
    const res = await changeStudentPassword(user.id || user.uid, newPassword);
    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      if (onPasswordChanged) onPasswordChanged();
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.85)",
        backdropFilter: "blur(8px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        className="card fade-in"
        style={{
          maxWidth: 520,
          width: "100%",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid rgba(255, 255, 255, 0.15)",
        }}
      >
        <div
          style={{
            background: "#10213F",
            color: "#ffffff",
            padding: "24px 28px",
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <STILogo size={54} />
          <div>
            <div style={{ fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", color: "#fdb813", letterSpacing: "0.08em" }}>
              Action Required — First Login
            </div>
            <h2 style={{ margin: "4px 0 0", fontSize: "1.35rem", color: "#ffffff", fontWeight: 800 }}>
              Set Your Personal Password
            </h2>
          </div>
        </div>

        <div style={{ padding: "28px" }}>
          <div className="alert al-warn mb20" style={{ fontSize: "0.86rem", lineHeight: 1.5 }}>
            <AppIcon name="key" size={16} style={{ marginTop: 2 }} />
            <span>Welcome, <strong>{user.name || user.fullName}</strong>! You signed in with a temporary password issued by your instructor. For account security, you must create a new personal password before accessing your laboratory manuals and activities.</span>
          </div>

          {error && (
            <div className="alert al-err mb20" style={{ fontSize: "0.86rem" }}>
              <AppIcon name="alert" size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="fg mb16">
              <label className="fl">Student ID</label>
              <input
                className="fc"
                type="text"
                value={user.studentId || user.username || "Student"}
                disabled
                style={{ background: "#f1f5f9", color: "#475569", fontWeight: 700 }}
              />
            </div>

            <div className="fg mb16">
              <label className="fl">New Personal Password *</label>
              <div style={{ position: "relative" }}>
                <input
                  className="fc"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters (letters, numbers, symbols)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.95rem",
                    color: "var(--t2)",
                  }}
                >
                  {showPassword ? <Eye size={16} strokeWidth={2} /> : <EyeOff size={16} strokeWidth={2} />}
                </button>
              </div>

              {newPassword && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", marginBottom: 4 }}>
                    <span style={{ color: "var(--t2)" }}>Password Strength:</span>
                    <strong style={{ color: strengthColors[strength] }}>{strengthLabels[strength]}</strong>
                  </div>
                  <div style={{ height: 4, background: "#e2e8f0", borderRadius: 99, overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${(strength / 4) * 100}%`,
                        background: strengthColors[strength],
                        transition: "all 0.3s ease",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="fg mb24">
              <label className="fl">Confirm New Password *</label>
              <input
                className="fc"
                type={showPassword ? "text" : "password"}
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading}
              style={{
                padding: "12px",
                fontSize: "1rem",
                fontWeight: 700,
                borderRadius: 8,
                background: "#2D5F9F",
                borderColor: "#2D5F9F",
              }}
            >
              {loading ? (
                <span className="fac gap8" style={{ justifyContent: "center" }}>
                  <Spinner size={18} /> Updating Password...
                </span>
              ) : (
                "Save Password & Open Dashboard →"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
