
import { useState } from "react";
import AppIcon from "../../components/common/AppIcon";
import { signUpPending, isUsernameAvailable } from "../../dataLayer";
import Spinner from "../../components/common/Spinner";
import STILogo from "../../components/common/STILogo";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function SignupPage({ onAccountCreated, goLogin }) {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirm: "",
    role: "student",
    studentId: "",
    department: "",
  });
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [isPendingApproval, setIsPendingApproval] = useState(false);

  const handleLoginNav = () => {
    if (goLogin) goLogin();
    else if (router?.navigate) router.navigate(ROUTES.LOGIN);
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const pwStrength = () => {
    const p = form.password;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };
  const pwColors = ["", "var(--err)", "var(--warn)", "var(--warn)", "var(--ok)"];
  const pwLabels = ["", "Weak", "Fair", "Good", "Strong"];
  const str = pwStrength();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = [];
    const cleanUname = form.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");

    if (!form.firstName.trim()) errs.push("First name is required.");
    if (!cleanUname || cleanUname.length < 3) errs.push("Username must be at least 3 characters (alphanumeric, dots, underscores).");
    if (!form.email.trim()) errs.push("Valid email address is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.push("Please provide a valid email address.");
    if (form.password.length < 8) errs.push("Password must be at least 8 characters.");
    if (form.password !== form.confirm) errs.push("Passwords do not match.");

    setErrors(errs);
    if (errs.length) return;

    setLoading(true);

    // Pre-validate username uniqueness before Firebase Auth creation
    const available = await isUsernameAvailable(cleanUname);
    if (!available) {
      setErrors([`The username "${cleanUname}" is already taken. Please choose another.`]);
      setLoading(false);
      return;
    }

    const res = await signUpPending({ ...form, username: cleanUname });
    setLoading(false);

    if (res.error) {
      setErrors([res.error]);
    } else {
      setIsPendingApproval(Boolean(res.isPending));
      setDone(true);
      if (onAccountCreated) onAccountCreated();
    }
  };

  if (done) {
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
            <h2>{isPendingApproval ? "Almost there." : "Account Ready!"}</h2>
            <p style={{ marginTop: 14 }}>
              {isPendingApproval
                ? "Instructor accounts are verified by a Super Admin before activation to maintain academic security."
                : "Your student account has been created successfully and is ready to sign in."}
            </p>
          </div>
        </div>
        <div className="auth-right">
          <div className="auth-box fade-in" style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ marginBottom: 14 }}><AppIcon name={isPendingApproval ? "pending" : "checkCircle"} size={52} style={{ color: isPendingApproval ? "#d97706" : "#16a34a" }} /></div>
            <h1 style={{ marginBottom: 8, fontSize: "1.75rem" }}>
              {isPendingApproval ? "Request Submitted" : "Registration Complete!"}
            </h1>
            <p className="tl" style={{ marginBottom: 28, color: "var(--t2)", lineHeight: 1.6 }}>
              {isPendingApproval
                ? "Your faculty account request has been routed to a Super Admin for role authorization. You will be able to sign in once approved."
                : "Your student profile is active. You can now sign in using your registered email or username."}
            </p>
            <button className="btn btn-primary btn-lg btn-full" onClick={handleLoginNav}>
              Proceed to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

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
          <p style={{ marginTop: 14 }}>Experience AI-powered laboratory education tailored to the STI West Negros University curriculum.</p>
          {[["activities", "Pre-Lab Activities — Prepare concepts before the lab"], ["topics", "In-Lab Guidance — Step-by-step procedures & verification"], ["manuals", "Post-Lab Analysis — Hands-on submissions & instant AI feedback"]].map(([ic, t]) => (
            <div key={t} style={{ background: "rgba(255,255,255,.1)", borderRadius: 12, padding: "13px 15px", marginTop: 13, position: "relative", zIndex: 1 }}>
              <div style={{ fontWeight: 700, color: "#fff", fontSize: ".875rem", display: "flex", alignItems: "center", gap: 8 }}><AppIcon name={ic} size={16} /> {t}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-box fade-in" style={{ maxWidth: 480, padding: "20px 0" }}>
          <div className="auth-logo">
            <STILogo size={52} />
            <div className="auth-logo-text">
              <div className="at">SmartLab</div>
              <div className="as">STI West Negros University</div>
            </div>
          </div>
          <h1 style={{ marginBottom: 5, fontSize: "1.75rem" }}>Create Account</h1>
          <p className="tl ts" style={{ marginBottom: 18, color: "var(--t2)" }}>
            Register your student or faculty credentials.
          </p>
          {errors.length > 0 && (
            <div className="alert al-err" style={{ marginBottom: 18 }}>
              <AppIcon name="alert" size={16} /> <div>{errors.map((e, i) => <div key={i}>{e}</div>)}</div>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="fg" style={{ marginBottom: 16 }}>
              <label className="fl">Account Role</label>
              <div className="grid2">
                {[
                  { r: "student", label: "Student", icon: "instructors" },
                  { r: "instructor", label: "Instructor", icon: "shield" },
                ].map(({ r, label, icon }) => (
                  <div
                    key={r}
                    className={"role-card" + (form.role === r ? " sel" : "")}
                    onClick={() => setForm((f) => ({ ...f, role: r }))}
                    style={{ cursor: "pointer" }}
                  >
                    <div><AppIcon name={icon} size={24} style={{ color: "#2D5F9F" }} /></div>
                    <div style={{ fontWeight: 700, fontSize: ".875rem", marginTop: 4 }}>{label}</div>
                  </div>
                ))}
              </div>
              <div className="fhint" style={{ marginTop: 6 }}>
                {form.role === "instructor"
                  ? "Instructor accounts undergo Super Admin verification before activation."
                  : "Administrative accounts (Admin/Super Admin) are provisioned directly by institution administrators."}
              </div>
            </div>

            <div className="grid2" style={{ marginBottom: 14 }}>
              <div className="fg">
                <label className="fl">First Name *</label>
                <input className="fc" placeholder="Juan" value={form.firstName} onChange={set("firstName")} required />
              </div>
              <div className="fg">
                <label className="fl">Last Name</label>
                <input className="fc" placeholder="Dela Cruz" value={form.lastName} onChange={set("lastName")} />
              </div>
            </div>

            <div className="grid2" style={{ marginBottom: 14 }}>
              <div className="fg">
                <label className="fl">Unique Username *</label>
                <input
                  className="fc"
                  placeholder="e.g. juan_delacruz"
                  value={form.username}
                  onChange={(e) => setForm((f) => ({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "") }))}
                  required
                />
              </div>
              <div className="fg">
                <label className="fl">University Email *</label>
                <input className="fc" type="email" placeholder="you@sti.edu.ph" value={form.email} onChange={set("email")} required />
              </div>
            </div>

            {form.role === "student" && (
              <div className="fg" style={{ marginBottom: 14 }}>
                <label className="fl">Student ID</label>
                <input className="fc" placeholder="e.g. 26-1435-708" value={form.studentId} onChange={set("studentId")} />
              </div>
            )}

            <div className="fg" style={{ marginBottom: 14 }}>
              <label className="fl">Department / College</label>
              <select className="fc" value={form.department} onChange={set("department")}>
                <option value="">Select Department</option>
                {[
                  "College of Information and Communications Technology",
                  "Computer Science Department",
                  "Information Technology Department",
                  "College of Engineering",
                  "Other Academic Department",
                ].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="grid2" style={{ marginBottom: 10 }}>
              <div className="fg">
                <label className="fl">Password *</label>
                <input className="fc" type="password" placeholder="Min. 8 characters" value={form.password} onChange={set("password")} required />
              </div>
              <div className="fg">
                <label className="fl">Confirm Password *</label>
                <input className="fc" type="password" placeholder="Repeat password" value={form.confirm} onChange={set("confirm")} required />
              </div>
            </div>

            {form.password && (
              <div className="fg" style={{ marginBottom: 16 }}>
                <div className="prog">
                  <div className="prog-f" style={{ width: str * 25 + "%", background: pwColors[str] }} />
                </div>
                <div className="fhint" style={{ marginTop: 4 }}>
                  {str > 0 ? "Password strength: " + pwLabels[str] : ""}
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ height: 46, marginTop: 8 }}>
              {loading
                ? <><Spinner /> Registering account...</>
                : form.role === "instructor"
                  ? "Submit Instructor Request"
                  : "Create Student Account"}
            </button>
          </form>
          <div className="auth-div" style={{ margin: "22px 0" }}>or</div>
          <div style={{ textAlign: "center", fontSize: ".875rem", color: "var(--t2)" }}>
            Already have an account?{" "}
            <span onClick={handleLoginNav} style={{ color: "var(--p)", fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>
              Sign in
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

