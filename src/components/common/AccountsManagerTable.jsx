import { useState, useMemo, useEffect } from "react";
import {
  Search,
  Eye,
  EyeOff,
  Plus,
  KeyRound,
  Archive,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RefreshCw,
  Settings,
} from "lucide-react";
import {
  updateUserStatus,
  updateUserProfile,
  resetUserPassword,
  archiveUserAccount,
  restoreUserAccount,
  FACULTY_POSITIONS,
  getPrograms,
  inferProgramCode,
} from "../../dataLayer";
import { genTempPassword, roleLabel, roleBadge } from "../../utils/constants";
import {
  formatLastFirstMiddle,
  parseNameParts,
  sortByLastName,
  maskEmailAddress,
} from "../../utils/nameFormat";
import ConfirmModal from "./ConfirmModal";

function getNormalizedStatus(u) {
  const s = String(u?.status || u?.accountStatus || "").toLowerCase();
  if (s === "archived") return "archived";
  if (s === "inactive" || s === "deactivated" || u?.isActive === false) return "inactive";
  return "active";
}

export default function AccountsManagerTable({
  title,
  breadcrumb = "Management",
  hideHeader = false,
  readOnlyAdminNames = false,
  users = [],
  actorName = "Admin",
  addLabel = "+ Add Account",
  onAdd = null,
  roleOptions = [],
  showProgramFilter = false,
  allowPositionProgramEdit = false,
  onUpdated = null,
  emptyMessage = "No accounts found matching your filters.",
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("DEFAULT"); // DEFAULT hides archived; ALL shows everything
  const [programFilter, setProgramFilter] = useState("ALL");
  const [showEmails, setShowEmails] = useState(false);

  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  // Confirm status toggle
  const [toggleTarget, setToggleTarget] = useState(null);
  // Confirm archive/restore
  const [archiveTarget, setArchiveTarget] = useState(null);

  // Manage Account Modal
  const [manageUser, setManageUser] = useState(null);
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    middleName: "",
    employeeId: "",
    studentId: "",
    section: "",
    position: "Faculty",
    programCode: "BSIT",
  });
  const [tempPwResult, setTempPwResult] = useState(null);

  useEffect(() => {
    const anyOpen = Boolean(manageUser || toggleTarget || archiveTarget);
    if (!anyOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [manageUser, toggleTarget, archiveTarget]);

  const programs = getPrograms();

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (users || []).filter((u) => {
      const st = getNormalizedStatus(u);
      if (statusFilter === "DEFAULT" && st === "archived") return false;
      if (statusFilter === "active" && st !== "active") return false;
      if (statusFilter === "inactive" && st !== "inactive") return false;
      if (statusFilter === "archived" && st !== "archived") return false;

      if (roleFilter !== "ALL") {
        const r = String(u.role || "").toLowerCase();
        if (r !== roleFilter) return false;
      }

      if (showProgramFilter && programFilter !== "ALL") {
        const pos = String(u.position || "").toLowerCase();
        if (pos === "dean") {
          // Dean spans all programs
        } else {
          const p = inferProgramCode(u);
          if (p !== programFilter) return false;
        }
      }

      if (q) {
        const formatted = formatLastFirstMiddle(u).toLowerCase();
        const hit =
          formatted.includes(q) ||
          (u.name || "").toLowerCase().includes(q) ||
          (u.fullName || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q) ||
          (u.employeeId || "").toLowerCase().includes(q) ||
          (u.studentId || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    return sortByLastName(list);
  }, [users, search, roleFilter, statusFilter, programFilter, showProgramFilter]);

  const openManage = (u) => {
    setMsg(null);
    setTempPwResult(null);
    setManageUser(u);
    const parts = parseNameParts(u);
    const r = String(u?.role || "").toLowerCase();
    const defaultPos = r === "admin" ? u.position || "Secretary" : u.position || "Faculty";
    setEditForm({
      firstName: parts.firstName || "",
      lastName: parts.lastName || "",
      middleName: parts.middleName || "",
      employeeId: u.employeeId || "",
      studentId: u.studentId || "",
      section: u.section || "",
      position: defaultPos,
      programCode: defaultPos === "Dean" ? "" : u.programCode || inferProgramCode(u) || "BSIT",
    });
  };

  const handleConfirmToggleStatus = async () => {
    if (!toggleTarget) return;
    setBusy(true);
    setMsg(null);
    try {
      const currentSt = getNormalizedStatus(toggleTarget);
      const nextActive = currentSt !== "active";
      const nextStatus = nextActive ? "active" : "inactive";
      const res = await updateUserStatus(toggleTarget.id || toggleTarget.uid, nextStatus, nextActive, actorName);
      if (res?.error) {
        setMsg({ type: "err", text: res.error });
      } else {
        setMsg({
          type: "ok",
          text: `${formatLastFirstMiddle(toggleTarget)} is now ${nextActive ? "Active" : "Inactive"}.`,
        });
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to update account status." });
    } finally {
      setBusy(false);
      setToggleTarget(null);
    }
  };

  const handleConfirmArchiveOrRestore = async () => {
    if (!archiveTarget) return;
    setBusy(true);
    setMsg(null);
    try {
      const isArchived = getNormalizedStatus(archiveTarget) === "archived";
      const res = isArchived
        ? await restoreUserAccount(archiveTarget.id || archiveTarget.uid, actorName)
        : await archiveUserAccount(archiveTarget.id || archiveTarget.uid, actorName);

      if (res?.error) {
        setMsg({ type: "err", text: res.error });
      } else {
        setMsg({
          type: "ok",
          text: isArchived
            ? `Restored ${formatLastFirstMiddle(archiveTarget)} to Active.`
            : `Archived ${formatLastFirstMiddle(archiveTarget)}. They can no longer log in.`,
        });
        if (manageUser && (manageUser.id === archiveTarget.id || manageUser.uid === archiveTarget.uid)) {
          setManageUser(null);
        }
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to update archive status." });
    } finally {
      setBusy(false);
      setArchiveTarget(null);
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!manageUser) return;
    setMsg(null);

    const fn = editForm.firstName.trim();
    const ln = editForm.lastName.trim();
    if (!fn && !ln) {
      setMsg({ type: "err", text: "First name or Last name is required." });
      return;
    }

    const isFaculty = manageUser.role === "instructor" && allowPositionProgramEdit;
    const isAdminAccount = manageUser.role === "admin" && allowPositionProgramEdit;
    if ((isFaculty || isAdminAccount) && editForm.position !== "Dean" && !editForm.programCode) {
      setMsg({ type: "err", text: `Program is required when position is ${editForm.position}.` });
      return;
    }

    setBusy(true);
    try {
      const fullName = `${fn} ${editForm.middleName ? editForm.middleName.trim() + " " : ""}${ln}`.trim();
      const isNameLocked =
        readOnlyAdminNames && (manageUser.role === "admin" || manageUser.role === "super_admin");
      const updates = {
        ...(!isNameLocked
          ? {
              firstName: fn,
              lastName: ln,
              middleName: editForm.middleName.trim(),
              name: fullName,
              fullName: fullName,
            }
          : {}),
        ...(manageUser.role === "instructor" ? { employeeId: editForm.employeeId.trim() } : {}),
        ...(manageUser.role === "student"
          ? { studentId: editForm.studentId.trim(), section: editForm.section.trim() }
          : {}),
        ...(isFaculty || isAdminAccount
          ? {
              position: editForm.position,
              programCode: editForm.position === "Dean" ? "" : editForm.programCode,
              ...(isAdminAccount
                ? {
                    department:
                      editForm.position === "Dean" ? "All Programs" : editForm.programCode,
                  }
                : {}),
            }
          : {}),
      };

      const res = await updateUserProfile(manageUser.id || manageUser.uid, updates, actorName);
      if (res?.error) {
        setMsg({ type: "err", text: res.error });
      } else {
        setMsg({ type: "ok", text: `Updated details for ${formatLastFirstMiddle({ ...manageUser, ...updates })}.` });
        setManageUser(null);
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to save changes." });
    } finally {
      setBusy(false);
    }
  };

  const handleResetTempPassword = async () => {
    if (!manageUser) return;
    setBusy(true);
    setMsg(null);
    try {
      const newPw = genTempPassword();
      const res = await resetUserPassword(manageUser.id || manageUser.uid, newPw, actorName);
      if (res?.error) {
        setMsg({ type: "err", text: res.error });
      } else {
        setTempPwResult(newPw);
        setMsg({ type: "ok", text: `Generated new temporary password for ${formatLastFirstMiddle(manageUser)}.` });
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to reset password." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {/* Page Title & Breadcrumb */}
      {!hideHeader && (
        <div className="fac jb mb20" style={{ flexWrap: "wrap", gap: 12 }}>
          <div className="ph" style={{ margin: 0 }}>
            <div className="txs tm" style={{ marginBottom: 4 }}>{breadcrumb}</div>
            <h1>{title}</h1>
          </div>
          {onAdd && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
              <Plus size={15} /> {addLabel.replace(/^\+\s*/, "")}
            </button>
          )}
        </div>
      )}

      {msg && (
        <div className={`alert mb20 ${msg.type === "ok" ? "al-ok" : "al-err"}`}>
          {msg.type === "ok" ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />} {msg.text}
        </div>
      )}

      {/* Toolbar */}
      <div className="card mb20">
        <div className="card-b" style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <div style={{ flex: 1, minWidth: 220, display: "flex", alignItems: "center", gap: 8, border: "1px solid #cbd5e1", borderRadius: 8, padding: "6px 10px", background: "#fff" }}>
            <Search size={15} style={{ color: "#64748b" }} />
            <input
              style={{ border: "none", outline: "none", width: "100%", fontSize: "0.88rem", background: "transparent" }}
              placeholder="Search name, email, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {roleOptions.length > 0 && (
            <select className="fc" style={{ width: 150 }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="ALL">All Roles</option>
              {roleOptions.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          )}

          {showProgramFilter && programFilter !== "ALL" && null}

          <select className="fc" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="DEFAULT">Active &amp; Inactive</option>
            <option value="ALL">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setShowEmails((v) => !v)}
            title="Toggle masked email visibility"
          >
            {showEmails ? <EyeOff size={15} /> : <Eye size={15} />}
            {showEmails ? "Hide emails" : "Show emails"}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-h">
          <h3>Accounts ({filteredUsers.length})</h3>
        </div>
        <div className="card-b" style={{ padding: 0 }}>
          {filteredUsers.length === 0 ? (
            <div className="empty">
              <h3>No Accounts Found</h3>
              <p>{emptyMessage}</p>
            </div>
          ) : (
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Created</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const st = getNormalizedStatus(u);
                    const isActive = st === "active";
                    const isArchived = st === "archived";
                    const createdStr = u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                      : "—";
                    const rKey = String(u.role || "student").toLowerCase();
                    const prog = u.position === "Dean" ? "All Programs" : u.programCode || inferProgramCode(u);

                    return (
                      <tr key={u.id || u.uid}>
                        <td>
                          <div className="fw7">{formatLastFirstMiddle(u)}</div>
                          {(u.employeeId || u.studentId) && (
                            <div className="txs tm">{u.employeeId || u.studentId}</div>
                          )}
                        </td>
                        <td className="ts">
                          {showEmails ? u.email || "—" : maskEmailAddress(u.email)}
                        </td>
                        <td>
                          <span className={`badge ${roleBadge[rKey] || "b-blue"}`}>
                            {(rKey === "instructor" || rKey === "admin") && u.position
                              ? u.position
                              : roleLabel[rKey] || u.role}
                          </span>
                          {(rKey === "instructor" || rKey === "admin") && (
                            <div className="txs tm" style={{ marginTop: 2 }}>
                              {u.position === "Dean" ? "All Programs" : u.programCode || (rKey === "instructor" ? inferProgramCode(u) : "")}
                            </div>
                          )}
                        </td>
                        <td className="txs tm">{createdStr}</td>
                        <td>
                          {isArchived ? (
                            <span className="badge b-red">Archived</span>
                          ) : (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              disabled={busy}
                              onClick={() => setToggleTarget(u)}
                              title="Toggle Active / Inactive status"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 8,
                                background: "none",
                                border: "none",
                                padding: 0,
                                cursor: busy ? "not-allowed" : "pointer",
                              }}
                            >
                              <span
                                style={{
                                  width: 38,
                                  height: 22,
                                  borderRadius: 999,
                                  background: isActive ? "#059669" : "#cbd5e1",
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
                                    left: isActive ? 19 : 3,
                                    transition: "left 0.2s ease",
                                    boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                                  }}
                                />
                              </span>
                              <span
                                style={{
                                  fontSize: "0.8rem",
                                  fontWeight: isActive ? 700 : 600,
                                  color: isActive ? "#059669" : "#64748b",
                                }}
                              >
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            </button>
                          )}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              onClick={() => openManage(u)}
                            >
                              <Settings size={13} /> Manage
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled={busy}
                              onClick={() => setArchiveTarget(u)}
                              style={{
                                borderColor: isArchived ? "#0284c7" : "#ef4444",
                                color: isArchived ? "#0284c7" : "#dc2626",
                              }}
                            >
                              {isArchived ? (
                                <>
                                  <RotateCcw size={13} /> Restore
                                </>
                              ) : (
                                <>
                                  <Archive size={13} /> Archive
                                </>
                              )}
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

      {/* Confirm Status Toggle */}
      <ConfirmModal
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggleStatus}
        title={getNormalizedStatus(toggleTarget) === "active" ? "Set Account Inactive" : "Activate Account"}
        message={`Are you sure you want to set ${formatLastFirstMiddle(toggleTarget)} as ${
          getNormalizedStatus(toggleTarget) === "active" ? "Inactive" : "Active"
        }?`}
        confirmLabel={getNormalizedStatus(toggleTarget) === "active" ? "Set Inactive" : "Activate"}
        danger={getNormalizedStatus(toggleTarget) === "active"}
      />

      {/* Confirm Archive / Restore */}
      <ConfirmModal
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchiveOrRestore}
        title={getNormalizedStatus(archiveTarget) === "archived" ? "Restore Account" : "Archive Account"}
        message={
          getNormalizedStatus(archiveTarget) === "archived"
            ? `Restore ${formatLastFirstMiddle(archiveTarget)} to Active status?`
            : `Archive ${formatLastFirstMiddle(archiveTarget)}? Archived accounts are hidden from the default list and cannot log in.`
        }
        confirmLabel={getNormalizedStatus(archiveTarget) === "archived" ? "Restore Account" : "Archive Account"}
        danger={getNormalizedStatus(archiveTarget) !== "archived"}
      />

      {/* Manage Account Modal */}
      {manageUser && (
        <div className="modal-bg">
          <div className="modal" style={{ maxWidth: 540 }}>
            <div className="modal-h">
              <h3 style={{ margin: 0 }}>Manage Account — {formatLastFirstMiddle(manageUser)}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setManageUser(null)}>×</button>
            </div>
            <form onSubmit={handleSaveDetails}>
              <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="g2">
                  <div className="fg">
                    <label className="fl">Last Name *</label>
                    <input
                      className="fc"
                      value={editForm.lastName}
                      disabled={readOnlyAdminNames && (manageUser.role === "admin" || manageUser.role === "super_admin")}
                      onChange={(e) => setEditForm((f) => ({ ...f, lastName: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">First Name *</label>
                    <input
                      className="fc"
                      value={editForm.firstName}
                      disabled={readOnlyAdminNames && (manageUser.role === "admin" || manageUser.role === "super_admin")}
                      onChange={(e) => setEditForm((f) => ({ ...f, firstName: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="g2">
                  <div className="fg">
                    <label className="fl">Middle Name / Initial</label>
                    <input
                      className="fc"
                      value={editForm.middleName}
                      disabled={readOnlyAdminNames && (manageUser.role === "admin" || manageUser.role === "super_admin")}
                      onChange={(e) => setEditForm((f) => ({ ...f, middleName: e.target.value }))}
                    />
                  </div>
                  {manageUser.role === "instructor" && (
                    <div className="fg">
                      <label className="fl">Employee ID</label>
                      <input
                        className="fc"
                        value={editForm.employeeId}
                        onChange={(e) => setEditForm((f) => ({ ...f, employeeId: e.target.value }))}
                      />
                    </div>
                  )}
                  {manageUser.role === "student" && (
                    <div className="fg">
                      <label className="fl">Student ID</label>
                      <input
                        className="fc"
                        value={editForm.studentId}
                        onChange={(e) => setEditForm((f) => ({ ...f, studentId: e.target.value }))}
                      />
                    </div>
                  )}
                </div>

                {(manageUser.role === "instructor" || manageUser.role === "admin") && allowPositionProgramEdit && (
                  <div className="g2">
                    <div className="fg">
                      <label className="fl">Position *</label>
                      <select
                        className="fc"
                        value={editForm.position}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            position: e.target.value,
                            programCode: e.target.value === "Dean" ? "" : f.programCode || "BSIT",
                          }))
                        }
                      >
                        {(manageUser.role === "admin"
                          ? ["Secretary", "Program Head", "Dean"]
                          : FACULTY_POSITIONS
                        ).map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    {editForm.position !== "Dean" && (
                      <div className="fg">
                        <label className="fl">Program *</label>
                        <select
                          className="fc"
                          value={editForm.programCode}
                          onChange={(e) => setEditForm((f) => ({ ...f, programCode: e.target.value }))}
                          required
                        >
                          <option value="">Select Program...</option>
                          {manageUser.role === "admin" ? (
                            <>
                              <option value="BSIT">IT (BSIT)</option>
                              <option value="BSCS">CS (BSCS)</option>
                            </>
                          ) : (
                            programs.map((p) => (
                              <option key={p.code} value={p.code}>{p.code} — {p.name}</option>
                            ))
                          )}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Temporary Password Reset */}
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                  <div className="fac jb" style={{ gap: 8 }}>
                    <div>
                      <div className="fw7 ts">Temporary Password Reset</div>
                      <div className="txs tm">User will be required to change password on next login.</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      disabled={busy}
                      onClick={handleResetTempPassword}
                    >
                      <KeyRound size={13} /> Reset Password
                    </button>
                  </div>
                  {tempPwResult && (
                    <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                      <code style={{ padding: "4px 8px", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 6, fontWeight: 700 }}>
                        {tempPwResult}
                      </code>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => navigator.clipboard?.writeText(tempPwResult)}
                      >
                        <Copy size={13} /> Copy
                      </button>
                    </div>
                  )}
                </div>

              </div>

              <div className="modal-f">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setManageUser(null)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  {busy ? "Saving..." : "Save Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
