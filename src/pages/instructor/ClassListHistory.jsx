import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  getSchoolYears,
  getSelectedSchoolYear,
  setSelectedSchoolYear,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS, INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function ClassListHistory({ user, setPage, sidebar, selectedSchoolYear, onSchoolYearChange }) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const schoolYears = getSchoolYears();
  const [selectedSyId, setSelectedSyId] = useState(
    () => selectedSchoolYear?.id || getSelectedSchoolYear().id
  );
  const currentSY =
    schoolYears.find((sy) => String(sy.id) === String(selectedSyId)) ||
    selectedSchoolYear ||
    getSelectedSchoolYear();

  useEffect(() => {
    if (selectedSchoolYear?.id && String(selectedSchoolYear.id) !== String(selectedSyId)) {
      setSelectedSyId(selectedSchoolYear.id);
    }
  }, [selectedSchoolYear?.id]);

  const handleSchoolYearChange = (newSY) => {
    setSelectedSyId(newSY.id);
    setSelectedSchoolYear(newSY.id);
    if (onSchoolYearChange) onSchoolYearChange(newSY);
  };

  const isStaffAdmin = user?.role === "admin" || user?.role === "super_admin";
  const defaultSidebar = isStaffAdmin ? ADMIN_SIDEBAR_ITEMS : INSTRUCTOR_SIDEBAR_ITEMS;
  const sidebarItems = sidebar || defaultSidebar;
  const activeSidebarKey = isStaffAdmin ? "imports" : "import-history";

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (isStaffAdmin) {
        if (target === "dashboard") router.navigate(ROUTES.ADMIN.DASHBOARD);
        else if (target === "instructors") router.navigate(ROUTES.ADMIN.INSTRUCTORS);
        else if (target === "subjects") router.navigate(ROUTES.ADMIN.SUBJECTS);
        else if (target === "students") router.navigate(ROUTES.ADMIN.STUDENTS);
        else if (target === "imports") router.navigate(ROUTES.ADMIN.IMPORTS);
        else if (target === "topics") router.navigate(ROUTES.ADMIN.TOPICS);
        else if (target === "logout") router.navigate(ROUTES.LOGIN);
      } else {
        if (target === "dashboard") router.navigate(ROUTES.INSTRUCTOR.DASHBOARD);
        else if (target === "subjects") router.navigate(ROUTES.INSTRUCTOR.SUBJECTS);
        else if (target === "topics") router.navigate(ROUTES.INSTRUCTOR.TOPICS);
        else if (target === "manuals" || (target && target.startsWith("manual:"))) router.navigate(ROUTES.INSTRUCTOR.MANUALS);
        else if (target === "import-classlist") router.navigate(ROUTES.INSTRUCTOR.IMPORT_CLASS_LIST);
        else if (target === "import-history") router.navigate(ROUTES.INSTRUCTOR.IMPORT_HISTORY);
        else if (target === "students") router.navigate(ROUTES.INSTRUCTOR.STUDENTS);
        else if (target === "submissions") router.navigate(ROUTES.INSTRUCTOR.SUBMISSIONS);
        else if (target === "logout") router.navigate(ROUTES.LOGIN);
      }
    }
  };
  const allImports = (DB.classListImports || []).filter((imp) => {
    if (!isStaffAdmin && String(imp.instructorId) !== String(user?.id || user?.uid)) {
      return false;
    }
    // Filter by academic year
    if (imp.academicYear && currentSY?.schoolYearName) {
      return imp.academicYear === currentSY.schoolYearName || String(imp.schoolYearId) === String(currentSY.id);
    }
    return true;
  });

  const filtered = allImports.filter((imp) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (imp.subjectCode || "").toLowerCase().includes(q) ||
      (imp.subjectName || "").toLowerCase().includes(q) ||
      (imp.section || "").toLowerCase().includes(q) ||
      (imp.instructorName || "").toLowerCase().includes(q) ||
      (imp.fileName || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active={activeSidebarKey} onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={isStaffAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.INSTRUCTOR.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>Class List Import History <AppIcon name="history" size={24} style={{ color: "#2D5F9F" }} /></h1>
              <p>Audit trail of all student roster imports, account generation batches, and subject enrollments for <strong>{currentSY.schoolYearName}</strong>.</p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <SchoolYearFilter
                selectedYearId={selectedSyId}
                onChange={handleSchoolYearChange}
                showManageButton={false}
              />
              <button
                className="btn btn-primary"
                onClick={() => handleNav("import-classlist")}
                style={{ background: "#0066cc", borderColor: "#0066cc", borderRadius: 999 }}
              >
                + Import New Class List
              </button>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "14px 18px", display: "flex", gap: 12, alignItems: "center" }}>
            <AppIcon name="search" size={16} style={{ color: "#64748b" }} />
            <input
              className="fc"
              style={{ width: "100%", border: "none", outline: "none", background: "transparent", fontSize: ".92rem" }}
              placeholder="Search by subject code, section, file name, or term..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="btn btn-ghost btn-xs" onClick={() => setSearch("")}>
                <AppIcon name="close" size={13} /> Clear
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty" style={{ padding: "48px 20px" }}>
            <div className="ei"><AppIcon name="spreadsheet" size={40} strokeWidth={1.6} /></div>
            <h3>No Import Records Found</h3>
            <p style={{ color: "#64748b", maxWidth: 420, margin: "6px auto 16px" }}>
              {search
                ? "No import batches matched your search query."
                : "You have not imported any student class lists yet. Import a class list to automatically create student accounts."}
            </p>
            <button className="btn btn-primary" onClick={() => handleNav("import-classlist")}>
              Import Class List Now →
            </button>
          </div>
        ) : (
          <div className="card">
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Import Records ({filtered.length})</h3>
            </div>
            <div className="card-b" style={{ padding: 0 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date & Time</th>
                      <th>Subject</th>
                      <th>Section</th>
                      <th>Term</th>
                      {isStaffAdmin && <th>Instructor</th>}
                      <th>File Name</th>
                      <th>Total Records</th>
                      <th>New Accounts</th>
                      <th>Existing Enrolled</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((imp) => {
                      const dt = new Date(imp.importedAt || Date.now());
                      const dateStr = dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                      const timeStr = dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

                      return (
                        <tr key={imp.id || imp.importId}>
                          <td>
                            <div style={{ fontWeight: 600, color: "#1e293b" }}>{dateStr}</div>
                            <div style={{ fontSize: "0.74rem", color: "#64748b" }}>{timeStr}</div>
                          </td>
                          <td>
                            <span className="badge b-blue" style={{ marginRight: 6 }}>
                              {imp.subjectCode}
                            </span>
                            <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{imp.subjectName}</span>
                          </td>
                          <td>
                            <span className="badge b-purple">{imp.section || "A"}</span>
                          </td>
                          <td>
                            <div style={{ fontSize: "0.82rem", color: "#334155" }}>{imp.semester}</div>
                            <div style={{ fontSize: "0.74rem", color: "#64748b" }}>AY {imp.schoolYearId}</div>
                          </td>
                          {isStaffAdmin && (
                            <td className="fw7"><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><AppIcon name="instructors" size={14} style={{ color: "#2D5F9F" }} /> {imp.instructorName || "Faculty"}</span></td>
                          )}
                          <td style={{ fontSize: "0.82rem", color: "#475569" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><AppIcon name="manuals" size={14} style={{ color: "#2D5F9F" }} /> {imp.fileName || "class_list.xlsx"}</span>
                          </td>
                          <td>
                            <strong>{imp.totalRecords || 0}</strong>
                          </td>
                          <td>
                            <span className="badge b-green" style={{ fontSize: "0.75rem" }}>
                              +{imp.createdCount || 0}
                            </span>
                          </td>
                          <td>
                            <span className="badge b-blue" style={{ fontSize: "0.75rem" }}>
                              {imp.enrolledCount || 0}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
