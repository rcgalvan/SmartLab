import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  DB,
  subscribeDB,
  getSchoolYears,
  getActiveSchoolYear,
  getAssignedFaculty,
  getFacultySubjects,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import AppIcon from "../../components/common/AppIcon";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES, ROLE_HOME } from "../../routes/routeConfig";
import {
  ADMIN_SIDEBAR_ITEMS,
  INSTRUCTOR_SIDEBAR_ITEMS,
  getSuperAdminSidebarItems,
} from "../../constants/sidebarConfig";
import { extractYearAndSemester, sortCurriculumSubjects } from "../../utils/curriculumUtils";

function normalizeDate(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function inDateRange(val, fromStr, toStr) {
  if (!fromStr && !toStr) return true;
  const d = normalizeDate(val);
  if (!d) return false;
  if (fromStr) {
    const from = new Date(`${fromStr}T00:00:00`);
    if (d < from) return false;
  }
  if (toStr) {
    const to = new Date(`${toStr}T23:59:59.999`);
    if (d > to) return false;
  }
  return true;
}

function csvEscape(value) {
  const str = value == null ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename, headers, rows) {
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) => row.map(csvEscape).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AcademicReportsPage({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeDB(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const isSuperAdmin = user?.role === "super_admin";
  const isAdmin = user?.role === "admin";
  const isInstructor = user?.role === "instructor";
  const isAdminOrSuper = isAdmin || isSuperAdmin;

  const schoolYears = getSchoolYears();
  const activeSY = getActiveSchoolYear();

  const [activeTab, setActiveTab] = useState("completion");
  const [filterSY, setFilterSY] = useState(activeSY?.id || "");
  const [filterSemester, setFilterSemester] = useState("");
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [filterInstructorId, setFilterInstructorId] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
      return;
    }
    if (!router?.navigate) return;
    if (target === "logout") {
      router.navigate(ROUTES.LOGIN);
      return;
    }
    if (target === "reports") {
      router.navigate(
        isSuperAdmin
          ? ROUTES.SUPER_ADMIN.REPORTS
          : isAdmin
          ? ROUTES.ADMIN.REPORTS
          : ROUTES.INSTRUCTOR.REPORTS
      );
      return;
    }
    if (isSuperAdmin) {
      const map = {
        dashboard: ROUTES.SUPER_ADMIN.DASHBOARD,
        pending: ROUTES.SUPER_ADMIN.PENDING,
        accounts: ROUTES.SUPER_ADMIN.ACCOUNTS,
        history: ROUTES.SUPER_ADMIN.AUDIT,
      };
      if (map[target]) router.navigate(map[target]);
    } else if (isAdmin) {
      const map = {
        dashboard: ROUTES.ADMIN.DASHBOARD,
        instructors: ROUTES.ADMIN.INSTRUCTORS,
        subjects: ROUTES.ADMIN.SUBJECTS,
        students: ROUTES.ADMIN.STUDENTS,
        imports: ROUTES.ADMIN.IMPORTS,
        topics: ROUTES.ADMIN.TOPICS,
      };
      if (map[target]) router.navigate(map[target]);
    } else if (isInstructor) {
      const map = {
        dashboard: ROUTES.INSTRUCTOR.DASHBOARD,
        subjects: ROUTES.INSTRUCTOR.SUBJECTS,
        manuals: ROUTES.INSTRUCTOR.MANUALS,
        topics: ROUTES.INSTRUCTOR.TOPICS,
        submissions: ROUTES.INSTRUCTOR.SUBMISSIONS,
        codes: ROUTES.INSTRUCTOR.CODES,
        students: ROUTES.INSTRUCTOR.STUDENTS,
        curriculum: ROUTES.INSTRUCTOR.CURRICULUM,
      };
      if (map[target]) router.navigate(map[target]);
    }
  };

  const pendingCount = (DB.pendingAccounts || []).filter(
    (p) => p.status === "pending" || p.accountStatus === "pending"
  ).length;

  const defaultSidebar =
    sidebar ||
    (isSuperAdmin
      ? getSuperAdminSidebarItems(pendingCount)
      : isAdmin
      ? ADMIN_SIDEBAR_ITEMS
      : INSTRUCTOR_SIDEBAR_ITEMS);

  // Scope subjects based on role (instructors only see their assigned subjects)
  const accessibleSubjects = useMemo(() => {
    const base = isInstructor
      ? getFacultySubjects(user?.id, filterSY || undefined)
      : DB.subjects || [];
    return sortCurriculumSubjects(base);
  }, [isInstructor, user?.id, filterSY, DB.subjects, DB.subjectAssignments]);

  // Faculty options for filter dropdown
  const instructorOptions = useMemo(() => {
    const users = (DB.users || []).filter((u) => u.role === "instructor");
    return users.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [DB.users]);

  // Section options from enrollments and students
  const sectionOptions = useMemo(() => {
    const set = new Set();
    (DB.enrollments || []).forEach((e) => {
      if (e.section) set.add(e.section);
    });
    (DB.users || []).forEach((u) => {
      if (u.role === "student" && u.section) set.add(u.section);
    });
    return Array.from(set).sort();
  }, [DB.enrollments, DB.users]);

  // Filtered subjects based on semester, subject, and instructor filters
  const filteredSubjects = useMemo(() => {
    return accessibleSubjects.filter((s) => {
      if (filterSubjectId && String(s.id) !== String(filterSubjectId)) return false;
      if (filterSemester) {
        const { semester } = extractYearAndSemester(s);
        if (semester !== filterSemester) return false;
      }
      if (filterInstructorId && isAdminOrSuper) {
        const assigned = getAssignedFaculty(s.id, filterSY || undefined) || [];
        const matchAssigned = assigned.some(
          (a) =>
            String(a.facultyId) === String(filterInstructorId) ||
            String(a.id) === String(filterInstructorId)
        );
        const matchLegacy = String(s.instructorId) === String(filterInstructorId);
        if (!matchAssigned && !matchLegacy) return false;
      }
      return true;
    });
  }, [
    accessibleSubjects,
    filterSubjectId,
    filterSemester,
    filterInstructorId,
    filterSY,
    isAdminOrSuper,
  ]);

  const filteredSubjectIds = useMemo(
    () => new Set(filteredSubjects.map((s) => String(s.id))),
    [filteredSubjects]
  );

  const studentMap = useMemo(() => {
    const m = new Map();
    (DB.users || []).forEach((u) => {
      if (u.role === "student") m.set(String(u.id), u);
    });
    return m;
  }, [DB.users]);

  const subjectMap = useMemo(() => {
    const m = new Map();
    (DB.subjects || []).forEach((s) => m.set(String(s.id), s));
    return m;
  }, [DB.subjects]);

  // Filter enrollments by subject, school year, and section
  const filteredEnrollments = useMemo(() => {
    return (DB.enrollments || []).filter((e) => {
      if (!filteredSubjectIds.has(String(e.subjectId))) return false;
      if (filterSY && e.schoolYearId && String(e.schoolYearId) !== String(filterSY)) return false;
      const stu = studentMap.get(String(e.studentId));
      const sec = e.section || stu?.section || "";
      if (filterSection && sec !== filterSection) return false;
      return true;
    });
  }, [DB.enrollments, filteredSubjectIds, filterSY, filterSection, studentMap]);

  // Filter submissions by subject, section, date range
  const filteredSubmissions = useMemo(() => {
    return (DB.submissions || []).filter((sub) => {
      const topic = (DB.topics || []).find((t) => String(t.id) === String(sub.topicId));
      const subjId = sub.subjectId || topic?.subjectId;
      if (subjId && !filteredSubjectIds.has(String(subjId))) return false;
      if (!subjId && isInstructor) return false;
      const stu = studentMap.get(String(sub.studentId));
      const sec = sub.section || stu?.section || "";
      if (filterSection && sec !== filterSection) return false;
      const ts = sub.submittedAt || sub.updatedAt || sub.createdAt;
      if ((dateFrom || dateTo) && !inDateRange(ts, dateFrom, dateTo)) return false;
      return true;
    });
  }, [
    DB.submissions,
    DB.topics,
    filteredSubjectIds,
    isInstructor,
    studentMap,
    filterSection,
    dateFrom,
    dateTo,
  ]);

  // 1. Pre-Lab & Post-Lab Completion Rows (per subject)
  const completionRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredSubjects
      .map((subj) => {
        const sid = String(subj.id);
        const enrolled = filteredEnrollments.filter((e) => String(e.subjectId) === sid);
        const enrolledCount = enrolled.length;
        const manuals = (DB.manuals || []).filter((m) => String(m.subjectId) === sid);
        const publishedManuals = manuals.filter((m) => m.published);
        const subjSubs = filteredSubmissions.filter((sub) => {
          const t = (DB.topics || []).find((tp) => String(tp.id) === String(sub.topicId));
          return String(sub.subjectId || t?.subjectId || "") === sid;
        });

        const prelabDone = subjSubs.filter(
          (s) => s.phase === "prelab" && ["submitted", "graded", "completed"].includes(s.status)
        ).length;
        const inlabDone = subjSubs.filter(
          (s) => s.phase === "inlab" && ["submitted", "graded", "completed"].includes(s.status)
        ).length;
        const postlabDone = subjSubs.filter(
          (s) => s.phase === "postlab" && ["submitted", "graded", "completed"].includes(s.status)
        ).length;

        const expected = Math.max(enrolledCount * Math.max(publishedManuals.length, 1), 1);
        const preRate = enrolledCount > 0 ? Math.min(100, Math.round((prelabDone / expected) * 100)) : 0;
        const postRate = enrolledCount > 0 ? Math.min(100, Math.round((postlabDone / expected) * 100)) : 0;
        const overallRate = enrolledCount > 0 ? Math.round((preRate + postRate) / 2) : 0;

        return {
          id: subj.id,
          code: subj.code,
          title: subj.title,
          enrolledCount,
          publishedManuals: publishedManuals.length,
          prelabDone,
          inlabDone,
          postlabDone,
          preRate,
          postRate,
          overallRate,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.code?.toLowerCase().includes(q) ||
          r.title?.toLowerCase().includes(q)
      );
  }, [filteredSubjects, filteredEnrollments, filteredSubmissions, DB.manuals, DB.topics, search]);

  // 2. Student Performance Analytics Rows
  const performanceRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byStudent = new Map();

    filteredEnrollments.forEach((e) => {
      const sid = String(e.studentId);
      const stu = studentMap.get(sid);
      if (!byStudent.has(sid)) {
        byStudent.set(sid, {
          studentId: sid,
          name: stu?.name || e.studentName || "Unknown Student",
          section: e.section || stu?.section || "—",
          subjectsCount: 0,
          submissions: [],
        });
      }
      byStudent.get(sid).subjectsCount += 1;
    });

    filteredSubmissions.forEach((sub) => {
      const sid = String(sub.studentId);
      const stu = studentMap.get(sid);
      if (!byStudent.has(sid)) {
        byStudent.set(sid, {
          studentId: sid,
          name: stu?.name || sub.studentName || "Unknown Student",
          section: sub.section || stu?.section || "—",
          subjectsCount: 1,
          submissions: [],
        });
      }
      byStudent.get(sid).submissions.push(sub);
    });

    return Array.from(byStudent.values())
      .map((entry) => {
        const graded = entry.submissions.filter(
          (s) => s.status === "graded" || typeof s.score === "number"
        );
        const pending = entry.submissions.filter((s) => s.status === "submitted");
        let avgPct = null;
        if (graded.length > 0) {
          const totalPct = graded.reduce((acc, s) => {
            const max = Number(s.maxScore || s.totalPoints || 100);
            const sc = Number(s.score || 0);
            return acc + (max > 0 ? (sc / max) * 100 : 0);
          }, 0);
          avgPct = Math.round(totalPct / graded.length);
        }
        return {
          ...entry,
          totalSubmissions: entry.submissions.length,
          gradedCount: graded.length,
          pendingCount: pending.length,
          avgPct,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.section.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredEnrollments, filteredSubmissions, studentMap, search]);

  // 3. Faculty Activity Logs
  const facultyLogRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const instructorNameFilter = filterInstructorId
      ? instructorOptions.find((u) => String(u.id) === String(filterInstructorId))?.name?.toLowerCase()
      : null;

    const logs = (DB.auditLog || [])
      .filter((a) => {
        if (isInstructor && user?.name && a.actorName !== user.name) return false;
        if (instructorNameFilter && (a.actorName || "").toLowerCase() !== instructorNameFilter) {
          return false;
        }
        if ((dateFrom || dateTo) && !inDateRange(a.at, dateFrom, dateTo)) return false;
        if (
          q &&
          !(a.actorName || "").toLowerCase().includes(q) &&
          !(a.action || "").toLowerCase().includes(q) &&
          !(a.target || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((a) => ({
        id: a.id,
        actor: a.actorName || "System",
        action: a.action || "Activity",
        target: a.target || "—",
        at: a.at,
      }));

    return logs;
  }, [DB.auditLog, isInstructor, user?.name, filterInstructorId, instructorOptions, dateFrom, dateTo, search]);

  // 4. Administrative Summary Rows
  const adminSummaryRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredSubjects
      .map((subj) => {
        const sid = String(subj.id);
        const { yearLevel, semester } = extractYearAndSemester(subj);
        const assigned = getAssignedFaculty(subj.id, filterSY || undefined) || [];
        const facultyNames =
          assigned.length > 0
            ? assigned.map((f) => f.name).join(", ")
            : subj.instructorName || "Unassigned";

        const manuals = (DB.manuals || []).filter((m) => String(m.subjectId) === sid);
        const publishedCount = manuals.filter((m) => m.published).length;
        const draftCount = manuals.filter((m) => !m.published).length;
        const enrolledCount = filteredEnrollments.filter((e) => String(e.subjectId) === sid).length;
        const submissionCount = filteredSubmissions.filter((sub) => {
          const t = (DB.topics || []).find((tp) => String(tp.id) === String(sub.topicId));
          return String(sub.subjectId || t?.subjectId || "") === sid;
        }).length;

        return {
          id: subj.id,
          code: subj.code,
          title: subj.title,
          yearSem: [yearLevel, semester].filter(Boolean).join(" • ") || "—",
          facultyNames,
          hasFaculty: assigned.length > 0 || Boolean(subj.instructorName),
          publishedCount,
          draftCount,
          enrolledCount,
          submissionCount,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.code?.toLowerCase().includes(q) ||
          r.title?.toLowerCase().includes(q) ||
          r.facultyNames?.toLowerCase().includes(q)
      );
  }, [filteredSubjects, filteredEnrollments, filteredSubmissions, DB.manuals, DB.topics, filterSY, search]);

  // KPI cards
  const totalSubmissions = filteredSubmissions.length;
  const gradedSubmissions = filteredSubmissions.filter((s) => s.status === "graded").length;
  const publishedManualsTotal = useMemo(
    () =>
      (DB.manuals || []).filter(
        (m) => filteredSubjectIds.has(String(m.subjectId)) && m.published
      ).length,
    [DB.manuals, filteredSubjectIds]
  );

  // Export handlers
  const getExportData = () => {
    if (activeTab === "completion") {
      return {
        title: "Pre-Lab & Post-Lab Completion Report",
        filename: "smartlab-completion-report",
        headers: [
          "Subject Code",
          "Subject Title",
          "Enrolled",
          "Published Manuals",
          "Pre-Lab Done",
          "In-Lab Done",
          "Post-Lab Done",
          "Pre-Lab Rate (%)",
          "Post-Lab Rate (%)",
        ],
        rows: completionRows.map((r) => [
          r.code,
          r.title,
          r.enrolledCount,
          r.publishedManuals,
          r.prelabDone,
          r.inlabDone,
          r.postlabDone,
          `${r.preRate}%`,
          `${r.postRate}%`,
        ]),
      };
    }
    if (activeTab === "performance") {
      return {
        title: "Student Performance Analytics Report",
        filename: "smartlab-student-performance",
        headers: [
          "Student Name",
          "Section",
          "Subjects",
          "Total Submissions",
          "Graded",
          "Pending Review",
          "Average Score (%)",
        ],
        rows: performanceRows.map((r) => [
          r.name,
          r.section,
          r.subjectsCount,
          r.totalSubmissions,
          r.gradedCount,
          r.pendingCount,
          r.avgPct != null ? `${r.avgPct}%` : "No grades yet",
        ]),
      };
    }
    if (activeTab === "faculty_logs") {
      return {
        title: "Faculty Activity Logs Report",
        filename: "smartlab-faculty-logs",
        headers: ["Actor", "Action", "Target", "Timestamp"],
        rows: facultyLogRows.map((r) => [
          r.actor,
          r.action,
          r.target,
          r.at ? new Date(r.at).toLocaleString() : "—",
        ]),
      };
    }
    return {
      title: "Administrative Academic Summary Report",
      filename: "smartlab-admin-summary",
      headers: [
        "Code",
        "Subject Title",
        "Year / Semester",
        "Assigned Faculty",
        "Published Manuals",
        "Draft Manuals",
        "Enrolled Students",
        "Submissions",
      ],
      rows: adminSummaryRows.map((r) => [
        r.code,
        r.title,
        r.yearSem,
        r.facultyNames,
        r.publishedCount,
        r.draftCount,
        r.enrolledCount,
        r.submissionCount,
      ]),
    };
  };

  const handleExportCsv = () => {
    const { filename, headers, rows } = getExportData();
    downloadCsv(`${filename}.csv`, headers, rows);
  };

  const handleExportPdf = () => {
    const { title, filename, headers, rows } = getExportData();
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(14);
    doc.text(`SMARTLAB — ${title}`, 40, 40);
    doc.setFontSize(9);
    doc.setTextColor(90);
    const syLabel = schoolYears.find((sy) => sy.id === filterSY)?.label || "All Academic Years";
    doc.text(
      `Generated by: ${user?.name || "User"} (${user?.role || ""}) | Academic Year: ${syLabel} | Generated: ${new Date().toLocaleString()}`,
      40,
      58
    );

    autoTable(doc, {
      startY: 74,
      head: [headers],
      body: rows.length > 0 ? rows : [["No matching records found for selected filters."]],
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [30, 58, 138] },
    });

    doc.save(`${filename}.pdf`);
  };

  const resetFilters = () => {
    setFilterSY(activeSY?.id || "");
    setFilterSemester("");
    setFilterSubjectId("");
    setFilterInstructorId("");
    setFilterSection("");
    setDateFrom("");
    setDateTo("");
    setSearch("");
  };

  const fallbackHome = ROLE_HOME[user?.role] || ROUTES.LOGIN;

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="reports" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={fallbackHome}
          onBack={() => handleNav("dashboard")}
        />

        <div className="ph" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h1>Academic &amp; Administrative Reports</h1>
            <p>
              Real-time analytics for Pre-Lab/Post-Lab completion, student performance, faculty activity logs, and curriculum readiness.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
              <AppIcon name="download" size={16} /> Export CSV
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPdf}>
              <AppIcon name="fileText" size={16} /> Export PDF
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="stats-grid" style={{ marginBottom: "1.25rem" }}>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#eff6ff", color: "#1d4ed8" }}>
              <AppIcon name="book" size={20} />
            </div>
            <div>
              <div className="stat-v">{filteredSubjects.length}</div>
              <div className="stat-l">Scoped Subjects</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#ecfdf5", color: "#047857" }}>
              <AppIcon name="checkCircle" size={20} />
            </div>
            <div>
              <div className="stat-v">{publishedManualsTotal}</div>
              <div className="stat-l">Published Manuals</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#fffbeb", color: "#b45309" }}>
              <AppIcon name="clipboard" size={20} />
            </div>
            <div>
              <div className="stat-v">{totalSubmissions}</div>
              <div className="stat-l">Filtered Submissions</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#f5f3ff", color: "#6d28d9" }}>
              <AppIcon name="award" size={20} />
            </div>
            <div>
              <div className="stat-v">{gradedSubmissions}</div>
              <div className="stat-l">Graded Activities</div>
            </div>
          </div>
        </div>

        {/* Filters Card */}
        <div className="card" style={{ marginBottom: "1.25rem" }}>
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <AppIcon name="filter" size={16} /> Report Filters
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              <AppIcon name="refresh" size={14} /> Reset
            </button>
          </div>
          <div className="card-b">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.75rem" }}>
              <div className="fg" style={{ margin: 0 }}>
                <label>Academic Year</label>
                <select className="sel" value={filterSY} onChange={(e) => setFilterSY(e.target.value)}>
                  <option value="">All Academic Years</option>
                  {schoolYears.map((sy) => (
                    <option key={sy.id} value={sy.id}>
                      {sy.label} {sy.status === "active" ? "(Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label>Semester</label>
                <select className="sel" value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)}>
                  <option value="">All Semesters</option>
                  <option value="1st Semester">1st Semester</option>
                  <option value="2nd Semester">2nd Semester</option>
                  <option value="Summer">Summer</option>
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label>Subject</label>
                <select className="sel" value={filterSubjectId} onChange={(e) => setFilterSubjectId(e.target.value)}>
                  <option value="">All Subjects</option>
                  {accessibleSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.title}
                    </option>
                  ))}
                </select>
              </div>

              {isAdminOrSuper && (
                <div className="fg" style={{ margin: 0 }}>
                  <label>Instructor</label>
                  <select
                    className="sel"
                    value={filterInstructorId}
                    onChange={(e) => setFilterInstructorId(e.target.value)}
                  >
                    <option value="">All Instructors</option>
                    {instructorOptions.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {inst.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="fg" style={{ margin: 0 }}>
                <label>Section</label>
                <select className="sel" value={filterSection} onChange={(e) => setFilterSection(e.target.value)}>
                  <option value="">All Sections</option>
                  {sectionOptions.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label>Date From</label>
                <input type="date" className="inp" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label>Date To</label>
                <input type="date" className="inp" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label>Search</label>
                <input
                  type="text"
                  className="inp"
                  placeholder="Search code, student, actor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Report Tabs */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "completion" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("completion")}
          >
            <AppIcon name="listChecks" size={15} /> Pre-Lab &amp; Post-Lab Completion
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "performance" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("performance")}
          >
            <AppIcon name="barChart" size={15} /> Student Performance Analytics
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "faculty_logs" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("faculty_logs")}
          >
            <AppIcon name="history" size={15} /> Faculty Activity Logs
          </button>
          {isAdminOrSuper && (
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "administrative" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setActiveTab("administrative")}
            >
              <AppIcon name="shield" size={15} /> Administrative Summary
            </button>
          )}
        </div>

        {/* Active Report Table */}
        <div className="card">
          <div className="card-b" style={{ padding: 0 }}>
            {activeTab === "completion" && (
              completionRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="barChart" size={36} /></div>
                  <h3>No completion records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Enrolled</th>
                        <th>Published Manuals</th>
                        <th>Pre-Lab</th>
                        <th>In-Lab</th>
                        <th>Post-Lab</th>
                        <th>Completion Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completionRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td>{r.enrolledCount}</td>
                          <td>{r.publishedManuals}</td>
                          <td>{r.prelabDone} ({r.preRate}%)</td>
                          <td>{r.inlabDone}</td>
                          <td>{r.postlabDone} ({r.postRate}%)</td>
                          <td>
                            <span
                              className={`badge ${
                                r.overallRate >= 80
                                  ? "b-green"
                                  : r.overallRate >= 40
                                  ? "b-amber"
                                  : "b-red"
                              }`}
                            >
                              {r.overallRate}% Overall
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "performance" && (
              performanceRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="users" size={36} /></div>
                  <h3>No student performance records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Section</th>
                        <th>Enrolled Subjects</th>
                        <th>Total Submissions</th>
                        <th>Graded</th>
                        <th>Pending</th>
                        <th>Average Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performanceRows.map((r) => (
                        <tr key={r.studentId}>
                          <td className="fw7">{r.name}</td>
                          <td>{r.section}</td>
                          <td>{r.subjectsCount}</td>
                          <td>{r.totalSubmissions}</td>
                          <td>{r.gradedCount}</td>
                          <td>
                            {r.pendingCount > 0 ? (
                              <span className="badge b-amber">{r.pendingCount} Pending</span>
                            ) : (
                              <span className="badge b-green">0 Pending</span>
                            )}
                          </td>
                          <td>
                            {r.avgPct == null ? (
                              <span className="badge b-amber">Awaiting Grading</span>
                            ) : (
                              <span
                                className={`badge ${
                                  r.avgPct >= 75 ? "b-green" : r.avgPct >= 60 ? "b-amber" : "b-red"
                                }`}
                              >
                                {r.avgPct}%
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "faculty_logs" && (
              facultyLogRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="history" size={36} /></div>
                  <h3>No activity logs match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Actor</th>
                        <th>Action</th>
                        <th>Target</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {facultyLogRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.actor}</td>
                          <td>
                            <span
                              className={`badge ${
                                r.action.toLowerCase().includes("fail") ||
                                r.action.toLowerCase().includes("reject") ||
                                r.action.toLowerCase().includes("error")
                                  ? "b-red"
                                  : r.action.toLowerCase().includes("publish") ||
                                    r.action.toLowerCase().includes("approv")
                                  ? "b-green"
                                  : "b-amber"
                              }`}
                            >
                              {r.action}
                            </span>
                          </td>
                          <td className="ts tl">{r.target}</td>
                          <td className="txs tm">{r.at ? new Date(r.at).toLocaleString() : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "administrative" && isAdminOrSuper && (
              adminSummaryRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="shield" size={36} /></div>
                  <h3>No administrative records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Year / Sem</th>
                        <th>Assigned Faculty</th>
                        <th>Published / Draft Manuals</th>
                        <th>Enrolled</th>
                        <th>Submissions</th>
                        <th>Readiness</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminSummaryRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td className="txs">{r.yearSem}</td>
                          <td>{r.facultyNames}</td>
                          <td>
                            <span className="badge b-green">{r.publishedCount} Published</span>{" "}
                            {r.draftCount > 0 && (
                              <span className="badge b-amber">{r.draftCount} Draft</span>
                            )}
                          </td>
                          <td>{r.enrolledCount}</td>
                          <td>{r.submissionCount}</td>
                          <td>
                            {r.hasFaculty && r.publishedCount > 0 ? (
                              <span className="badge b-green">Ready</span>
                            ) : r.hasFaculty || r.draftCount > 0 ? (
                              <span className="badge b-amber">In Progress</span>
                            ) : (
                              <span className="badge b-red">Needs Setup</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
