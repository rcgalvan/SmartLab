import { useState } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function AdminStudents({ user, setPage, sidebar }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterSection, setFilterSection] = useState("");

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

  const students = (DB.users || []).filter((u) => u.role === "student");
  const courses = [...new Set(students.map((s) => s.course).filter(Boolean))].sort();
  const sections = [...new Set(students.map((s) => s.section).filter(Boolean))].sort();

  const filtered = students.filter((s) => {
    if (filterCourse && s.course !== filterCourse) return false;
    if (filterSection && s.section !== filterSection) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name || s.fullName || "").toLowerCase().includes(q) ||
      (s.studentId || "").toLowerCase().includes(q) ||
      (s.email || "").toLowerCase().includes(q) ||
      (s.section || "").toLowerCase().includes(q) ||
      (s.course || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="students" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                Student Accounts Overview <AppIcon name="instructors" size={24} style={{ color: "#2D5F9F" }} />
              </h1>
              <p>View student accounts registered across the institution and generated through instructor class list imports.</p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <span className="badge b-blue" style={{ fontSize: "0.85rem", padding: "6px 14px" }}>
                Total Students: <strong>{students.length}</strong>
              </span>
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
                placeholder="Search by student name, ID, email, or section..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <select
                className="fc"
                style={{ fontSize: "0.85rem", padding: "6px 10px" }}
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
              >
                <option value="">All Programs / Courses</option>
                {courses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                className="fc"
                style={{ fontSize: "0.85rem", padding: "6px 10px" }}
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
              >
                <option value="">All Sections</option>
                {sections.map((sec) => (
                  <option key={sec} value={sec}>Section {sec}</option>
                ))}
              </select>

              {(search || filterCourse || filterSection) && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => {
                    setSearch("");
                    setFilterCourse("");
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

        {/* Students Table */}
        <div className="card">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Registered Students ({filtered.length})</h3>
          </div>
          <div className="card-b" style={{ padding: 0 }}>
            {filtered.length === 0 ? (
              <div className="empty" style={{ padding: 36 }}>
                <div className="ei"><AppIcon name="instructors" size={40} strokeWidth={1.6} /></div>
                <h3>No Students Found</h3>
                <p style={{ color: "#64748b" }}>
                  {search || filterCourse || filterSection
                    ? "No student records matched your current search filters."
                    : "No student accounts have been created yet."}
                </p>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Full Name</th>
                      <th>Email Address</th>
                      <th>Program & Year</th>
                      <th>Section</th>
                      <th>Created By</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s) => {
                      const isActive = s.isActive !== false && s.status !== "inactive";
                      return (
                        <tr key={s.id || s.uid}>
                          <td>
                            <strong>{s.studentId || "—"}</strong>
                          </td>
                          <td className="fw7">
                            {s.name || s.fullName}
                          </td>
                          <td style={{ fontSize: "0.82rem", color: "#475569" }}>
                            {s.email}
                          </td>
                          <td>
                            <span style={{ fontSize: "0.82rem" }}>
                              {s.course || "BSIT"} • {s.yearLevel || "1st Year"}
                            </span>
                          </td>
                          <td>
                            <span className="badge b-purple">{s.section || "A"}</span>
                          </td>
                          <td>
                            <span style={{ fontSize: "0.78rem", color: "#64748b", display: "inline-flex", alignItems: "center", gap: 4 }}>
                              {s.createdByName ? (<><AppIcon name="instructors" size={13} /> {s.createdByName}</>) : "System / Self"}
                            </span>
                          </td>
                          <td>
                            {s.mustChangePassword ? (
                              <span className="badge b-amber" style={{ fontSize: "0.72rem" }}>
                                1st Login Pending
                              </span>
                            ) : (
                              <span className={"badge " + (isActive ? "b-green" : "b-gray")} style={{ fontSize: "0.72rem" }}>
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            )}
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
      </main>
    </div>
  );
}
