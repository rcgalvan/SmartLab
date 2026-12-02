import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  createAdminAccount,
  updateUserStatus,
  resetUserPassword,
  updateUserProfile,
  sendReset,
  flush,
  syncAllUserProfilesToUniformSchema,
  subscribeDB,
  fetchUsers,
  deduplicateUsers,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import BackButton from "../../components/common/BackButton";
import Spinner from "../../components/common/Spinner";
import { genTempPassword, roleBadge, roleLabel } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { getSuperAdminSidebarItems } from "../../constants/sidebarConfig";

export default function SuperAdminAccounts({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [loading, setLoading] = useState(!(DB.users && DB.users.length > 0));
  const [msg, setMsg] = useState(null);
  const [activeTab, setActiveTab] = useState("admin"); // 'admin' | 'instructor' | 'student'
  const [search, setSearch] = useState("");

  // Modal States
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [adminForm, setAdminForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    department: "Administration",
    username: "",
    password: "",
  });

  const [tempPwModal, setTempPwModal] = useState(null);
  const [editAdmin, setEditAdmin] = useState(null);
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(null);

  useEffect(() => {
    let mounted = true;
    const unsub = subscribeDB(() => {
      if (mounted) {
        forceUpdate((n) => n + 1);
        setLoading(false);
      }
    });

    // Ensure database users are synchronized and loaded on mount
    fetchUsers()
      .then((users) => {
        if (mounted) {
          setLoading(false);
          forceUpdate((n) => n + 1);
          syncAllUserProfilesToUniformSchema(users);
        }
      })
      .catch((err) => {
        console.warn("[SuperAdminAccounts] fetch error:", err);
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      unsub();
    };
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

  const pendingCount = (DB.pendingAccounts || []).filter((p) => p.status === "pending" || p.accountStatus === "pending").length;
  const defaultSidebar = sidebar || getSuperAdminSidebarItems(pendingCount);

  const allUsers = deduplicateUsers(DB.users || []);
  const admins = allUsers.filter((u) => u.role === "admin" || u.role === "super_admin");
  const instructors = allUsers.filter((u) => u.role === "instructor");
  const students = allUsers.filter((u) => u.role === "student");

  const currentList = activeTab === "admin" ? admins : activeTab === "instructor" ? instructors : students;

  const filtered = currentList.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || u.fullName || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.username || "").toLowerCase().includes(q) ||
      (u.department || "").toLowerCase().includes(q) ||
      (u.studentId || "").toLowerCase().includes(q)
    );
  });

  const handleOpenCreateAdmin = () => {
    const pw = genTempPassword();
    setAdminForm({
      firstName: "",
      lastName: "",
      email: "",
      department: "Administration",
      username: "",
      password: pw,
    });
    setShowCreateAdmin(true);
  };

  const handleCreateAdminSubmit = async (e) => {
    e.preventDefault();
    if (!adminForm.firstName || !adminForm.email) return;

    setCreateLoading(true);
    const fullName = `${adminForm.firstName} ${adminForm.lastName}`.trim();
    const uname = adminForm.username.trim() || adminForm.email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");

    const res = await createAdminAccount({
      firstName: adminForm.firstName,
      lastName: adminForm.lastName,
      fullName,
      email: adminForm.email,
      department: adminForm.department,
      username: uname,
      password: adminForm.password || genTempPassword(),
      createdBy: user.id || user.uid,
      createdByName: user.name || user.fullName,
    });

    setCreateLoading(false);

    if (res.error) {
      setMsg({ type: "err", text: res.error });
    } else {
      setShowCreateAdmin(false);
      setTempPwModal({
        name: fullName,
        email: adminForm.email,
        username: uname,
        password: res.tempPassword,
      });
      setMsg({ type: "ok", text: `Successfully created Admin account for ${fullName}!` });
      forceUpdate((n) => n + 1);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusConfirm) return;
    const newActive = !statusConfirm.isActive;
    const newStatus = newActive ? "active" : "deactivated";

    await updateUserStatus(statusConfirm.id || statusConfirm.uid, newStatus, newActive, user.name || "Super Admin");
    setStatusConfirm(null);
    setMsg({ type: "ok", text: `Account status updated to ${newStatus}.` });
    forceUpdate((n) => n + 1);
  };

  const handleResetPassword = async () => {
    if (!resetConfirm) return;
    const newTemp = genTempPassword();
    await resetUserPassword(resetConfirm.id || resetConfirm.uid, newTemp, user.name || "Super Admin");

    // Also send reset email
    if (resetConfirm.email) {
      sendReset(resetConfirm.email).catch(() => {});
    }

    setResetConfirm(null);
    setTempPwModal({
      name: resetConfirm.name || resetConfirm.fullName,
      email: resetConfirm.email,
      username: resetConfirm.username,
      password: newTemp,
      isReset: true,
    });
    forceUpdate((n) => n + 1);
  };

  const handleEditAdminSubmit = async (e) => {
    e.preventDefault();
    if (!editAdmin) return;

    await updateUserProfile(
      editAdmin.id || editAdmin.uid,
      {
        name: editAdmin.name,
        fullName: editAdmin.name,
        department: editAdmin.department,
      },
      user.name || "Super Admin"
    );

    setEditAdmin(null);
    setMsg({ type: "ok", text: `Successfully updated profile for ${editAdmin.name}.` });
    forceUpdate((n) => n + 1);
  };

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="accounts" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.SUPER_ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                Account Management <AppIcon name="accounts" size={24} style={{ color: "#2D5F9F" }} />
              </h1>
              <p>Super Admin hierarchy: Create and manage system administrators, with full audit oversight across all roles.</p>
            </div>
            {activeTab === "admin" && (
              <button
                className="btn btn-primary"
                onClick={handleOpenCreateAdmin}
                style={{ background: "#0066cc", borderColor: "#0066cc", borderRadius: 999, fontWeight: 700 }}
              >
                + Create Admin Account
              </button>
            )}
          </div>
        </div>

        {msg && (
          <div className={"alert mb20 " + (msg.type === "ok" ? "al-ok" : "al-err")}>
            <AppIcon name={msg.type === "ok" ? "checkCircle" : "alert"} size={16} /> {msg.text}
          </div>
        )}

        {/* ROLE TABS */}
        <div style={{ display: "flex", gap: 10, borderBottom: "1px solid #e2e8f0", marginBottom: 20, paddingBottom: 10 }}>
          {[
            { key: "admin", label: `System Admins (${admins.length})`, icon: "shield" },
            { key: "instructor", label: `Faculty / Instructors (${instructors.length})`, icon: "instructors" },
            { key: "student", label: `Students (${students.length})`, icon: "instructors" },
          ].map((tab) => (
            <button
              key={tab.key}
              className={`btn btn-sm ${activeTab === tab.key ? "btn-primary" : "btn-ghost"}`}
              onClick={() => {
                setActiveTab(tab.key);
                setSearch("");
              }}
              style={{
                borderRadius: 999,
                fontWeight: activeTab === tab.key ? 800 : 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <AppIcon name={tab.icon} size={14} /> {tab.label}
            </button>
          ))}
        </div>

        {/* SEARCH BAR */}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "14px 18px", display: "flex", gap: 12, alignItems: "center" }}>
            <AppIcon name="search" size={16} style={{ color: "#64748b" }} />
            <input
              className="fc"
              style={{ width: "100%", border: "none", outline: "none", background: "transparent", fontSize: ".92rem" }}
              placeholder={`Search in ${roleLabel[activeTab]} accounts...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="btn btn-ghost btn-xs" onClick={() => setSearch("")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <AppIcon name="close" size={13} /> Clear
              </button>
            )}
          </div>
        </div>

        {/* ACCOUNTS TABLE */}
        <div className="card">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>
              {activeTab === "admin"
                ? `Admin Accounts (${filtered.length})`
                : activeTab === "instructor"
                ? `Faculty Accounts (Managed by Admin) (${filtered.length})`
                : `Student Accounts (Generated via Class Imports) (${filtered.length})`}
            </h3>
          </div>
          <div className="card-b" style={{ padding: 0 }}>
            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 48, gap: 12 }}>
                <Spinner dark />
                <span style={{ fontSize: "0.88rem", color: "#64748b", fontWeight: 600 }}>Loading verified accounts from database...</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty" style={{ padding: 36 }}>
                <div className="ei"><AppIcon name="accounts" size={40} strokeWidth={1.6} /></div>
                <h3>No Accounts Found</h3>
                <p style={{ color: "#64748b" }}>
                  {activeTab === "admin"
                    ? "Click '+ Create Admin Account' to add a new administrator."
                    : "No accounts match the current filter."}
                </p>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Account Name</th>
                      <th>Email & Username</th>
                      {activeTab === "student" && <th>Student ID</th>}
                      <th>Department / Role</th>
                      <th>Status</th>
                      <th>Created</th>
                      {activeTab === "admin" && <th style={{ textAlign: "right" }}>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((u) => {
                      const isActive = u.isActive !== false && u.status !== "deactivated" && u.status !== "inactive";
                      return (
                        <tr key={u.id || u.uid}>
                          <td className="fw7">
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <AppIcon name={u.role === "super_admin" ? "crown" : activeTab === "admin" ? "shield" : "instructors"} size={14} style={{ color: "#2D5F9F" }} />
                              {u.name || u.fullName}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontSize: "0.84rem", color: "#1e293b" }}>{u.email}</div>
                            <div style={{ fontSize: "0.74rem", color: "#64748b" }}>@{u.username || "—"}</div>
                          </td>
                          {activeTab === "student" && (
                            <td>
                              <span className="code-pill" style={{ fontSize: "0.78rem" }}>
                                {u.studentId || "—"}
                              </span>
                            </td>
                          )}
                          <td>
                            <span style={{ fontSize: "0.82rem", color: "#334155" }}>
                              {u.department || (u.role === "super_admin" ? "Super Admin" : roleLabel[u.role] || "CICT")}
                            </span>
                          </td>
                          <td>
                            <span className={"badge " + (isActive ? "b-green" : "b-gray")} style={{ fontSize: "0.72rem" }}>
                              {isActive ? "Active" : "Deactivated"}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                            </span>
                          </td>
                          {activeTab === "admin" && (
                            <td style={{ textAlign: "right" }}>
                              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                                <button className="btn btn-outline btn-xs" onClick={() => setEditAdmin({ ...u })} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                  <AppIcon name="edit" size={13} /> Edit
                                </button>
                                <button className="btn btn-outline btn-xs" onClick={() => setResetConfirm(u)} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                  <AppIcon name="key" size={13} /> Reset PW
                                </button>
                                {u.role === "super_admin" ? (
                                  <span className="badge b-blue" style={{ fontSize: "0.72rem" }}>
                                    Primary
                                  </span>
                                ) : (
                                  <button
                                    className={"btn btn-xs " + (isActive ? "btn-ghost" : "btn-primary")}
                                    onClick={() => setStatusConfirm(u)}
                                    style={{ fontSize: "0.74rem" }}
                                  >
                                    {isActive ? "Deactivate" : "Activate"}
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* CREATE ADMIN MODAL */}
        {showCreateAdmin && (
          <div className="modal-bg" onClick={() => setShowCreateAdmin(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Create System Admin Account</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowCreateAdmin(false)} aria-label="Close create admin modal">×</button>
              </div>
              <form onSubmit={handleCreateAdminSubmit}>
                <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="fg">
                      <label className="fl">First Name *</label>
                      <input
                        className="fc"
                        placeholder="e.g. John"
                        value={adminForm.firstName}
                        onChange={(e) => setAdminForm((f) => ({ ...f, firstName: e.target.value }))}
                        required
                        autoFocus
                      />
                    </div>
                    <div className="fg">
                      <label className="fl">Last Name *</label>
                      <input
                        className="fc"
                        placeholder="e.g. Admin"
                        value={adminForm.lastName}
                        onChange={(e) => setAdminForm((f) => ({ ...f, lastName: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div className="fg">
                    <label className="fl">Admin Email Address *</label>
                    <input
                      className="fc"
                      type="email"
                      placeholder="admin@smartlab.edu"
                      value={adminForm.email}
                      onChange={(e) => setAdminForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="fg">
                      <label className="fl">Department / Office</label>
                      <input
                        className="fc"
                        placeholder="Administration / CICT"
                        value={adminForm.department}
                        onChange={(e) => setAdminForm((f) => ({ ...f, department: e.target.value }))}
                      />
                    </div>
                    <div className="fg">
                      <label className="fl">Username</label>
                      <input
                        className="fc"
                        placeholder="Auto-generated if blank"
                        value={adminForm.username}
                        onChange={(e) => setAdminForm((f) => ({ ...f, username: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="fg">
                    <label className="fl">Initial Password *</label>
                    <input
                      className="fc"
                      type="text"
                      value={adminForm.password}
                      onChange={(e) => setAdminForm((f) => ({ ...f, password: e.target.value }))}
                      required
                    />
                    <div className="fhint">Strong password generated. Share securely with the administrator.</div>
                  </div>
                </div>

                <div className="modal-f" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowCreateAdmin(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={createLoading}>
                    {createLoading ? (
                      <span className="fac gap8">
                        <Spinner size={16} /> Creating Admin...
                      </span>
                    ) : (
                      "Create Admin Account →"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* EDIT ADMIN MODAL */}
        {editAdmin && (
          <div className="modal-bg" onClick={() => setEditAdmin(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Edit Admin Profile</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditAdmin(null)} aria-label="Close edit admin modal">×</button>
              </div>
              <form onSubmit={handleEditAdminSubmit}>
                <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="fg">
                    <label className="fl">Full Name</label>
                    <input
                      className="fc"
                      value={editAdmin.name || editAdmin.fullName}
                      onChange={(e) => setEditAdmin((u) => ({ ...u, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">Department / Office</label>
                    <input
                      className="fc"
                      value={editAdmin.department || ""}
                      onChange={(e) => setEditAdmin((u) => ({ ...u, department: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="modal-f" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEditAdmin(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CREDENTIALS VIEW MODAL */}
        {tempPwModal && (
          <div className="modal-bg" onClick={() => setTempPwModal(null)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Admin Credentials</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setTempPwModal(null)} aria-label="Close credentials modal">×</button>
              </div>
              <div className="modal-b">
                <div className="alert al-ok mb16">
                  {tempPwModal.isReset
                    ? `Password reset successful for ${tempPwModal.name}!`
                    : `Admin account provisioned for ${tempPwModal.name}!`}
                </div>
                <div className="fg mb12">
                  <label className="fl">Login Email / Username</label>
                  <div className="ts fw7">{tempPwModal.email}</div>
                </div>
                <div className="fg mb16">
                  <label className="fl">Temporary Password</label>
                  <div className="code-pill" style={{ width: "100%", justifyContent: "center", fontSize: "1.05rem" }}>
                    {tempPwModal.password}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    navigator.clipboard?.writeText(tempPwModal.password).catch(() => {});
                  }}
                >
                  Copy Password
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-full mt8"
                  onClick={() => setTempPwModal(null)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVATE / DEACTIVATE CONFIRM MODAL */}
        <ConfirmModal
          open={!!statusConfirm}
          onClose={() => setStatusConfirm(null)}
          onConfirm={handleToggleStatus}
          title={statusConfirm?.isActive !== false ? "Deactivate Admin Account" : "Activate Admin Account"}
          message={`Are you sure you want to ${statusConfirm?.isActive !== false ? "deactivate" : "activate"} administrator ${statusConfirm?.name}?`}
          confirmLabel={statusConfirm?.isActive !== false ? "Deactivate Account" : "Activate Account"}
          danger={statusConfirm?.isActive !== false}
        />

        {/* RESET PASSWORD CONFIRM MODAL */}
        <ConfirmModal
          open={!!resetConfirm}
          onClose={() => setResetConfirm(null)}
          onConfirm={handleResetPassword}
          title="Reset Admin Password"
          message={`Generate a new temporary password for administrator ${resetConfirm?.name}?`}
          confirmLabel="Reset Password"
          danger={false}
        />
      </main>
    </div>
  );
}
