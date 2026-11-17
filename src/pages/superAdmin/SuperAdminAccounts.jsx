import { useState, useEffect } from "react";
import { DB, createAuthAccount, sendReset, flush, hashPassword, syncAllUserProfilesToUniformSchema } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import BackButton from "../../components/common/BackButton";
import { genTempPassword, nowISO, logAudit, roleBadge, roleLabel } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function SuperAdminAccounts({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [msg, setMsg] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "admin",
    studentId: "",
    department: "",
  });
  const [tempPwModal, setTempPwModal] = useState(null);
  const [deactivateConfirm, setDeactivateConfirm] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(null);
  const [filterRole, setFilterRole] = useState("");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    syncAllUserProfilesToUniformSchema(DB.users);
  }, []);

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
          count: DB.pendingAccounts.filter(p => p.status === "pending").length,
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

  const set = (k) => (e) => setCreateForm(f => ({ ...f, [k]: e.target.value }));

  const createAccount = async (e) => {
    e.preventDefault();
    if (!createForm.firstName || !createForm.email) return;
    const em = createForm.email.trim().toLowerCase();
    if (DB.users.find(u => u.email.toLowerCase() === em)) {
      setMsg("That email is already registered.");
      return;
    }
    const tempPw = genTempPassword();
    const res = await createAuthAccount(em, tempPw);
    if (res.error) {
      setMsg("Failed to create Firebase Auth user: " + res.error);
      return;
    }
    const uid = res.uid;
    const fullName = (createForm.firstName.trim() + " " + (createForm.lastName || "").trim()).trim();
    const username = em.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
    const hashedPassword = hashPassword(tempPw);
    const newUser = {
      accountStatus: "active",
      createdAt: nowISO(),
      department: createForm.department || "",
      email: em,
      fullName: fullName,
      id: uid,
      isActive: true,
      name: fullName,
      password: hashedPassword,
      role: createForm.role,
      status: "active",
      studentId: createForm.role === "student" ? createForm.studentId || "" : "",
      uid: uid,
      updatedAt: nowISO(),
      username: username,
    };
    DB.users.push(newUser);
    await flush();
    logAudit(user.name, "Created account", newUser.name + " (" + newUser.email + ") as " + roleLabel[newUser.role]);
    setShowCreate(false);
    setCreateForm({ firstName: "", lastName: "", email: "", role: "admin", studentId: "", department: "" });
    setTempPwModal({ name: newUser.name, email: newUser.email, password: tempPw });
    forceUpdate(n => n + 1);
  };

  const forceReset = async (u) => {
    const res = await sendReset(u.email);
    if (res.error) {
      setMsg("Password reset email failed: " + res.error);
    } else {
      setMsg("Secure password reset link has been dispatched to " + u.email + " via Firebase Authentication.");
      logAudit(user.name, "Sent password reset email", u.name + " (" + u.email + ")");
    }
    setResetConfirm(null);
    forceUpdate(n => n + 1);
  };

  const toggleDeactivate = async (u) => {
    const newStatus = u.status === "active" ? "deactivated" : "active";
    DB.users = DB.users.map(x => (x.id === u.id ? {
      ...x,
      status: newStatus,
      accountStatus: newStatus,
      isActive: newStatus === "active",
      updatedAt: nowISO(),
    } : x));
    await flush();
    logAudit(user.name, (newStatus === "active" ? "Reactivated" : "Deactivated") + " account", u.name + " (" + u.email + ")");
    setMsg(u.name + " was " + (newStatus === "active" ? "reactivated." : "deactivated."));
    setDeactivateConfirm(null);
    forceUpdate(n => n + 1);
  };

  const deleteUser = (u) => {
    DB.users = DB.users.filter(x => x.id !== u.id);
    DB.enrollments = DB.enrollments.filter(e => e.studentId !== u.id);
    logAudit(user.name, "Deleted account", u.name + " (" + u.email + ")");
    setMsg(u.name + "'s account was permanently deleted.");
    setDeleteConfirm(null);
    forceUpdate(n => n + 1);
  };

  const filtered = DB.users.filter(u => {
    if (filterRole && u.role !== filterRole) return false;
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="accounts" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.SUPER_ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />
        <div className="fb mb24">
          <div className="ph" style={{ margin: 0 }}>
            <h1>Account Management</h1>
            <p>Create accounts, manage roles, and handle password & security actions in one place.</p>
          </div>
          <div className="fac gap8">
            <button
              className="btn btn-outline"
              onClick={async () => {
                setSyncing(true);
                try {
                  await syncAllUserProfilesToUniformSchema(DB.users);
                  setMsg("All user records in Firestore have been synchronized to the uniform 15-field schema with SHA-256 hashed password (passwordHash removed).");
                } catch (e) {
                  setMsg("Sync error: " + (e.message || String(e)));
                } finally {
                  setSyncing(false);
                }
              }}
              disabled={syncing}
            >
              {syncing ? "🔄 Syncing..." : "⚡ Sync Uniform Schema & Hashes"}
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
              + Create Account
            </button>
          </div>
        </div>
        {msg && <div className="alert al-ok">✅ {msg}</div>}
        <div className="alert al-info">
          🔒 Passwords are never displayed in plain text — not even to a Super Admin. Use <strong>Force Reset</strong> to issue a new one-time temporary password instead.
        </div>
        {showCreate && (
          <div className="card mb20">
            <div className="card-h">
              <h3 style={{ margin: 0 }}>👤 Create New Account</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="card-b">
              <div className="alert al-info">
                🔐 A temporary password is generated automatically and shown once — share it securely with the user.
              </div>
              <form onSubmit={createAccount}>
                <div className="grid2">
                  <div className="fg">
                    <label className="fl">First Name *</label>
                    <input className="fc" value={createForm.firstName} onChange={set("firstName")} required />
                  </div>
                  <div className="fg">
                    <label className="fl">Last Name</label>
                    <input className="fc" value={createForm.lastName} onChange={set("lastName")} />
                  </div>
                </div>
                <div className="grid2">
                  <div className="fg">
                    <label className="fl">Email *</label>
                    <input className="fc" type="email" value={createForm.email} onChange={set("email")} required />
                  </div>
                  <div className="fg">
                    <label className="fl">Role *</label>
                    <select className="fc" value={createForm.role} onChange={set("role")}>
                      <option value="admin">Admin</option>
                      <option value="instructor">Instructor</option>
                      <option value="student">Student</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>
                </div>
                {createForm.role === "student" && (
                  <div className="fg">
                    <label className="fl">Student ID</label>
                    <input className="fc" value={createForm.studentId} onChange={set("studentId")} />
                  </div>
                )}
                <div className="fac gap8">
                  <button type="submit" className="btn btn-primary">Create Account</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "14px 18px" }}>
            <div className="grid2">
              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Search by Name or Email</label>
                <input className="fc" placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Filter by Role</label>
                <select className="fc" value={filterRole} onChange={e => setFilterRole(e.target.value)}>
                  <option value="">All Roles</option>
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-b" style={{ padding: 0 }}>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Security</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(u => (
                    <tr key={u.id}>
                      <td className="fac gap9">
                        <div className="avatar" style={{ background: "var(--pl)", color: "var(--p)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                          </svg>
                        </div>
                        <strong>{u.name}</strong>
                      </td>
                      <td className="ts tl">{u.email}</td>
                      <td><span className={"badge " + roleBadge[u.role]}>{roleLabel[u.role]}</span></td>
                      <td><span className="badge b-blue" style={{ fontSize: ".72rem" }}>Firebase Auth 🔒</span></td>
                      <td>
                        <span className={"badge " + (u.status === "active" ? "b-green" : "b-gray")}>
                          {u.status === "active" ? "● Active" : "○ " + u.status}
                        </span>
                      </td>
                      <td>
                        <div className="fac gap7" style={{ flexWrap: "wrap" }}>
                          <button className="btn btn-outline btn-sm" onClick={() => setResetConfirm(u)}>
                            Force Reset Password
                          </button>
                          <button className="btn btn-warn btn-sm" onClick={() => setDeactivateConfirm(u)}>
                            {u.status === "active" ? "Deactivate" : "Reactivate"}
                          </button>
                          {u.id !== user.id && (
                            <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(u)}>
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {tempPwModal && (
          <div className="modal-bg" onClick={() => setTempPwModal(null)}>
            <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>🔐 Temporary Password</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setTempPwModal(null)}>✕</button>
              </div>
              <div className="modal-b">
                <div className="alert al-warn">
                  ⚠️ This password is shown once and is not stored anywhere else. Copy it now and share it securely with {tempPwModal.name}.
                </div>
                <div className="fg">
                  <label className="fl">Email</label>
                  <div className="ts fw7">{tempPwModal.email}</div>
                </div>
                <div className="fg">
                  <label className="fl">Temporary Password</label>
                  <div className="code-pill" style={{ width: "100%", justifyContent: "center", fontSize: "1.05rem" }}>
                    {tempPwModal.password}
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    navigator.clipboard?.writeText(tempPwModal.password).catch(() => { });
                  }}
                >
                  Copy Password
                </button>
                <button className="btn btn-ghost btn-full mt8" onClick={() => setTempPwModal(null)}>
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          open={!!resetConfirm}
          onClose={() => setResetConfirm(null)}
          onConfirm={() => forceReset(resetConfirm)}
          title="Send Password Reset Email?"
          message={
            "A secure password reset link will be sent to " +
            (resetConfirm && resetConfirm.email) +
            " via Firebase Authentication. They will be able to choose a new password directly."
          }
          confirmLabel="Send Reset Link"
          icon="🔐"
        />
        <ConfirmModal
          open={!!deactivateConfirm}
          onClose={() => setDeactivateConfirm(null)}
          onConfirm={() => toggleDeactivate(deactivateConfirm)}
          title={deactivateConfirm && deactivateConfirm.status === "active" ? "Deactivate Account?" : "Reactivate Account?"}
          message={
            deactivateConfirm && deactivateConfirm.status === "active"
              ? (deactivateConfirm && deactivateConfirm.name) +
              " will be immediately signed out and unable to log back in until reactivated."
              : (deactivateConfirm && deactivateConfirm.name) + " will be able to sign in again."
          }
          confirmLabel={deactivateConfirm && deactivateConfirm.status === "active" ? "Deactivate" : "Reactivate"}
          danger={deactivateConfirm && deactivateConfirm.status === "active"}
        />
        <ConfirmModal
          open={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={() => deleteUser(deleteConfirm)}
          title="Permanently Delete Account?"
          message={
            'This permanently removes "' +
            (deleteConfirm && deleteConfirm.name) +
            '" (' +
            (deleteConfirm && deleteConfirm.email) +
            ") and cannot be undone. Their submissions and enrollments tied to this account will be orphaned."
          }
          requireTextMatch={deleteConfirm ? deleteConfirm.email : ""}
          confirmLabel="Delete Account"
          danger
        />
      </main>
    </div>
  );
}

