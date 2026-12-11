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
import AccountsManagerTable from "../../components/common/AccountsManagerTable";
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
    position: "Secretary",
    programCode: "BSIT",
    username: "",
    password: "",
  });

  const [tempPwModal, setTempPwModal] = useState(null);
  const [editAdmin, setEditAdmin] = useState(null);
  const [discardConfirm, setDiscardConfirm] = useState(false);
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(null);

  useEffect(() => {
    const anyOpen = Boolean(showCreateAdmin || editAdmin || tempPwModal || discardConfirm);
    if (!anyOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [showCreateAdmin, editAdmin, tempPwModal, discardConfirm]);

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

  const handleRequestCloseCreateAdmin = () => {
    const hasTyped =
      adminForm.firstName.trim() ||
      adminForm.lastName.trim() ||
      adminForm.email.trim() ||
      adminForm.username.trim();
    if (hasTyped) {
      setDiscardConfirm(true);
    } else {
      setShowCreateAdmin(false);
    }
  };

  const handleOpenCreateAdmin = () => {
    const pw = genTempPassword();
    setAdminForm({
      firstName: "",
      lastName: "",
      email: "",
      position: "Secretary",
      programCode: "BSIT",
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
      position: adminForm.position,
      programCode: adminForm.position === "Dean" ? "" : adminForm.programCode,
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

        <AccountsManagerTable
          title="Account Management"
          breadcrumb="Super Admin / Account Management"
          hideHeader={true}
          readOnlyAdminNames={true}
          users={allUsers}
          actorName={user?.name || "Super Admin"}
          roleOptions={[
            { value: "super_admin", label: "Super Admin" },
            { value: "admin", label: "Admin" },
            { value: "instructor", label: "Faculty" },
            { value: "student", label: "Student" },
          ]}
          showProgramFilter={true}
          allowPositionProgramEdit={true}
          emptyMessage="No accounts matched your filters."
          onUpdated={() => forceUpdate((n) => n + 1)}
        />

        {/* CREATE ADMIN MODAL */}
        {showCreateAdmin && (
          <div className="modal-bg">
            <div className="modal" style={{ maxWidth: 540 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Create System Admin Account</h3>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleRequestCloseCreateAdmin}
                  aria-label="Close create admin modal"
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleCreateAdminSubmit}>
                <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div className="fg" style={{ marginBottom: 0 }}>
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
                    <div className="fg" style={{ marginBottom: 0 }}>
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

                  <div className="fg" style={{ marginBottom: 0 }}>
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

                  <div style={{ display: "grid", gridTemplateColumns: adminForm.position === "Dean" ? "1fr" : "1fr 1fr", gap: 10 }}>
                    <div className="fg" style={{ marginBottom: 0 }}>
                      <label className="fl">Position *</label>
                      <select
                        className="fc"
                        value={adminForm.position}
                        onChange={(e) =>
                          setAdminForm((f) => ({
                            ...f,
                            position: e.target.value,
                            programCode: e.target.value === "Dean" ? "" : f.programCode || "BSIT",
                          }))
                        }
                        required
                      >
                        <option value="Secretary">Secretary</option>
                        <option value="Program Head">Program Head</option>
                        <option value="Dean">Dean</option>
                      </select>
                    </div>
                    {adminForm.position !== "Dean" && (
                      <div className="fg" style={{ marginBottom: 0 }}>
                        <label className="fl">Program *</label>
                        <select
                          className="fc"
                          value={adminForm.programCode}
                          onChange={(e) => setAdminForm((f) => ({ ...f, programCode: e.target.value }))}
                          required
                        >
                          <option value="BSIT">IT (BSIT)</option>
                          <option value="BSCS">CS (BSCS)</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div className="fg" style={{ marginBottom: 0 }}>
                      <label className="fl">Username</label>
                      <input
                        className="fc"
                        placeholder="Auto-generated if blank"
                        value={adminForm.username}
                        onChange={(e) => setAdminForm((f) => ({ ...f, username: e.target.value }))}
                      />
                    </div>
                    <div className="fg" style={{ marginBottom: 0 }}>
                      <label className="fl">Initial Password *</label>
                      <input
                        className="fc"
                        type="text"
                        value={adminForm.password}
                        onChange={(e) => setAdminForm((f) => ({ ...f, password: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="fhint" style={{ marginTop: -2 }}>
                    Strong temporary password generated. Share securely with the administrator.
                  </div>
                </div>

                <div className="modal-f" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button type="button" className="btn btn-ghost" onClick={handleRequestCloseCreateAdmin}>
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

        {/* DISCARD CREATE ADMIN CONFIRM */}
        <ConfirmModal
          open={discardConfirm}
          title="Discard this form?"
          message="You have unsaved details in this form. Are you sure you want to discard them?"
          confirmLabel="Discard"
          danger={true}
          onConfirm={() => {
            setDiscardConfirm(false);
            setShowCreateAdmin(false);
          }}
          onClose={() => setDiscardConfirm(false)}
        />

        {/* EDIT ADMIN MODAL */}
        {editAdmin && (
          <div className="modal-bg">
            <div className="modal" style={{ maxWidth: 480 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Edit Admin Profile</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditAdmin(null)} aria-label="Close edit admin modal">×</button>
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
          <div className="modal-bg">
            <div className="modal modal-sm">
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Admin Credentials</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTempPwModal(null)} aria-label="Close credentials modal">×</button>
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

      </main>
    </div>
  );
}
