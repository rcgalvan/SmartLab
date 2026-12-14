import { useState } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  createInstructorAccount,
  FACULTY_POSITIONS,
  getPrograms,
  flush,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import AccountsManagerTable from "../../components/common/AccountsManagerTable";
import ConfirmModal from "../../components/common/ConfirmModal";
import Spinner from "../../components/common/Spinner";
import { genTempPassword, genId, logAudit } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { getAdminProgramScope, matchesProgramScope } from "../../utils/programScope";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function AdminInstructors({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [msg, setMsg] = useState(null);
  const [activeTab, setActiveTab] = useState("accounts");

  // Faculty Directory (Selection Master) Modal States
  const [dirModal, setDirModal] = useState(null);
  const [dirForm, setDirForm] = useState({
    name: "",
    employmentType: "Full Time",
    department: "College of Information and Communications Technology (CICT)",
  });

  // Modal States
  const [showCreate, setShowCreate] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createForm, setCreateForm] = useState({
    firstName: "",
    lastName: "",
    middleName: "",
    employeeId: "",
    email: "",
    position: "Faculty",
    programCode: "BSIT",
    department: "College of Information and Communications Technology (CICT)",
    username: "",
    password: "",
  });

  const [tempPwModal, setTempPwModal] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [dirToggleTarget, setDirToggleTarget] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(null);

  const sidebarItems = sidebar || ADMIN_SIDEBAR_ITEMS;

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.ADMIN.DASHBOARD);
      else if (target === "instructors") router.navigate(ROUTES.ADMIN.INSTRUCTORS);
      else if (target === "subjects") router.navigate(ROUTES.ADMIN.SUBJECTS);
      else if (target === "students") router.navigate(ROUTES.ADMIN.STUDENTS);
      else if (target === "imports") router.navigate(ROUTES.ADMIN.IMPORTS);
      else if (target === "topics") router.navigate(ROUTES.ADMIN.TOPICS);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const programScope = getAdminProgramScope(user);
  const instructors = (DB.users || []).filter(
    (u) => u.role === "instructor" && matchesProgramScope(u, programScope)
  );
  const departments = [
    "College of Information and Communications Technology (CICT)",
    "College of Information and Computing Sciences (CICS)",
    "CICT & CICS",
  ];

  const matchesDeptFilter = (deptVal, filterVal) => {
    if (!filterVal) return true;
    const d = String(deptVal || "").toUpperCase();
    if (filterVal === "CICT & CICS") return d === "CICT & CICS";
    if (filterVal.includes("(CICT)")) return d.includes("CICT");
    if (filterVal.includes("(CICS)")) return d.includes("CICS");
    return d === filterVal.toUpperCase();
  };

  const filtered = instructors.filter((inst) => {
    if (!matchesDeptFilter(inst.department, filterDept)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (inst.name || "").toLowerCase().includes(q) ||
      (inst.fullName || "").toLowerCase().includes(q) ||
      (inst.email || "").toLowerCase().includes(q) ||
      (inst.employeeId || "").toLowerCase().includes(q) ||
      (inst.username || "").toLowerCase().includes(q)
    );
  });

  const directoryEntries = (DB.facultyDirectory || []).filter((entry) => {
    if (filterDept && entry.department && !matchesDeptFilter(entry.department, filterDept)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (entry.name || "").toLowerCase().includes(q) ||
      (entry.employmentType || "").toLowerCase().includes(q) ||
      (entry.department || "").toLowerCase().includes(q)
    );
  });

  const handleOpenAddDir = () => {
    setDirForm({
      name: "",
      employmentType: "Full Time",
      department: "College of Information and Communications Technology (CICT)",
    });
    setDirModal({ mode: "add" });
  };

  const handleOpenEditDir = (entry) => {
    setDirForm({
      name: entry.name || "",
      employmentType: entry.employmentType || "Full Time",
      department: entry.department || "College of Information and Communications Technology (CICT)",
    });
    setDirModal({ mode: "edit", entry });
  };

  const handleSaveDir = async (e) => {
    e.preventDefault();
    const cleanName = dirForm.name.trim();
    if (!cleanName) return;

    if (!DB.facultyDirectory) DB.facultyDirectory = [];
    const normalized = cleanName.toLowerCase();
    const duplicate = DB.facultyDirectory.find(
      (f) =>
        (f.name || "").trim().toLowerCase() === normalized &&
        (dirModal.mode === "add" || f.id !== dirModal.entry?.id)
    );
    if (duplicate) {
      setMsg({ type: "err", text: `Faculty entry "${cleanName}" already exists in the directory.` });
      return;
    }

    if (dirModal.mode === "add") {
      DB.facultyDirectory.push({
        id: `fac_${genId()}`,
        name: cleanName,
        employmentType: dirForm.employmentType,
        department: dirForm.department,
        status: "directory_only",
        createdAt: new Date().toISOString(),
      });
      logAudit(user?.name || "Admin", "Added Faculty Directory Entry", cleanName);
      setMsg({ type: "ok", text: `Added "${cleanName}" to Faculty Directory (no login account created).` });
    } else if (dirModal.entry) {
      dirModal.entry.name = cleanName;
      dirModal.entry.employmentType = dirForm.employmentType;
      dirModal.entry.department = dirForm.department;
      logAudit(user?.name || "Admin", "Updated Faculty Directory Entry", cleanName);
      setMsg({ type: "ok", text: `Updated "${cleanName}" in Faculty Directory.` });
    }

    await flush();
    setDirModal(null);
    forceUpdate((n) => n + 1);
  };

  const handleDeleteDir = async (entry) => {
    DB.facultyDirectory = (DB.facultyDirectory || []).filter((f) => f.id !== entry.id);
    logAudit(user?.name || "Admin", "Removed Faculty Directory Entry", entry.name);
    await flush();
    setMsg({ type: "ok", text: `Removed "${entry.name}" from Faculty Directory.` });
    forceUpdate((n) => n + 1);
  };

  const handleConfirmToggleDirStatus = async () => {
    if (!dirToggleTarget) return;
    const isCurrentlyActive = dirToggleTarget.isActive !== false && dirToggleTarget.accountStatus !== "inactive" && dirToggleTarget.status !== "inactive";
    const nextActive = !isCurrentlyActive;
    const targetEntry = (DB.facultyDirectory || []).find((f) => f.id === dirToggleTarget.id);
    if (targetEntry) {
      targetEntry.isActive = nextActive;
      targetEntry.accountStatus = nextActive ? "active" : "inactive";
      logAudit(
        user?.name || "Admin",
        `${nextActive ? "Activated" : "Deactivated"} Faculty Directory Entry`,
        targetEntry.name
      );
      await flush();
      setMsg({
        type: "ok",
        text: `${targetEntry.name} is now ${nextActive ? "Active" : "Inactive"}.`,
      });
    }
    setDirToggleTarget(null);
    forceUpdate((n) => n + 1);
  };

  const handleOpenCreate = () => {
    const pw = genTempPassword();
    setCreateForm({
      firstName: "",
      lastName: "",
      middleName: "",
      employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
      email: "",
      position: "Faculty",
      programCode: "BSIT",
      department: "College of Information and Communications Technology (CICT)",
      username: "",
      password: pw,
    });
    setShowCreate(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.firstName.trim() || !createForm.lastName.trim() || !createForm.email.trim()) {
      setMsg({ type: "err", text: "First name, Last name, and Email are required." });
      return;
    }
    if (createForm.position !== "Dean" && !createForm.programCode) {
      setMsg({ type: "err", text: `Program is required when position is ${createForm.position}.` });
      return;
    }

    setCreateLoading(true);
    try {
      const fullName = `${createForm.firstName.trim()} ${createForm.middleName ? createForm.middleName.trim() + " " : ""}${createForm.lastName.trim()}`.trim();
      const uname = createForm.username.trim() || createForm.email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");

      const res = await createInstructorAccount({
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        middleName: createForm.middleName.trim(),
        fullName,
        employeeId: createForm.employeeId.trim(),
        email: createForm.email.trim(),
        position: createForm.position,
        programCode: createForm.position === "Dean" ? "" : createForm.programCode,
        department: createForm.department,
        username: uname,
        password: createForm.password || genTempPassword(),
        createdBy: user.id || user.uid,
        createdByName: user.name || user.fullName,
      });

      if (res.error) {
        setMsg({ type: "err", text: res.error });
      } else {
        setShowCreate(false);
        setTempPwModal({
          name: fullName,
          email: createForm.email,
          username: uname,
          password: res.tempPassword,
          department: createForm.department,
        });
        setMsg({ type: "ok", text: `Successfully created faculty account for ${fullName}!` });
        forceUpdate((n) => n + 1);
      }
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to create faculty account." });
    } finally {
      setCreateLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusConfirm) return;
    const newActive = !statusConfirm.isActive;
    const newStatus = newActive ? "active" : "inactive";

    await updateUserStatus(statusConfirm.id || statusConfirm.uid, newStatus, newActive, user.name || "Admin");
    setStatusConfirm(null);
    setMsg({ type: "ok", text: `Instructor status updated to ${newStatus}.` });
    forceUpdate((n) => n + 1);
  };

  const handleResetPassword = async () => {
    if (!resetConfirm) return;
    const newTemp = genTempPassword();
    await resetUserPassword(resetConfirm.id || resetConfirm.uid, newTemp, user.name || "Admin");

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

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editUser) return;

    await updateUserProfile(
      editUser.id || editUser.uid,
      {
        name: editUser.name,
        fullName: editUser.name,
        employeeId: editUser.employeeId,
        department: editUser.department,
      },
      user.name || "Admin"
    );

    setEditUser(null);
    setMsg({ type: "ok", text: `Successfully updated profile for ${editUser.name}.` });
    forceUpdate((n) => n + 1);
  };

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="instructors" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                Faculty & Instructor Management <AppIcon name="instructors" size={24} style={{ color: "#2D5F9F" }} />
              </h1>
              <p>Create, manage, and assign instructors to academic departments across the institution.</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={handleOpenCreate}
              style={{ background: "#0066cc", borderColor: "#0066cc", borderRadius: 999, fontWeight: 700 }}
            >
              + Create Faculty Account
            </button>
          </div>
        </div>

        {msg && (
          <div className={"alert mb20 " + (msg.type === "ok" ? "al-ok" : "al-err")}>
            <AppIcon name={msg.type === "ok" ? "checkCircle" : "alert"} size={16} /> {msg.text}
          </div>
        )}

        {/* Tab Switcher */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "accounts" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setActiveTab("accounts")}
            >
              <AppIcon name="users" size={15} /> Active Faculty Accounts ({instructors.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "directory" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setActiveTab("directory")}
            >
              <AppIcon name="book" size={15} /> Faculty Directory ({(DB.facultyDirectory || []).length})
            </button>
          </div>
          {activeTab === "directory" && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenAddDir}>
              <AppIcon name="plus" size={15} /> Add Directory Entry
            </button>
          )}
        </div>

        {activeTab === "directory" ? (
          <>
            <div className="card mb20">
              <div className="card-b" style={{ padding: "14px 18px", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 8 }}>
                  <AppIcon name="search" size={16} style={{ color: "#64748b" }} />
                  <input
                    className="fc"
                    style={{ width: "100%", border: "none", outline: "none", background: "transparent", fontSize: ".92rem" }}
                    placeholder="Search faculty directory..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="card">
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Faculty Selection Directory ({directoryEntries.length})</h3>
              <span className="badge b-amber">Selection Master (No Login Credentials)</span>
            </div>
            <div className="card-b" style={{ padding: 0 }}>
              {directoryEntries.length === 0 ? (
                <div className="empty" style={{ padding: 36 }}>
                  <div className="ei"><AppIcon name="book" size={40} strokeWidth={1.6} /></div>
                  <h3>No Faculty Directory Entries Found</h3>
                  <p style={{ color: "#64748b" }}>Add faculty names here so they appear in subject assignment dropdowns without creating login accounts.</p>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Faculty Name</th>
                        <th>Employment Type</th>
                        <th>Department</th>
                        <th>Account Status</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {directoryEntries.map((entry) => {
                        const isDirActive =
                          entry.isActive !== false &&
                          entry.accountStatus !== "inactive" &&
                          entry.status !== "inactive";
                        return (
                          <tr key={entry.id}>
                            <td className="fw7">{entry.name}</td>
                            <td>
                              <span className={`badge ${entry.employmentType === "Full Time" ? "b-green" : "b-amber"}`}>
                                {entry.employmentType || "Full Time"}
                              </span>
                            </td>
                            <td>{entry.department || "Information Technology"}</td>
                            <td>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isDirActive}
                                onClick={() => setDirToggleTarget(entry)}
                                title="Toggle Active / Inactive status"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 8,
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  cursor: "pointer",
                                }}
                              >
                                <span
                                  style={{
                                    width: 38,
                                    height: 22,
                                    borderRadius: 999,
                                    background: isDirActive ? "#059669" : "#cbd5e1",
                                    position: "relative",
                                    transition: "background 0.2s ease",
                                    display: "inline-block",
                                    flexShrink: 0,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 16,
                                      height: 16,
                                      borderRadius: "50%",
                                      background: "#ffffff",
                                      position: "absolute",
                                      top: 3,
                                      left: isDirActive ? 19 : 3,
                                      transition: "left 0.2s ease",
                                      boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                                    }}
                                  />
                                </span>
                                <span
                                  style={{
                                    fontSize: "0.8rem",
                                    fontWeight: isDirActive ? 700 : 600,
                                    color: isDirActive ? "#059669" : "#64748b",
                                  }}
                                >
                                  {isDirActive ? "Active" : "Inactive"}
                                </span>
                              </button>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <div style={{ display: "inline-flex", gap: 6 }}>
                                <button className="btn btn-ghost btn-xs" onClick={() => handleOpenEditDir(entry)}>
                                  <AppIcon name="edit" size={13} /> Edit
                                </button>
                                <button className="btn btn-ghost btn-xs" style={{ color: "#dc2626" }} onClick={() => handleDeleteDir(entry)}>
                                  <AppIcon name="trash" size={13} /> Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
          </>
        ) : (
          <AccountsManagerTable
            title="Faculty & Instructor Accounts"
            breadcrumb="Admin / Faculty Management"
            users={instructors}
            actorName={user?.name || "Admin"}
            addLabel="+ Create Faculty Account"
            onAdd={handleOpenCreate}
            showProgramFilter={true}
            allowPositionProgramEdit={true}
            emptyMessage="No faculty accounts found."
            onUpdated={() => forceUpdate((n) => n + 1)}
          />
        )}

        {/* ADD / EDIT FACULTY DIRECTORY MODAL */}
        {dirModal && (
          <div className="modal-bg" onClick={() => setDirModal(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>
                  {dirModal.mode === "add" ? "Add Faculty Directory Entry" : "Edit Faculty Directory Entry"}
                </h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setDirModal(null)} aria-label="Close directory modal">×</button>
              </div>
              <form onSubmit={handleSaveDir}>
                <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="fg">
                    <label className="fl">Full Name *</label>
                    <input
                      className="fc"
                      placeholder="e.g. Engr. Juan Dela Cruz"
                      value={dirForm.name}
                      onChange={(e) => setDirForm((f) => ({ ...f, name: e.target.value }))}
                      required
                      autoFocus
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">Employment Type</label>
                    <select
                      className="fc"
                      value={dirForm.employmentType}
                      onChange={(e) => setDirForm((f) => ({ ...f, employmentType: e.target.value }))}
                    >
                      <option value="Full Time">Full Time</option>
                      <option value="Part Time">Part Time</option>
                    </select>
                  </div>
                  <div className="fg">
                    <label className="fl">Department</label>
                    <select
                      className="fc"
                      value={dirForm.department}
                      onChange={(e) => setDirForm((f) => ({ ...f, department: e.target.value }))}
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-f">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDirModal(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm">
                    {dirModal.mode === "add" ? "Add Entry" : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CREATE INSTRUCTOR MODAL */}
        {showCreate && (
          <div className="modal-bg" onClick={() => setShowCreate(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Create Faculty / Instructor Account</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)} aria-label="Close create faculty modal">×</button>
              </div>
              <form onSubmit={handleCreateSubmit}>
                <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="fg">
                      <label className="fl">First Name *</label>
                      <input
                        className="fc"
                        placeholder="e.g. Maria"
                        value={createForm.firstName}
                        onChange={(e) => setCreateForm((f) => ({ ...f, firstName: e.target.value }))}
                        required
                        autoFocus
                      />
                    </div>
                    <div className="fg">
                      <label className="fl">Last Name *</label>
                      <input
                        className="fc"
                        placeholder="e.g. Santos"
                        value={createForm.lastName}
                        onChange={(e) => setCreateForm((f) => ({ ...f, lastName: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="fg">
                      <label className="fl">Employee ID *</label>
                      <input
                        className="fc"
                        placeholder="e.g. EMP-2024-001"
                        value={createForm.employeeId}
                        onChange={(e) => setCreateForm((f) => ({ ...f, employeeId: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="fg">
                      <label className="fl">Username (Optional)</label>
                      <input
                        className="fc"
                        placeholder="e.g. msantos"
                        value={createForm.username}
                        onChange={(e) => setCreateForm((f) => ({ ...f, username: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="fg">
                    <label className="fl">Official Email Address *</label>
                    <input
                      className="fc"
                      type="email"
                      placeholder="instructor@wnu.sti.edu.ph"
                      value={createForm.email}
                      onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="g2">
                    <div className="fg">
                      <label className="fl">Middle Name / Initial</label>
                      <input
                        className="fc"
                        placeholder="e.g. D."
                        value={createForm.middleName}
                        onChange={(e) => setCreateForm((f) => ({ ...f, middleName: e.target.value }))}
                      />
                    </div>
                    <div className="fg">
                      <label className="fl">Position *</label>
                      <select
                        className="fc"
                        value={createForm.position}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            position: e.target.value,
                            programCode: e.target.value === "Dean" ? "" : f.programCode || "BSIT",
                          }))
                        }
                      >
                        {FACULTY_POSITIONS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {createForm.position !== "Dean" && (
                    <div className="fg">
                      <label className="fl">Program *</label>
                      <select
                        className="fc"
                        value={createForm.programCode}
                        onChange={(e) => setCreateForm((f) => ({ ...f, programCode: e.target.value }))}
                        required
                      >
                        <option value="">-- Select Program --</option>
                        {getPrograms().map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.code} — {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="fg">
                    <label className="fl">Department</label>
                    <select
                      className="fc"
                      value={createForm.department}
                      onChange={(e) => setCreateForm((f) => ({ ...f, department: e.target.value }))}
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fg">
                    <label className="fl">Temporary Password *</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        className="fc"
                        type="text"
                        style={{ flex: 1 }}
                        value={createForm.password}
                        onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => setCreateForm((f) => ({ ...f, password: genTempPassword() }))}
                      >
                        Regenerate
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => navigator.clipboard?.writeText(createForm.password)}
                      >
                        Copy
                      </button>
                    </div>
                    <div className="fhint">User must change this temporary password on first login.</div>
                  </div>
                </div>

                <div className="modal-f" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={createLoading}>
                    {createLoading ? (
                      <span className="fac gap8">
                        <Spinner size={16} /> Creating Account...
                      </span>
                    ) : (
                      "Create Faculty Account →"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* EDIT INSTRUCTOR MODAL */}
        {editUser && (
          <div className="modal-bg" onClick={() => setEditUser(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Edit Faculty Information</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditUser(null)} aria-label="Close edit faculty modal">×</button>
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="fg">
                    <label className="fl">Full Name</label>
                    <input
                      className="fc"
                      value={editUser.name || editUser.fullName}
                      onChange={(e) => setEditUser((u) => ({ ...u, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">Employee ID</label>
                    <input
                      className="fc"
                      value={editUser.employeeId || ""}
                      onChange={(e) => setEditUser((u) => ({ ...u, employeeId: e.target.value }))}
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">Department</label>
                    <select
                      className="fc"
                      value={editUser.department || ""}
                      onChange={(e) => setEditUser((u) => ({ ...u, department: e.target.value }))}
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-f" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEditUser(null)}>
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

        {/* TEMPORARY CREDENTIALS VIEW MODAL */}
        {tempPwModal && (
          <div className="modal-bg" onClick={() => setTempPwModal(null)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Faculty Credentials</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setTempPwModal(null)} aria-label="Close credentials modal">×</button>
              </div>
              <div className="modal-b">
                <div className="alert al-ok mb16">
                  {tempPwModal.isReset
                    ? `Password reset successful for ${tempPwModal.name}!`
                    : `Faculty account created for ${tempPwModal.name}!`}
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

        {/* CONFIRM DIRECTORY STATUS TOGGLE */}
        <ConfirmModal
          open={!!dirToggleTarget}
          onClose={() => setDirToggleTarget(null)}
          onConfirm={handleConfirmToggleDirStatus}
          title={
            dirToggleTarget &&
            dirToggleTarget.isActive !== false &&
            dirToggleTarget.accountStatus !== "inactive" &&
            dirToggleTarget.status !== "inactive"
              ? "Set Faculty Inactive"
              : "Activate Faculty"
          }
          message={`Are you sure you want to set ${dirToggleTarget?.name || "this faculty member"} as ${
            dirToggleTarget &&
            dirToggleTarget.isActive !== false &&
            dirToggleTarget.accountStatus !== "inactive" &&
            dirToggleTarget.status !== "inactive"
              ? "Inactive"
              : "Active"
          }?`}
          confirmLabel={
            dirToggleTarget &&
            dirToggleTarget.isActive !== false &&
            dirToggleTarget.accountStatus !== "inactive" &&
            dirToggleTarget.status !== "inactive"
              ? "Set Inactive"
              : "Activate"
          }
          danger={
            Boolean(
              dirToggleTarget &&
                dirToggleTarget.isActive !== false &&
                dirToggleTarget.accountStatus !== "inactive" &&
                dirToggleTarget.status !== "inactive"
            )
          }
        />

      </main>
    </div>
  );
}
