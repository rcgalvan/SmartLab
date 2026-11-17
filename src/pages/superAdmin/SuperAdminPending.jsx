import { useState } from "react";
import { DB, flush, formatUniformUserDoc } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import BackButton from "../../components/common/BackButton";
import { nowISO, logAudit, roleBadge, roleLabel } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function SuperAdminPending({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [msg, setMsg] = useState("");
  const [rejectConfirm, setRejectConfirm] = useState(null);
  const pending = DB.pendingAccounts.filter(p => p.status === "pending");

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.SUPER_ADMIN.DASHBOARD);
      else if (target === "pending") router.navigate(ROUTES.SUPER_ADMIN.PENDING);
      else if (target === "accounts") router.navigate(ROUTES.SUPER_ADMIN.ACCOUNTS);
      else if (target === "history") router.navigate(ROUTES.SUPER_ADMIN.AUDIT);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const defaultSidebar = sidebar || [
    {
      label: null,
      items: [
        { key: "dashboard", icon: "🏠", label: "Dashboard" },
        {
          key: "pending",
          icon: "⏰",
          label: "Pending Approvals",
          count: pending.length,
        },
        { key: "accounts", icon: "👥", label: "Account Management" },
      ],
    },
    {
      label: "System",
      items: [
        { key: "history", icon: "📜", label: "History" },
        { key: "logout", icon: "🚪", label: "Logout" },
      ],
    },
  ];

  const approve = async (p) => {
    const uid = p.uid || p.id;
    const fullName = p.fullName || p.name;
    const username = p.username || (p.email ? p.email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "") : "");
    const uniformUser = formatUniformUserDoc({
      ...p,
      id: uid,
      uid: uid,
      name: fullName,
      fullName: fullName,
      username: username,
      email: p.email,
      role: p.role,
      studentId: p.studentId || "",
      department: p.department || "",
      status: "active",
      accountStatus: "active",
      isActive: true,
      createdAt: p.requestedAt || p.createdAt || nowISO(),
      updatedAt: nowISO(),
    }, uid);
    DB.users.push(uniformUser);
    DB.pendingAccounts = DB.pendingAccounts.map(x => (x.id === p.id ? { ...x, status: "approved", accountStatus: "approved", updatedAt: nowISO() } : x));
    await flush();
    logAudit(user.name, "Approved account", fullName + " (" + p.email + ") as " + roleLabel[p.role]);
    setMsg(fullName + "'s account was approved and activated.");
    forceUpdate(n => n + 1);
  };

  const reject = async (p) => {
    DB.pendingAccounts = DB.pendingAccounts.map(x => (x.id === p.id ? { ...x, status: "rejected", accountStatus: "rejected", updatedAt: nowISO() } : x));
    await flush();
    logAudit(user.name, "Rejected account request", (p.fullName || p.name) + " (" + p.email + ")");
    setMsg((p.fullName || p.name) + "'s account request was rejected.");
    setRejectConfirm(null);
    forceUpdate(n => n + 1);
  };

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="pending" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.SUPER_ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />
        <div className="ph">
          <h1>Pending Approvals</h1>
          <p>Review new student and instructor account requests before they can sign in.</p>
        </div>
        {msg && <div className="alert al-ok">✅ {msg}</div>}
        {pending.length === 0 ? (
          <div className="empty">
            <div className="ei">✅</div>
            <h3>All caught up</h3>
            <p>No account requests waiting for review.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {pending.map(p => (
              <div key={p.id} className="card">
                <div className="card-b">
                  <div className="fb gap16" style={{ flexWrap: "wrap" }}>
                    <div className="fac gap12">
                      <div
                        className="avatar"
                        style={{ background: "var(--pl)", color: "var(--p)", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                      <div>
                        <div className="fac gap8 mb4">
                          <strong>{p.name}</strong>
                          <span className={"badge " + roleBadge[p.role]}>{roleLabel[p.role]}</span>
                        </div>
                        <div className="txs tl">
                          {p.email}
                          {p.studentId ? " · " + p.studentId : ""}
                          {p.department ? " · " + p.department : ""}
                        </div>
                        <div className="txs tm mt4">Requested {new Date(p.requestedAt).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="fac gap8">
                      <button className="btn btn-success btn-sm" onClick={() => approve(p)}>
                        ✓ Approve
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setRejectConfirm(p)}>
                        ✕ Reject
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <ConfirmModal
          open={!!rejectConfirm}
          onClose={() => setRejectConfirm(null)}
          onConfirm={() => reject(rejectConfirm)}
          title="Reject Account Request?"
          message={
            '"' +
            (rejectConfirm && rejectConfirm.name) +
            "\" won't be able to sign in. They would need to submit a new request to be reconsidered."
          }
          confirmLabel="Reject Request"
          danger
        />
      </main>
    </div>
  );
}

