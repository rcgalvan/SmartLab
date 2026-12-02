import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  getActiveSchoolYear,
  getSchoolYears,
  getAssignedFaculty,
  subscribeDB,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import AdminSubjects from "./AdminSubjects";
import AdminTopics from "./AdminTopics";
import AdminInstructors from "./AdminInstructors";
import AdminStudents from "./AdminStudents";
import ClassListHistory from "../instructor/ClassListHistory";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import SchoolYearManagerModal from "../../components/admin/SchoolYearManagerModal";
import AddSubjectModal from "../../components/admin/AddSubjectModal";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export { ADMIN_SIDEBAR_ITEMS };

export default function AdminDashboard({ user, page = "dashboard", setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [selectedSyId, setSelectedSyId] = useState(() => getActiveSchoolYear().id);
  const [showSyModal, setShowSyModal] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [msg, setMsg] = useState("");

  const activeSY = getActiveSchoolYear();
  const schoolYears = getSchoolYears();
  const currentSY = schoolYears.find((sy) => String(sy.id) === String(selectedSyId)) || activeSY;

  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const subjectsList = (DB.subjects || []).filter(
    (s) => !s.schoolYearId || !currentSY?.id || String(s.schoolYearId) === String(currentSY.id)
  );
  const totalSubjects = subjectsList.length;
  const assignedCount = subjectsList.filter((s) => Boolean(getAssignedFaculty(s.id, currentSY.id))).length;
  const unassignedCount = totalSubjects - assignedCount;
  const instructors = (DB.users || []).filter((u) => u.role === "instructor").length;
  const totalTopics = (DB.topics || []).length;
  const publishedTopics = (DB.topics || []).filter((t) => t.status === "published").length;

  const totalStudents = (DB.users || []).filter((u) => u.role === "student").length;
  const totalImports = (DB.classListImports || []).length;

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

  const sidebarItems = sidebar || ADMIN_SIDEBAR_ITEMS;

  if (page === "instructors") return <AdminInstructors user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "students") return <AdminStudents user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "imports") return <ClassListHistory user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "subjects") return <AdminSubjects user={user} setPage={handleNav} sidebar={sidebarItems} />;
  if (page === "topics") return <AdminTopics user={user} setPage={handleNav} sidebar={sidebarItems} />;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="dashboard" onNav={handleNav} />
      <main className="main fade-in">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              Admin Panel <AppIcon name="shield" size={24} strokeWidth={2} style={{ color: "#2D5F9F" }} />
            </h1>
            <p>Academic year oversight, subject faculty assignments, and lab content management.</p>
          </div>

          <SchoolYearFilter
            selectedYearId={selectedSyId}
            onChange={(sy) => {
              setSelectedSyId(sy.id);
              forceUpdate((n) => n + 1);
            }}
            showManageButton={true}
            onManage={() => setShowSyModal(false || true)}
          />
        </div>

        {/* Active Academic Year Banner */}
        <div
          style={{
            background: "linear-gradient(135deg, #10213F 0%, #1C335C 100%)",
            color: "#ffffff",
            borderRadius: 14,
            padding: "18px 24px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            boxShadow: "0 4px 14px rgba(16, 33, 63, 0.15)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "#fdb813" }}>
                Active School Year
              </span>
              <span className="badge" style={{ background: "#fdb813", color: "#10213F", fontSize: "0.68rem", fontWeight: 800 }}>
                SYSTEM DEFAULT
              </span>
            </div>
            <div style={{ fontSize: "1.6rem", fontWeight: 800, letterSpacing: "-0.01em" }}>
              Academic Year {activeSY?.schoolYearName || "2026–2027"}
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.84rem", color: "#cbd5e1" }}>
              Viewing assignments and content filtered for: <strong style={{ color: "#ffffff" }}>{currentSY?.schoolYearName}</strong>
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <button
              onClick={() => setShowAddSubject(true)}
              className="btn btn-primary"
              style={{ background: "#2D5F9F", borderColor: "#2D5F9F", color: "#ffffff", fontWeight: 800, padding: "10px 18px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <AppIcon name="plus" size={16} strokeWidth={2.2} /> Add Subject <AppIcon name="arrowRight" size={15} />
            </button>
            <button
              onClick={() => handleNav("instructors")}
              className="btn btn-outline"
              style={{ background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.3)", color: "#ffffff", padding: "10px 18px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <AppIcon name="instructors" size={16} /> Manage Faculty <AppIcon name="arrowRight" size={15} />
            </button>
            <button
              onClick={() => handleNav("subjects")}
              className="btn btn-primary"
              style={{ background: "#2D5F9F", borderColor: "#2D5F9F", padding: "10px 18px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              Assign Faculty <AppIcon name="arrowRight" size={15} />
            </button>
            <button
              onClick={() => setShowSyModal(true)}
              className="btn btn-outline"
              style={{ background: "rgba(255,255,255,0.1)", color: "#ffffff", borderColor: "rgba(255,255,255,0.4)", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <AppIcon name="settings" size={15} /> School Years
            </button>
          </div>
        </div>

        {msg && <div className="alert al-ok" style={{ marginBottom: 16 }}><AppIcon name="checkCircle" size={16} /> {msg}</div>}

        {/* Stat Cards */}
        <div className="stat-grid">
          {[
            ["instructors", "si-green", instructors, "Registered Faculty", "instructors"],
            ["students", "si-sky", totalStudents, "Total Students", "students"],
            ["subjects", "si-blue", totalSubjects, "Total Subjects", "subjects"],
            ["imports", "si-purple", totalImports, "Class List Imports", "imports"],
            ["topics", "si-amber", publishedTopics, "Published Topics", "topics"],
          ].map(([iconName, cls, v, l, navKey]) => (
            <div
              key={l}
              className="stat-card"
              onClick={() => handleNav(navKey)}
              style={{ cursor: "pointer" }}
            >
              <div className={"stat-icon " + cls}>
                <AppIcon name={iconName} size={22} strokeWidth={1.9} />
              </div>
              <div>
                <div className="sv">{v}</div>
                <div className="sl">{l}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Subjects & Assignment Overview */}
        <div className="card">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <h3 style={{ margin: 0 }}>
              Subject Assignments ({currentSY?.schoolYearName})
            </h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddSubject(true)}
                style={{ background: "#2D5F9F", borderColor: "#2D5F9F", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
              >
                <AppIcon name="plus" size={14} strokeWidth={2.2} /> Add Subject
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => handleNav("subjects")}>
                All Subject Assignments →
              </button>
            </div>
          </div>
          <div className="card-b" style={{ padding: 0 }}>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Subject</th>
                    <th>Assigned Faculty</th>
                    <th>School Year</th>
                    <th>Topics</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectsList.slice(0, 8).map((s) => {
                    const faculty = getAssignedFaculty(s.id, currentSY.id);
                    const tCount = (DB.topics || []).filter((t) => String(t.subjectId) === String(s.id)).length;
                    return (
                      <tr key={s.id}>
                        <td><span className="badge b-blue">{s.code}</span></td>
                        <td className="fw7">{s.name}</td>
                        <td>
                          {faculty ? (
                            <span style={{ fontWeight: 700, color: "#1e3a8a", display: "inline-flex", alignItems: "center", gap: 5 }}>
                              <AppIcon name="instructors" size={14} /> {faculty.name || faculty.fullName}
                            </span>
                          ) : (
                            <span className="badge b-amber">Unassigned</span>
                          )}
                        </td>
                        <td>
                          <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
                            {currentSY.schoolYearName}
                          </span>
                        </td>
                        <td>{tCount}</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleNav("subjects")}
                            style={{ fontSize: "0.78rem" }}
                          >
                            {faculty ? "Manage" : "Assign Faculty"}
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

        {/* School Year Manager Modal */}
        <SchoolYearManagerModal
          open={showSyModal}
          user={user}
          onClose={() => setShowSyModal(false)}
          onUpdated={() => forceUpdate((n) => n + 1)}
        />

        {/* Add Subject & Assign Faculty Modal */}
        <AddSubjectModal
          open={showAddSubject}
          user={user}
          defaultSchoolYearId={selectedSyId}
          onClose={() => setShowAddSubject(false)}
          onAdded={({ subject, assignment }) => {
            setMsg(
              assignment
                ? `Subject "${subject.name}" (${subject.code}) created and assigned successfully!`
                : `Subject "${subject.name}" (${subject.code}) created successfully!`
            );
            forceUpdate((n) => n + 1);
            setTimeout(() => setMsg(""), 6000);
          }}
        />
      </main>
    </div>
  );
}
