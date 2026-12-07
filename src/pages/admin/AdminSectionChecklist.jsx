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
  const [semesterFilter, setSemesterFilter] = useState("ALL");
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [search, setSearch] = useState("");
  const [assignSub, setAssignSub] = useState(null);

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

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const subjects = sortCurriculumSubjects(
      (DB.subjects || []).filter(
        (s) => !s.schoolYearId || String(s.schoolYearId) === String(activeSY.id)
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
        if (yearFilter !== "ALL" && r.yearLevelNum !== parseYearLevelNum(yearFilter)) return false;
        if (semesterFilter !== "ALL" && r.semesterNum !== parseSemesterNum(semesterFilter)) return false;
        if (onlyUnassigned && r.assignedCount >= r.totalCount) return false;
        if (q) {
          const hit =
            String(r.subject.code || "").toLowerCase().includes(q) ||
            String(r.subject.name || r.subject.title || "").toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });
  }, [DB.subjects, DB.subjectAssignments, DB.users, activeSY.id, activeSemester, yearFilter, semesterFilter, onlyUnassigned, search]);

  const totalSections = rows.reduce((s, r) => s + r.totalCount, 0);
  const totalAssigned = rows.reduce((s, r) => s + r.assignedCount, 0);
  const subjectsWithUnassigned = rows.filter((r) => r.assignedCount < r.totalCount).length;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="section-checklist" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={ROUTES.ADMIN.DASHBOARD}
          onBack={() => handleNav("dashboard")}
        />

        <div className="fac jb mb20" style={{ flexWrap: "wrap", gap: 16 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Section Assignment Checklist</h1>
            <p>
              Automatically derived from section faculty assignments for the active academic term. Updates live with zero refresh.
            </p>
          </div>
          <SchoolYearFilter />
        </div>

        {/* KPI Cards */}
        <div className="stat-grid mb20">
          <div className="stat-card">
            <div className="stat-icon si-blue"><ListChecks size={22} /></div>
            <div>
              <div className="sv">{rows.length}</div>
              <div className="sl">Subjects Shown</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-green"><CheckCircle2 size={22} /></div>
            <div>
              <div className="sv">{totalAssigned} / {totalSections}</div>
              <div className="sl">Overall Sections Assigned</div>
            </div>
          </div>
          <div className="stat-card">
            <div className={`stat-icon ${subjectsWithUnassigned > 0 ? "si-amber" : "si-green"}`}>
              <Circle size={22} />
            </div>
            <div>
              <div className="sv">{subjectsWithUnassigned}</div>
              <div className="sl">Subjects With Unassigned Sections</div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb20">
          <div className="card-h">
            <h3><Filter size={15} /> Checklist Filters</h3>
          </div>
          <div className="card-b">
            <div className="g2">
              <div className="fg">
                <label className="fl">Year Level</label>
                <select className="fc" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
                  <option value="ALL">All Year Levels</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
              <div className="fg">
                <label className="fl">Semester</label>
                <select className="fc" value={semesterFilter} onChange={(e) => setSemesterFilter(e.target.value)}>
                  <option value="ALL">All Semesters</option>
                  <option value="1st Semester">1st Semester</option>
                  <option value="2nd Semester">2nd Semester</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", marginTop: 10 }}>
              <input
                className="fc"
                style={{ flex: 1, minWidth: 220 }}
                placeholder="Search subject code or title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.86rem", fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={onlyUnassigned}
                  onChange={(e) => setOnlyUnassigned(e.target.checked)}
                />
                Show only subjects with unassigned sections
              </label>
            </div>
          </div>
        </div>

        {/* Checklist Cards */}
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
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {rows.map((r) => {
              const pct = r.totalCount > 0 ? Math.round((r.assignedCount / r.totalCount) * 100) : 0;
              return (
                <div key={r.subject.id} className="card">
                  <div className="card-h">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span className="badge b-blue">{r.subject.code}</span>
                      <span className="fw7">{r.subject.title || r.subject.name}</span>
                      <span className="txs tm">{r.yearLevel} • {r.semester}</span>
                    </div>
                    <span className={`badge ${r.assignedCount === r.totalCount && r.totalCount > 0 ? "b-green" : "b-amber"}`}>
                      {r.assignedCount}/{r.totalCount} assigned
                    </span>
                  </div>
                  <div className="card-b">
                    <div style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 999, overflow: "hidden", marginBottom: 12 }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: pct === 100 ? "#16a34a" : "#2563eb",
                          transition: "width 0.25s ease",
                        }}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
                      {r.checklist.map((item) => (
                        <button
                          key={item.section}
                          type="button"
                          onClick={() => setAssignSub(r.subject)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "10px 12px",
                            borderRadius: 8,
                            border: item.assigned ? "1px solid #bbf7d0" : "1px solid #fde68a",
                            background: item.assigned ? "#f0fdf4" : "#fffbeb",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                          title={item.assigned ? "Click to manage section assignment" : "Click to assign faculty"}
                        >
                          {item.assigned ? (
                            <CheckCircle2 size={18} style={{ color: "#16a34a", flexShrink: 0 }} />
                          ) : (
                            <Circle size={18} style={{ color: "#d97706", flexShrink: 0 }} />
                          )}
                          <div>
                            <div className="fw7" style={{ fontSize: "0.86rem", color: "#0f172a" }}>
                              {item.section}
                            </div>
                            <div className="txs" style={{ color: item.assigned ? "#15803d" : "#b45309" }}>
                              {item.assigned ? item.facultyName : "No faculty yet"}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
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
