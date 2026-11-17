import STILogo from "../common/STILogo";
import { roleLabel } from "../../utils/constants";

export default function Navbar({ user, onLogout }) {
  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="brand">
        <STILogo size={44} variant="cict" />
        <div>
          <div className="brand-text">SmartLab</div>
          <div className="brand-sub">STI West Negros University</div>
        </div>
      </div>
      <div className="nav-user">
        <div className="avatar" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: ".83rem", fontWeight: 700, color: "#fff" }}>{user.name}</div>
          <div style={{ fontSize: ".7rem", color: "rgba(255,255,255,.65)" }}>
            {roleLabel[user.role] || user.role}
          </div>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          style={{ color: "#fff", borderColor: "rgba(255,255,255,.3)" }}
          onClick={onLogout}
        >
          Sign Out
        </button>
      </div>
    </nav>
  );
}

