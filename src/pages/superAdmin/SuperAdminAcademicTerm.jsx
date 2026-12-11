import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import ConfirmModal from "../../components/common/ConfirmModal";
import {
  DB,
  subscribeDB,
  getSchoolYears,
  getActiveSchoolYear,
  getActiveSemester,
  ACADEMIC_SEMESTERS,
  createSchoolYear,
  setActiveAcademicTerm,
  deleteSchoolYear,
} from "../../dataLayer";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { getSuperAdminSidebarItems } from "../../constants/sidebarConfig";

export default function SuperAdminAcademicTerm({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const unsub = subscribeDB(() => forceUpdate((n) => n + 1));
    return unsub;
  }, []);

  const schoolYears = getSchoolYears();
  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();

  const [selectedSyId, setSelectedSyId] = useState(() => activeSY?.id || "");
  const [selectedSemester, setSelectedSemester] = useState(() => activeSemester || "1st Semester");
  const [newSyName, setNewSyName] = useState("");
  const [newSySemester, setNewSySemester] = useState("1st Semester");
  const [makeActiveNew, setMakeActiveNew] = useState(true);
  const [msg, setMsg] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (activeSY?.id) setSelectedSyId(activeSY.id);
    if (activeSemester) setSelectedSemester(activeSemester);
  }, [activeSY?.id, activeSemester]);

  const sidebarItems = sidebar || getSuperAdminSidebarItems();

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
      return;
    }
    if (!router?.navigate) return;
    if (target === "dashboard") router.navigate(ROUTES.SUPER_ADMIN.DASHBOARD);
    else if (target === "accounts") router.navigate(ROUTES.SUPER_ADMIN.ACCOUNTS);
    else if (target === "academic-term") router.navigate(ROUTES.SUPER_ADMIN.ACADEMIC_TERM);
    else if (target === "reports") router.navigate(ROUTES.SUPER_ADMIN.REPORTS);
    else if (target === "history") router.navigate(ROUTES.SUPER_ADMIN.AUDIT);
    else if (target === "logout") router.navigate(ROUTES.LOGIN);
  };

  const handleApplyActiveTerm = (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const updated = setActiveAcademicTerm(
        selectedSyId || activeSY.id,
        selectedSemester,
        user?.name || user?.id || "Super Admin"
      );
      setMsg({
        type: "ok",
        text: `Active Academic Term updated to SY ${updated?.schoolYearName}, ${updated?.activeSemester}.`,
      });
      forceUpdate((n) => n + 1);
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to update active academic term." });
    }
  };

  const handleCreateSY = (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const created = createSchoolYear(
        newSyName,
        makeActiveNew,
        user?.name || user?.id || "Super Admin",
        newSySemester
      );
      setNewSyName("");
      setMsg({
        type: "ok",
        text: `Created School Year "${created.schoolYearName}" (${created.activeSemester}).`,
      });
      forceUpdate((n) => n + 1);
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to create school year." });
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setMsg(null);
    try {
      deleteSchoolYear(deleteTarget.id);
      setMsg({ type: "ok", text: `Removed School Year "${deleteTarget.schoolYearName}".` });
      setDeleteTarget(null);
      forceUpdate((n) => n + 1);
    } catch (err) {
      setMsg({ type: "err", text: err.message || "Failed to delete school year." });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="academic-term" onNav={handleNav} />
      <main className="main fade-in sa-term-page">
        <div style={{ marginBottom: 6 }}>
          <BackButton
            label="Back to Dashboard"
            fallback={ROUTES.SUPER_ADMIN.DASHBOARD}
            onBack={() => handleNav("dashboard")}
          />
        </div>

        <div className="ph">
          <h1>Academic Year and Semester</h1>
          <p style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            Configure the institutional active school year and active semester across Admin, Faculty, and Student portals.
          </p>
        </div>

        {msg && (
          <div className={`alert mb12 ${msg.type === "ok" ? "al-ok" : "al-err"}`} style={{ marginBottom: 12 }}>
            <AppIcon name={msg.type === "ok" ? "checkCircle" : "alert"} size={16} /> {msg.text}
          </div>
        )}

        {/* Slim Active Term Banner */}
        <div className="sa-term-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: "0.94rem" }}>
            <span className="tm">Currently Active Across All Portals:</span>
            <strong style={{ color: "var(--p1, #1e3a8a)", fontWeight: 800 }}>
              SY {activeSY?.schoolYearName || "2026–2027"}, {activeSemester}
            </strong>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span className="badge b-green">Locked System Default</span>
            <span className="txs tm">
              Total School Years Configured: <strong>{schoolYears.length}</strong>
            </span>
          </div>
        </div>

        {/* Two-Column Compact Grid */}
        <div className="sa-term-grid">
          {/* Left Column: Set Active Term + Configured School Years */}
          <div className="card sa-term-card">
            <div className="card-h">
              <h3>Set Active School Year &amp; Semester</h3>
            </div>
            <div className="card-b">
              <form onSubmit={handleApplyActiveTerm} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="sa-term-form-row">
                  <div className="fg">
                    <label className="fl">Active School Year</label>
                    <select
                      className="fc"
                      value={selectedSyId}
                      onChange={(e) => setSelectedSyId(e.target.value)}
                    >
                      {schoolYears.map((sy) => (
                        <option key={sy.id} value={sy.id}>
                          {sy.schoolYearName} {sy.isActive ? "(Current Active)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fg">
                    <label className="fl">Active Semester</label>
                    <select
                      className="fc"
                      value={selectedSemester}
                      onChange={(e) => setSelectedSemester(e.target.value)}
                    >
                      {ACADEMIC_SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <AppIcon name="checkCircle" size={15} /> Save Active Term
                  </button>
                </div>
              </form>

              <div style={{ borderTop: "1px solid var(--b0)", paddingTop: 10 }}>
                <div className="txs fw7 tm" style={{ marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Configured School Years ({schoolYears.length})
                </div>
                <div className="sa-term-table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: "26%" }}>School Year</th>
                        <th style={{ width: "24%" }}>Semester</th>
                        <th style={{ width: "16%" }}>Status</th>
                        <th style={{ width: "34%", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schoolYears.map((sy) => (
                        <tr key={sy.id}>
                          <td className="fw7">{sy.schoolYearName}</td>
                          <td>{sy.activeSemester || sy.semester || "1st Semester"}</td>
                          <td>
                            <span className={`badge ${sy.isActive ? "b-green" : "b-amber"}`}>
                              {sy.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 6, alignItems: "center", justifyContent: "flex-end" }}>
                              {!sy.isActive && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-xs"
                                  style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                                  onClick={() => {
                                    setActiveAcademicTerm(
                                      sy.id,
                                      sy.activeSemester || "1st Semester",
                                      user?.name || "Super Admin"
                                    );
                                    setMsg({
                                      type: "ok",
                                      text: `Activated SY ${sy.schoolYearName}.`,
                                    });
                                    forceUpdate((n) => n + 1);
                                  }}
                                >
                                  Activate
                                </button>
                              )}
                              {!sy.isActive && schoolYears.length > 1 && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-xs"
                                  style={{
                                    color: "#dc2626",
                                    borderColor: "#fca5a5",
                                    padding: "4px 7px",
                                    fontSize: "0.75rem",
                                  }}
                                  onClick={() => setDeleteTarget(sy)}
                                  title="Delete School Year"
                                  aria-label="Delete School Year"
                                >
                                  <AppIcon name="trash" size={13} />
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
          </div>

          {/* Right Column: Create New School Year */}
          <div className="card sa-term-card">
            <div className="card-h">
              <h3>Create New School Year</h3>
            </div>
            <div className="card-b">
              <form onSubmit={handleCreateSY} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="sa-term-form-row">
                  <div className="fg">
                    <label className="fl">School Year (e.g. 2027-2028)</label>
                    <input
                      className="fc"
                      placeholder="e.g. 2027-2028"
                      value={newSyName}
                      onChange={(e) => setNewSyName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="fg">
                    <label className="fl">Initial Semester</label>
                    <select
                      className="fc"
                      value={newSySemester}
                      onChange={(e) => setNewSySemester(e.target.value)}
                    >
                      {ACADEMIC_SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <label htmlFor="makeActiveNewSy" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.85rem", cursor: "pointer" }}>
                    <input
                      id="makeActiveNewSy"
                      type="checkbox"
                      checked={makeActiveNew}
                      onChange={(e) => setMakeActiveNew(e.target.checked)}
                    />
                    Set as active school year immediately
                  </label>

                  <button type="submit" className="btn btn-primary btn-sm">
                    <AppIcon name="plus" size={15} /> Create School Year
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <ConfirmModal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
          title="Delete School Year"
          message={`Delete School Year "${deleteTarget?.schoolYearName}"? Associated subject assignments for this year will also be removed.`}
          confirmLabel="Delete School Year"
          danger
        />
      </main>
    </div>
  );
}
