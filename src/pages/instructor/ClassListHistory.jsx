import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  subscribeDB,
  getSchoolYears,
  getSelectedSchoolYear,
  setSelectedSchoolYear,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS, INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";
import { extractYearAndSemester, YEAR_LEVELS, SEMESTERS } from "../../utils/curriculumUtils";

function normalizeStatus(imp) {
  const raw = String(imp?.status || "").toLowerCase().trim();
  if (raw === "failed" || raw === "error" || raw === "rejected") return "failed";
  if (raw === "pending" || raw === "processing") return "pending";
  if (raw === "successful" || raw === "success" || raw === "completed") return "successful";
  // Legacy records without explicit status: if 0 imported & >0 invalid, treat as failed; otherwise successful
  const imported = Number(imp?.studentsImportedCount ?? ((imp?.createdCount || 0) + (imp?.enrolledCount || 0)));
  if (imported === 0 && Number(imp?.invalidCount || 0) > 0) return "failed";
  return "successful";
}

function normalizeYearLevel(val) {
  const s = String(val || "").toLowerCase();
  if (s.includes("1")) return "1st Year";
  if (s.includes("2")) return "2nd Year";
  if (s.includes("3")) return "3rd Year";
  if (s.includes("4")) return "4th Year";
  return "";
}

function normalizeSemester(val) {
  const s = String(val || "").toLowerCase();
  if (s.includes("1")) return "1st Semester";
  if (s.includes("2")) return "2nd Semester";
  return "";
}

function csvEscape(value) {
  const str = value == null ? "" : String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function downloadCsv(filename, headers, rows) {
  const lines = [headers.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))];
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

