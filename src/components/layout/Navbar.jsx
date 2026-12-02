import { User, LogOut } from "lucide-react";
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
          <User size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div>
          <div style={{ fontSize: ".83rem", fontWeight: 700, color: "#fff" }}>{user.name}</div>
          <div style={{ fontSize: ".7rem", color: "rgba(255,255,255,.65)" }}>
            {roleLabel[user.role] || user.role}
          </div>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          style={{ color: "#fff", borderColor: "rgba(255,255,255,.3)", display: "inline-flex", alignItems: "center", gap: 6 }}
          onClick={onLogout}
        >
          <LogOut size={14} strokeWidth={2} aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </nav>
  );
}

