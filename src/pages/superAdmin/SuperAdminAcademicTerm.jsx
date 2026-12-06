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
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={ROUTES.SUPER_ADMIN.DASHBOARD}
          onBack={() => handleNav("dashboard")}
        />

        <div className="ph">
          <h1>Academic Year and Semester</h1>
          <p>
            Configure the institutional active school year and active semester. This locked term applies across Admin, Faculty, and Student portals.
          </p>
        </div>

        {msg && (
          <div className={`alert mb20 ${msg.type === "ok" ? "al-ok" : "al-err"}`}>
            <AppIcon name={msg.type === "ok" ? "checkCircle" : "alert"} size={16} /> {msg.text}
          </div>
        )}

        {/* Active Term Banner Card */}
        <div className="card mb20">
          <div className="card-h">
            <h3>Current Active Academic Term</h3>
            <span className="badge b-green">Locked System Default</span>
          </div>
          <div className="card-b">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div className="txs tm">Currently Active Across All Portals</div>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--p1, #1e3a8a)", marginTop: 4 }}>
                  SY {activeSY?.schoolYearName || "2026–2027"}, {activeSemester}
                </div>
              </div>
              <div className="txs tm">
                Total School Years Configured: <strong>{schoolYears.length}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="g2 mb20">
          {/* Set Active Term */}
          <div className="card">
            <div className="card-h">
              <h3>Set Active School Year &amp; Semester</h3>
            </div>
            <div className="card-b">
              <form onSubmit={handleApplyActiveTerm}>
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

                <button type="submit" className="btn btn-primary btn-sm">
                  <AppIcon name="checkCircle" size={15} /> Save Active Term
                </button>
              </form>
            </div>
          </div>

          {/* Create School Year */}
          <div className="card">
            <div className="card-h">
              <h3>Create New School Year</h3>
            </div>
            <div className="card-b">
              <form onSubmit={handleCreateSY}>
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

                <div className="fg" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    id="makeActiveNewSy"
                    type="checkbox"
                    checked={makeActiveNew}
                    onChange={(e) => setMakeActiveNew(e.target.checked)}
                  />
                  <label htmlFor="makeActiveNewSy" style={{ fontSize: "0.86rem", cursor: "pointer" }}>
                    Set as active school year immediately
                  </label>
                </div>

                <button type="submit" className="btn btn-primary btn-sm">
                  <AppIcon name="plus" size={15} /> Create School Year
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* All School Years Table */}
        <div className="card">
          <div className="card-h">
            <h3>Configured School Years ({schoolYears.length})</h3>
          </div>
          <div className="card-b" style={{ padding: 0 }}>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>School Year</th>
                    <th>Semester</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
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
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 8 }}>
                          {!sy.isActive && (
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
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
                              Set Active
                            </button>
                          )}
                          {!sy.isActive && schoolYears.length > 1 && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              style={{ color: "#dc2626" }}
                              onClick={() => setDeleteTarget(sy)}
                            >
                              <AppIcon name="trash" size={13} /> Delete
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
