import { useState, useEffect, useMemo } from "react";
import { CheckCircle2, Circle, Filter, ListChecks } from "lucide-react";
import {
  DB,
  subscribeDB,
  getActiveSchoolYear,
  getActiveSemester,
  getSubjectSections,
  getSubjectSectionAssignments,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import AssignFacultyModal from "../../components/admin/AssignFacultyModal";
import { extractYearAndSemester, parseYearLevelNum, parseSemesterNum, sortCurriculumSubjects } from "../../utils/curriculumUtils";
import { getAdminProgramScope, matchesProgramScope } from "../../utils/programScope";
import { formatLastFirstMiddle } from "../../utils/nameFormat";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function AdminSectionChecklist({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    return subscribeDB(() => forceUpdate((n) => n + 1));
  }, []);

  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();

  const [yearFilter, setYearFilter] = useState("ALL");
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [search, setSearch] = useState("");
  const [assignSub, setAssignSub] = useState(null);
  const [collapsedYears, setCollapsedYears] = useState({});

  const sidebarItems = sidebar || ADMIN_SIDEBAR_ITEMS;

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
      return;
    }
    if (!router?.navigate) return;
    if (target === "dashboard") router.navigate(ROUTES.ADMIN.DASHBOARD);
    else if (target === "instructors") router.navigate(ROUTES.ADMIN.INSTRUCTORS);
    else if (target === "subjects") router.navigate(ROUTES.ADMIN.SUBJECTS);
    else if (target === "section-checklist") router.navigate(ROUTES.ADMIN.SECTION_CHECKLIST);
    else if (target === "students") router.navigate(ROUTES.ADMIN.STUDENTS);
    else if (target === "topics") router.navigate(ROUTES.ADMIN.TOPICS);
    else if (target === "reports") router.navigate(ROUTES.ADMIN.REPORTS);
    else if (target === "logout") router.navigate(ROUTES.LOGIN);
  };

  const programScope = getAdminProgramScope(user);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const subjects = sortCurriculumSubjects(
      (DB.subjects || []).filter(
        (s) =>
          (!s.schoolYearId || String(s.schoolYearId) === String(activeSY.id)) &&
          matchesProgramScope(s, programScope)
      )
    );

    return subjects
      .map((sub) => {
        const { yearLevel, semester, yearLevelNum, semesterNum } = extractYearAndSemester(sub);
        const sections = getSubjectSections(sub, activeSY.id, activeSemester);
        const assignments = getSubjectSectionAssignments(sub.id, activeSY.id, activeSemester);

        // Derive checklist strictly from section.facultyId or DB.subjectAssignments (never stored/manual)
        const rawSections = Array.isArray(sub.sections) ? sub.sections : [];
        const checklist = sections.map((sec) => {
          const secObj = rawSections.find(
            (x) => typeof x === "object" && String(x.name || x.section || "").trim().toLowerCase() === sec.toLowerCase()
          );
          const asgn = assignments.find(
            (a) => String(a.section || "Default").trim().toLowerCase() === sec.toLowerCase()
          );
          const facId = asgn?.facultyId || secObj?.facultyId || null;
          const facUser = facId
            ? (DB.users || []).find((u) => String(u.id) === String(facId))
            : null;
          const facName = facUser
            ? formatLastFirstMiddle(facUser)
            : asgn?.facultyName || secObj?.facultyName || "";

          return {
            section: sec,
            assigned: Boolean(facId),
            facultyName: facName,
          };
        });

        const assignedCount = checklist.filter((c) => c.assigned).length;
        const totalCount = checklist.length;
        return {
          subject: sub,
          yearLevel,
          semester,
          yearLevelNum,
          semesterNum,
          checklist,
          assignedCount,
          totalCount,
        };
      })
      .filter((r) => {
        const activeSemNum = parseSemesterNum(activeSemester);
        if (activeSemNum && r.semesterNum !== activeSemNum) return false;
        if (yearFilter !== "ALL" && r.yearLevelNum !== parseYearLevelNum(yearFilter)) return false;
        if (onlyUnassigned && r.assignedCount >= r.totalCount) return false;
        if (q) {
          const hit =
            String(r.subject.code || "").toLowerCase().includes(q) ||
            String(r.subject.name || r.subject.title || "").toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });
  }, [DB.subjects, DB.subjectAssignments, DB.users, activeSY.id, activeSemester, yearFilter, onlyUnassigned, search, programScope]);

  const yearGroups = useMemo(() => {
    const labels = { 1: "1st Year", 2: "2nd Year", 3: "3rd Year", 4: "4th Year" };
    const map = new Map();
    for (const r of rows) {
      const yNum = r.yearLevelNum || 99;
      if (!map.has(yNum)) {
        map.set(yNum, { yearLevelNum: yNum, label: labels[yNum] || "Other / Electives", items: [], assigned: 0, total: 0 });
      }
      const g = map.get(yNum);
      g.items.push(r);
      g.assigned += r.assignedCount;
      g.total += r.totalCount;
    }
    return [...map.values()].sort((a, b) => a.yearLevelNum - b.yearLevelNum);
  }, [rows]);

  const totalSections = rows.reduce((s, r) => s + r.totalCount, 0);
  const totalAssigned = rows.reduce((s, r) => s + r.assignedCount, 0);
  const subjectsWithUnassigned = rows.filter((r) => r.assignedCount < r.totalCount).length;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="section-checklist" onNav={handleNav} />
      <main className="main fade-in admin-checklist-page">
        <div style={{ marginBottom: 6 }}>
          <BackButton
            label="Back to Dashboard"
            fallback={ROUTES.ADMIN.DASHBOARD}
            onBack={() => handleNav("dashboard")}
          />
        </div>

        <div className="fac jb mb12" style={{ flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Section Assignment Checklist</h1>
            <p>
              Derived live from section faculty assignments for the active academic term.
            </p>
          </div>
          <SchoolYearFilter />
        </div>

        {/* KPI Cards */}
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-icon si-blue"><ListChecks size={19} /></div>
            <div>
              <div className="sv">{rows.length}</div>
              <div className="sl">Subjects Shown</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-green"><CheckCircle2 size={19} /></div>
            <div>
              <div className="sv">{totalAssigned} / {totalSections}</div>
              <div className="sl">Sections Assigned</div>
            </div>
          </div>
          <div className="stat-card">
            <div className={`stat-icon ${subjectsWithUnassigned > 0 ? "si-amber" : "si-green"}`}>
              <Circle size={19} />
            </div>
            <div>
              <div className="sv">{subjectsWithUnassigned}</div>
              <div className="sl">With Unassigned Sections</div>
            </div>
          </div>
        </div>

        {/* Compact Single-Row Filters */}
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="admin-checklist-filterbar">
            <Filter size={15} style={{ color: "#64748b", flexShrink: 0 }} />
            <select
              className="fc"
              style={{ width: 145 }}
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filter by Year Level"
            >
              <option value="ALL">All Year Levels</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </select>

            <span
              className="badge"
              title="Managed by Super Admin"
              style={{
                background: "#f1f5f9",
                color: "#334155",
                border: "1px solid #cbd5e1",
                padding: "6px 10px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {activeSemester} (Locked)
            </span>

            <input
              className="fc"
              style={{ flex: "1 1 200px", minWidth: 160 }}
              placeholder="Search subject code or title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, whiteSpace: "nowrap" }}>
              <input
                type="checkbox"
                checked={onlyUnassigned}
                onChange={(e) => setOnlyUnassigned(e.target.checked)}
              />
              Unassigned only
            </label>
          </div>
        </div>

        {/* Grouped Checklist Cards */}
        {rows.length === 0 ? (
          <div className="card">
            <div className="card-b">
              <div className="empty">
                <h3>No Subjects Match Filters</h3>
                <p>Adjust your filters or check all subjects.</p>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {yearGroups.map((group) => {
              const isCollapsed = Boolean(collapsedYears[group.yearLevelNum]);
              return (
                <div key={group.yearLevelNum}>
                  <div
                    className="admin-checklist-year-hdr"
                    onClick={() =>
                      setCollapsedYears((prev) => ({
                        ...prev,
                        [group.yearLevelNum]: !prev[group.yearLevelNum],
                      }))
                    }
                  >
                    <span>
                      {isCollapsed ? "▸" : "▾"} {group.label} · {group.items.length} subject{group.items.length === 1 ? "" : "s"}
                    </span>
                    <span className={`badge ${group.assigned === group.total && group.total > 0 ? "b-green" : "b-amber"}`}>
                      {group.assigned}/{group.total} sections assigned
                    </span>
                  </div>

                  {!isCollapsed && (
                    <div className="admin-checklist-grid">
                      {group.items.map((r) => {
                        const pct = r.totalCount > 0 ? Math.round((r.assignedCount / r.totalCount) * 100) : 0;
                        return (
                          <div key={r.subject.id} className="card admin-checklist-card">
                            <div className="card-h" style={{ gap: 8 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1, flexWrap: "wrap" }}>
                                <span className="badge b-blue" style={{ fontSize: "0.74rem", fontWeight: 800 }}>{r.subject.code}</span>
                                <span className="fw7" style={{ fontSize: "0.88rem", color: "#0f172a" }}>
                                  {r.subject.title || r.subject.name}
                                </span>
                                <span className="txs tm">{r.yearLevel} • {r.semester}</span>
                              </div>
                              <span
                                className={`badge ${r.assignedCount === r.totalCount && r.totalCount > 0 ? "b-green" : "b-amber"}`}
                                style={{ flexShrink: 0 }}
                              >
                                {r.assignedCount}/{r.totalCount} assigned
                              </span>
                            </div>
                            <div style={{ width: "100%", height: 4, background: "#e2e8f0" }}>
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: "100%",
                                  background: pct === 100 ? "#16a34a" : "#2563eb",
                                  transition: "width 0.25s ease",
                                }}
                              />
                            </div>
                            <div className="card-b">
                              <div className="admin-sec-check-list">
                                {r.checklist.map((item) => (
                                  <button
                                    key={item.section}
                                    type="button"
                                    onClick={() => setAssignSub(r.subject)}
                                    className={`admin-sec-chip ${item.assigned ? "admin-sec-chip--assigned" : "admin-sec-chip--unassigned"}`}
                                    style={{ fontSize: "0.8rem", padding: "4px 8px" }}
                                    title={item.assigned ? "Click to manage section assignment" : "Click to assign faculty"}
                                  >
                                    <span>{item.assigned ? "☑" : "☐"}</span>
                                    <span>
                                      {item.section} · {item.assigned ? item.facultyName : "No faculty yet"}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <AssignFacultyModal
          open={!!assignSub}
          subject={assignSub}
          user={user}
          onClose={() => setAssignSub(null)}
          onAssigned={() => forceUpdate((n) => n + 1)}
        />
      </main>
    </div>
  );
}