export default function ClassListHistory({ user, setPage, sidebar, selectedSchoolYear, onSchoolYearChange }) {
  const router = useRouter();
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeDB(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const isStaffAdmin = user?.role === "admin" || user?.role === "super_admin";
  const defaultSidebar = isStaffAdmin ? ADMIN_SIDEBAR_ITEMS : INSTRUCTOR_SIDEBAR_ITEMS;
  const sidebarItems = sidebar || defaultSidebar;
  const activeSidebarKey = isStaffAdmin ? "imports" : "import-history";

  const schoolYears = getSchoolYears();
  const [filterSyId, setFilterSyId] = useState(() =>
    isStaffAdmin ? "ALL" : selectedSchoolYear?.id || getSelectedSchoolYear()?.id || "ALL"
  );
  const [filterYearLevel, setFilterYearLevel] = useState("ALL");
  const [filterSemester, setFilterSemester] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterInstructor, setFilterInstructor] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [search, setSearch] = useState("");
  const [detailModal, setDetailModal] = useState(null);

  useEffect(() => {
    if (!isStaffAdmin && selectedSchoolYear?.id && filterSyId !== "ALL" && String(selectedSchoolYear.id) !== String(filterSyId)) {
      setFilterSyId(selectedSchoolYear.id);
    }
  }, [selectedSchoolYear?.id, isStaffAdmin]);

  const handleSchoolYearSelect = (syId) => {
    setFilterSyId(syId);
    if (syId !== "ALL") {
      setSelectedSchoolYear(syId);
      const syObj = schoolYears.find((sy) => String(sy.id) === String(syId));
      if (syObj && onSchoolYearChange) onSchoolYearChange(syObj);
    }
  };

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
        else if (target === "reports") router.navigate(ROUTES.ADMIN.REPORTS);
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
        else if (target === "reports") router.navigate(ROUTES.INSTRUCTOR.REPORTS);
        else if (target === "logout") router.navigate(ROUTES.LOGIN);
      }
    }
  };

  // Enrich raw import records with normalized subject metadata, school year name, year level, semester, and status
  const enrichedImports = useMemo(() => {
    const subjectsById = new Map();
    const subjectsByCode = new Map();
    (DB.subjects || []).forEach((s) => {
      subjectsById.set(String(s.id), s);
      if (s.code) subjectsByCode.set(String(s.code).toLowerCase(), s);
    });

    const syById = new Map();
    (schoolYears || []).forEach((sy) => syById.set(String(sy.id), sy.schoolYearName || sy.label || sy.id));

    return (DB.classListImports || [])
      .filter((imp) => {
        if (!isStaffAdmin && String(imp.instructorId) !== String(user?.id || user?.uid)) {
          return false;
        }
        return true;
      })
      .map((imp) => {
        const subj =
          subjectsById.get(String(imp.subjectId || "")) ||
          subjectsByCode.get(String(imp.subjectCode || "").toLowerCase());
        const extracted = subj ? extractYearAndSemester(subj) : {};
        const yearLevel = normalizeYearLevel(imp.yearLevel || extracted.yearLevel);
        const semester = normalizeSemester(imp.semester || extracted.semester) || (imp.semester || "1st Semester");
        const subjectName = imp.subjectName || subj?.title || subj?.name || "Subject";
        const subjectCode = imp.subjectCode || subj?.code || "—";
        const schoolYearName =
          imp.schoolYearName ||
          imp.academicYear ||
          syById.get(String(imp.schoolYearId || "")) ||
          imp.schoolYearId ||
          "—";
        const studentsImportedCount = Number(
          imp.studentsImportedCount ?? ((imp.createdCount || 0) + (imp.enrolledCount || 0))
        );
        const statusNorm = normalizeStatus(imp);
        return {
          ...imp,
          subjectCode,
          subjectName,
          yearLevel,
          semester,
          schoolYearName,
          section: (imp.section || "A").trim(),
          instructorName: (imp.instructorName || "Faculty").trim(),
          studentsImportedCount,
          statusNorm,
        };
      });
  }, [DB.classListImports, DB.subjects, schoolYears, isStaffAdmin, user?.id, user?.uid]);

  // Alphabetically sorted filter options
  const subjectOptions = useMemo(() => {
    const map = new Map();
    enrichedImports.forEach((imp) => {
      if (filterYearLevel !== "ALL" && imp.yearLevel !== filterYearLevel) return;
      if (filterSemester !== "ALL" && imp.semester !== filterSemester) return;
      const key = `${imp.subjectCode}|||${imp.subjectName}`;
      if (!map.has(key)) {
        map.set(key, { key, code: imp.subjectCode, title: imp.subjectName });
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
    );
  }, [enrichedImports, filterYearLevel, filterSemester]);

  const sectionOptions = useMemo(() => {
    const set = new Set();
    enrichedImports.forEach((imp) => {
      if (imp.section) set.add(imp.section);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  }, [enrichedImports]);

  const instructorOptions = useMemo(() => {
    const set = new Set();
    enrichedImports.forEach((imp) => {
      if (imp.instructorName) set.add(imp.instructorName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  }, [enrichedImports]);

  // Apply all filters together & sort dynamically
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedImports.filter((imp) => {
      if (filterSyId !== "ALL") {
        const syObj = schoolYears.find((sy) => String(sy.id) === String(filterSyId));
        const matchSy =
          String(imp.schoolYearId) === String(filterSyId) ||
          (syObj?.schoolYearName && imp.schoolYearName === syObj.schoolYearName);
        if (!matchSy) return false;
      }
      if (filterYearLevel !== "ALL" && imp.yearLevel !== filterYearLevel) return false;
      if (filterSemester !== "ALL" && imp.semester !== filterSemester) return false;
      if (filterSubject !== "ALL" && `${imp.subjectCode}|||${imp.subjectName}` !== filterSubject) return false;
      if (filterSection !== "ALL" && imp.section !== filterSection) return false;
      if (filterInstructor !== "ALL" && imp.instructorName !== filterInstructor) return false;
      if (filterStatus !== "ALL" && imp.statusNorm !== filterStatus) return false;

      if (q) {
        const hit =
          imp.subjectCode.toLowerCase().includes(q) ||
          imp.subjectName.toLowerCase().includes(q) ||
          imp.section.toLowerCase().includes(q) ||
          imp.instructorName.toLowerCase().includes(q) ||
          (imp.fileName || "").toLowerCase().includes(q) ||
          imp.semester.toLowerCase().includes(q) ||
          imp.schoolYearName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "subject") {
        const cmp = a.subjectName.localeCompare(b.subjectName, undefined, { sensitivity: "base" });
        if (cmp !== 0) return cmp;
      } else if (sortBy === "faculty") {
        const cmp = a.instructorName.localeCompare(b.instructorName, undefined, { sensitivity: "base" });
        if (cmp !== 0) return cmp;
      } else if (sortBy === "section") {
        const cmp = a.section.localeCompare(b.section, undefined, { sensitivity: "base" });
        if (cmp !== 0) return cmp;
      }
      return new Date(b.importedAt || 0).getTime() - new Date(a.importedAt || 0).getTime();
    });
  }, [
    enrichedImports,
    filterSyId,
    filterYearLevel,
    filterSemester,
    filterSubject,
    filterSection,
    filterInstructor,
    filterStatus,
    search,
    sortBy,
    schoolYears,
  ]);

  // Summary statistics respecting active filters
  const stats = useMemo(() => {
    const totalImports = filtered.length;
    const successfulImports = filtered.filter((i) => i.statusNorm === "successful").length;
    const failedImports = filtered.filter((i) => i.statusNorm === "failed").length;
    const totalStudentsImported = filtered.reduce(
      (sum, i) => sum + (i.statusNorm === "failed" ? 0 : i.studentsImportedCount),
      0
    );
    return { totalImports, successfulImports, failedImports, totalStudentsImported };
  }, [filtered]);

  const resetFilters = () => {
    setFilterSyId("ALL");
    setFilterYearLevel("ALL");
    setFilterSemester("ALL");
    setFilterSubject("ALL");
    setFilterSection("ALL");
    setFilterInstructor("ALL");
    setFilterStatus("ALL");
    setSearch("");
  };

  const handleExportCsv = () => {
    const headers = [
      "Date & Time",
      "Faculty / Instructor",
      "Subject Code",
      "Subject Title",
      "Year Level",
      "Semester",
      "Section",
      "School Year",
      "File Name",
      "Total Records",
      "Students Imported",
      "New Accounts",
      "Existing Enrolled",
      "Status",
    ];
    const rows = filtered.map((imp) => [
      imp.importedAt ? new Date(imp.importedAt).toLocaleString() : "—",
      imp.instructorName,
      imp.subjectCode,
      imp.subjectName,
      imp.yearLevel || "—",
      imp.semester,
      imp.section,
      imp.schoolYearName,
      imp.fileName || "class_list.xlsx",
      imp.totalRecords || 0,
      imp.studentsImportedCount,
      imp.createdCount || 0,
      imp.enrolledCount || 0,
      imp.statusNorm.toUpperCase(),
    ]);
    downloadCsv("smartlab-class-list-import-history.csv", headers, rows);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(14);
    doc.text("SMARTLAB — Class List Import History & Monitoring Report", 40, 40);
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(
      `Generated by: ${user?.name || "Admin"} (${user?.role || ""}) | Total Imports: ${stats.totalImports} | Successful: ${stats.successfulImports} | Failed: ${stats.failedImports} | Total Students: ${stats.totalStudentsImported} | ${new Date().toLocaleString()}`,
      40,
      58
    );

    const headers = [
      "Date & Time",
      "Faculty",
      "Code",
      "Subject Title",
      "Section",
      "Term / SY",
      "Imported",
      "New",
      "Status",
    ];
    const rows = filtered.map((imp) => [
      imp.importedAt ? new Date(imp.importedAt).toLocaleString() : "—",
      imp.instructorName,
      imp.subjectCode,
      imp.subjectName,
      imp.section,
      `${imp.semester} (${imp.schoolYearName})`,
      imp.studentsImportedCount,
      imp.createdCount || 0,
      imp.statusNorm.toUpperCase(),
    ]);

    autoTable(doc, {
      startY: 74,
      head: [headers],
      body: rows.length > 0 ? rows : [["No import records matched the selected filters."]],
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 58, 138] },
    });

    doc.save("smartlab-class-list-import-report.pdf");
  };

  const renderStatusBadge = (statusNorm) => {
    if (statusNorm === "failed") {
      return <span className="badge b-red">Failed</span>;
    }
    if (statusNorm === "pending") {
      return <span className="badge b-amber">Pending</span>;
    }
    return <span className="badge b-green">Successful</span>;
  };

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active={activeSidebarKey} onNav={handleNav} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={isStaffAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.INSTRUCTOR.DASHBOARD}
          onBack={() => handleNav("dashboard")}
        />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                Class List Import History <AppIcon name="history" size={24} style={{ color: "#2D5F9F" }} />
              </h1>
              <p>
                {isStaffAdmin
                  ? "Administrative monitoring and reporting of all faculty-submitted class list imports, enrollments, and import statuses."
                  : "Audit trail of your student roster imports, account generation batches, and subject enrollments."}
              </p>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
                <AppIcon name="download" size={15} /> Export CSV
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPdf}>
                <AppIcon name="fileText" size={15} /> Export PDF
              </button>
              {!isStaffAdmin && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleNav("import-classlist")}
                  style={{ background: "#0066cc", borderColor: "#0066cc" }}
                >
                  <AppIcon name="plus" size={15} /> Import New Class List
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Summary Statistics */}
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#eff6ff", color: "#1d4ed8" }}>
              <AppIcon name="history" size={20} />
            </div>
            <div>
              <div className="stat-v">{stats.totalImports}</div>
              <div className="stat-l">Total Imports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#ecfdf5", color: "#047857" }}>
              <AppIcon name="checkCircle" size={20} />
            </div>
            <div>
              <div className="stat-v">{stats.successfulImports}</div>
              <div className="stat-l">Successful Imports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#fef2f2", color: "#dc2626" }}>
              <AppIcon name="alert" size={20} />
            </div>
            <div>
              <div className="stat-v">{stats.failedImports}</div>
              <div className="stat-l">Failed Imports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-ic" style={{ background: "#f5f3ff", color: "#6d28d9" }}>
              <AppIcon name="users" size={20} />
            </div>
            <div>
              <div className="stat-v">{stats.totalStudentsImported}</div>
              <div className="stat-l">Total Students Imported</div>
            </div>
          </div>
        </div>

        {/* Multi-Filter & Alphabetical Organization Bar */}
        <div className="card mb20">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
              <AppIcon name="filter" size={15} /> Filter &amp; Sort Import Records
            </span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={resetFilters}>
              <AppIcon name="refresh" size={13} /> Reset Filters
            </button>
          </div>
          <div className="card-b" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">School Year</label>
                <select className="fc" value={filterSyId} onChange={(e) => handleSchoolYearSelect(e.target.value)}>
                  <option value="ALL">All School Years</option>
                  {schoolYears.map((sy) => (
                    <option key={sy.id} value={sy.id}>
                      {sy.schoolYearName} {sy.isActive ? "(Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Year Level</label>
                <select className="fc" value={filterYearLevel} onChange={(e) => setFilterYearLevel(e.target.value)}>
                  <option value="ALL">All Year Levels</option>
                  {YEAR_LEVELS.map((yl) => (
                    <option key={yl} value={yl}>{yl}</option>
                  ))}
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Semester</label>
                <select className="fc" value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)}>
                  <option value="ALL">All Semesters</option>
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>{sem}</option>
                  ))}
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Subject / Course (A–Z)</label>
                <select className="fc" value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
                  <option value="ALL">All Subjects</option>
                  {subjectOptions.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.title} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Section (A–Z)</label>
                <select className="fc" value={filterSection} onChange={(e) => setFilterSection(e.target.value)}>
                  <option value="ALL">All Sections</option>
                  {sectionOptions.map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>

              {isStaffAdmin && (
                <div className="fg" style={{ margin: 0 }}>
                  <label className="fl">Faculty / Instructor (A–Z)</label>
                  <select className="fc" value={filterInstructor} onChange={(e) => setFilterInstructor(e.target.value)}>
                    <option value="ALL">All Faculty</option>
                    {instructorOptions.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Import Status</label>
                <select className="fc" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="ALL">All Statuses</option>
                  <option value="successful">Successful</option>
                  <option value="failed">Failed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              <div className="fg" style={{ margin: 0 }}>
                <label className="fl">Sort Order</label>
                <select className="fc" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="newest">Newest First</option>
                  <option value="subject">Subject Title (A–Z)</option>
                  <option value="faculty">Faculty Name (A–Z)</option>
                  <option value="section">Section (A–Z)</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
              <AppIcon name="search" size={16} style={{ color: "#64748b" }} />
              <input
                className="fc"
                style={{ width: "100%", border: "none", outline: "none", background: "transparent", fontSize: ".92rem" }}
                placeholder="Search by faculty name, subject code, subject title, section, or file name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => setSearch("")}>
                  <AppIcon name="close" size={13} /> Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty" style={{ padding: "48px 20px" }}>
            <div className="ei"><AppIcon name="spreadsheet" size={40} strokeWidth={1.6} /></div>
            <h3>No Import Records Found</h3>
            <p style={{ color: "#64748b", maxWidth: 440, margin: "6px auto 16px" }}>
              {isStaffAdmin
                ? "No faculty class list imports matched the selected filters. Faculty-submitted imports will appear here automatically."
                : search
                ? "No import batches matched your search query."
                : "You have not imported any student class lists yet. Import a class list to automatically create student accounts."}
            </p>
            {!isStaffAdmin && (
              <button type="button" className="btn btn-primary" onClick={() => handleNav("import-classlist")}>
                Import Class List Now →
              </button>
            )}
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
                      <th>Date &amp; Time</th>
                      {isStaffAdmin && <th>Faculty / Instructor</th>}
                      <th>Subject</th>
                      <th>Section</th>
                      <th>Term / SY</th>
                      <th>Students Imported</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Details</th>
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
                          {isStaffAdmin && (
                            <td className="fw7">
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                                <AppIcon name="instructors" size={14} style={{ color: "#2D5F9F" }} /> {imp.instructorName}
                              </span>
                            </td>
                          )}
                          <td>
                            <div>
                              <span className="badge b-blue" style={{ marginRight: 6 }}>{imp.subjectCode}</span>
                              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{imp.subjectName}</span>
                            </div>
                            {imp.yearLevel && (
                              <div style={{ fontSize: "0.73rem", color: "#64748b", marginTop: 2 }}>{imp.yearLevel}</div>
                            )}
                          </td>
                          <td>
                            <span className="badge b-purple">{imp.section}</span>
                          </td>
                          <td>
                            <div style={{ fontSize: "0.82rem", color: "#334155" }}>{imp.semester}</div>
                            <div style={{ fontSize: "0.74rem", color: "#64748b" }}>AY {imp.schoolYearName}</div>
                          </td>
                          <td>
                            <strong>{imp.studentsImportedCount}</strong>{" "}
                            <span style={{ fontSize: "0.74rem", color: "#64748b" }}>
                              ({imp.createdCount || 0} new, {imp.enrolledCount || 0} existing)
                            </span>
                          </td>
                          <td>{renderStatusBadge(imp.statusNorm)}</td>
                          <td style={{ textAlign: "right" }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => setDetailModal(imp)}
                            >
                              <AppIcon name="eye" size={14} /> View
                            </button>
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

        {/* IMPORT DETAILS MODAL */}
        {detailModal && (
          <div className="modal-bg" onClick={() => setDetailModal(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Class List Import Details</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDetailModal(null)} aria-label="Close import details">×</button>
              </div>
              <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, color: "#1e293b" }}>
                    {detailModal.subjectCode} — {detailModal.subjectName}
                  </span>
                  {renderStatusBadge(detailModal.statusNorm)}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: "0.86rem", background: "#f8fafc", padding: 12, borderRadius: 8 }}>
                  <div><strong>Faculty:</strong> {detailModal.instructorName}</div>
                  <div><strong>Section:</strong> {detailModal.section}</div>
                  <div><strong>School Year:</strong> {detailModal.schoolYearName}</div>
                  <div><strong>Semester:</strong> {detailModal.semester}</div>
                  <div><strong>Year Level:</strong> {detailModal.yearLevel || "—"}</div>
                  <div><strong>File Name:</strong> {detailModal.fileName || "class_list.xlsx"}</div>
                  <div><strong>Imported At:</strong> {detailModal.importedAt ? new Date(detailModal.importedAt).toLocaleString() : "—"}</div>
                  <div><strong>Total Rows:</strong> {detailModal.totalRecords || 0}</div>
                  <div><strong>New Accounts:</strong> {detailModal.createdCount || 0}</div>
                  <div><strong>Existing Enrolled:</strong> {detailModal.enrolledCount || 0}</div>
                  <div><strong>Total Imported:</strong> {detailModal.studentsImportedCount}</div>
                  <div><strong>Invalid / Skipped:</strong> {detailModal.invalidCount || 0}</div>
                </div>
                {detailModal.errorMessage && (
                  <div className="alert al-err" style={{ margin: 0 }}>
                    <AppIcon name="alert" size={16} /> {detailModal.errorMessage}
                  </div>
                )}
              </div>
              <div className="modal-f">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDetailModal(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
