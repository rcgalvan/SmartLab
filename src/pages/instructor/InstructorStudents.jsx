import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  getSchoolYears,
  getActiveSchoolYear,
  getSelectedSchoolYear,
  setSelectedSchoolYear,
  getFacultySubjects,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function InstructorStudents({ user, setPage, sidebar, selectedSchoolYear, onSchoolYearChange }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [filterSection, setFilterSection] = useState("");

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

  const mySubjects = getFacultySubjects(user.id, currentSY.id);
  const mySubjectIds = new Set(mySubjects.map((s) => String(s.id)));

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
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
  };

  // Find all enrollments belonging to this instructor's subjects
  const enrollments = (DB.enrollments || []).filter((e) => mySubjectIds.has(String(e.subjectId)));

  // Combine enrollment info with user profile
  const studentsList = enrollments.map((e) => {
    const studentUser = (DB.users || []).find((u) => String(u.id) === String(e.studentId) || String(u.uid) === String(e.studentId)) || {};
    const sub = mySubjects.find((s) => String(s.id) === String(e.subjectId)) || {};

    return {
      enrollmentId: e.id,
      studentId: studentUser.studentId || e.studentNumber || "—",
      name: studentUser.name || studentUser.fullName || e.studentName || "Student",
      email: studentUser.email || "—",
      course: studentUser.course || "BSIT",
      yearLevel: studentUser.yearLevel || "3rd Year",
      section: e.section || studentUser.section || "A",
      subjectCode: sub.code || e.subjectCode || "—",
      subjectName: sub.name || e.subjectName || "—",
      mustChangePassword: Boolean(studentUser.mustChangePassword),
      status: studentUser.accountStatus || studentUser.status || "active",
      enrolledAt: e.enrolledAt,
    };
  });

  const availableSections = [...new Set(studentsList.map((s) => s.section).filter(Boolean))].sort();

  const filtered = studentsList.filter((s) => {
    if (filterSubject && s.subjectCode !== filterSubject) return false;
    if (filterSection && s.section !== filterSection) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.studentId.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q)
    );
  });

  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="students" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.INSTRUCTOR.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>My Students <AppIcon name="students" size={24} style={{ color: "#2D5F9F" }} /></h1>
              <p>Roster of students enrolled in your assigned subjects for <strong>{currentSY.schoolYearName}</strong>.</p>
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
                + Import Class List
              </button>
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "14px 18px", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 8 }}>
              <AppIcon name="search" size={16} style={{ color: "#64748b" }} />
              <input
                className="fc"
                style={{ width: "100%", border: "none", outline: "none", background: "transparent", fontSize: ".92rem" }}
                placeholder="Search by student name, ID, or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <select
                className="fc"
                style={{ fontSize: "0.85rem", padding: "6px 10px" }}
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
              >
                <option value="">All Subjects ({mySubjects.length})</option>
                {mySubjects.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.code}
                  </option>
                ))}
              </select>

              <select
                className="fc"
                style={{ fontSize: "0.85rem", padding: "6px 10px" }}
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
              >
                <option value="">All Sections</option>
                {availableSections.map((sec) => (
                  <option key={sec} value={sec}>
                    Section {sec}
                  </option>
                ))}
              </select>

              {(search || filterSubject || filterSection) && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => {
                    setSearch("");
                    setFilterSubject("");
                    setFilterSection("");
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <AppIcon name="close" size={13} /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty" style={{ padding: "48px 20px" }}>
            <div className="ei"><AppIcon name="instructors" size={40} strokeWidth={1.6} /></div>
            <h3>No Students Found</h3>
            <p style={{ color: "#64748b", maxWidth: 420, margin: "6px auto 16px" }}>
              {search || filterSubject || filterSection
                ? "No enrolled students matched your filters."
                : "No students are currently enrolled in your classes. Import a class list to add students."}
            </p>
            <button className="btn btn-primary" onClick={() => handleNav("import-classlist")}>
              Import Class List Now →
            </button>
          </div>
        ) : (
          <div className="card">
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Enrolled Students ({filtered.length})</h3>
            </div>
            <div className="card-b" style={{ padding: 0 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Course & Year</th>
                      <th>Section</th>
                      <th>Subject</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, idx) => (
                      <tr key={s.enrollmentId || idx}>
                        <td>
                          <strong>{s.studentId}</strong>
                        </td>
                        <td className="fw7">{s.name}</td>
                        <td style={{ fontSize: "0.82rem", color: "#475569" }}>{s.email}</td>
                        <td>
                          <span style={{ fontSize: "0.82rem" }}>
                            {s.course} • {s.yearLevel}
                          </span>
                        </td>
                        <td>
                          <span className="badge b-purple">{s.section}</span>
                        </td>
                        <td>
                          <span className="badge b-blue" title={s.subjectName}>
                            {s.subjectCode}
                          </span>
                        </td>
                        <td>
                          {s.mustChangePassword ? (
                            <span className="badge b-amber" style={{ fontSize: "0.72rem" }}>
                              First Login Pending
                            </span>
                          ) : (
                            <span className="badge b-green" style={{ fontSize: "0.72rem" }}>
                              Active
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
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
