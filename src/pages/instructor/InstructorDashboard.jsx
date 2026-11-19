import { useState, useEffect } from "react";
import {
  DB,
  getSchoolYears,
  getActiveSchoolYear,
  getSelectedSchoolYear,
  setSelectedSchoolYear,
  getFacultySubjects,
  subscribeDB,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import InstructorSubjects from "./InstructorSubjects";
import InstructorTopics from "./InstructorTopics";
import InstructorManuals from "../../components/InstructorManuals";
import InstructorSubmissions from "./InstructorSubmissions";
import ImportClassList from "./ImportClassList";
import ClassListHistory from "./ClassListHistory";
import InstructorStudents from "./InstructorStudents";
import GenerateQuestions from "./GenerateQuestions";
import ViewSubmission from "./ViewSubmission";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function InstructorDashboard({ user, page = "dashboard", setPage }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [selectedSyId, setSelectedSyId] = useState(() => getSelectedSchoolYear().id);

  const schoolYears = getSchoolYears();
  const currentSY = schoolYears.find((sy) => String(sy.id) === String(selectedSyId)) || getSelectedSchoolYear();

  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const handleSchoolYearChange = (newSY) => {
    setSelectedSyId(newSY.id);
    setSelectedSchoolYear(newSY.id);
    forceUpdate((n) => n + 1);
  };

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
      else if (target && target.startsWith("generate:")) router.navigate(ROUTES.INSTRUCTOR.GENERATE_QUESTIONS.replace(":topicId", target.split(":")[1]));
      else if (target && target.startsWith("view_sub:")) router.navigate(ROUTES.INSTRUCTOR.VIEW_SUBMISSION.replace(":subId", target.replace("view_sub:", "")));
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  // Only subjects assigned by Admin to this faculty member for the selected school year
  const mySubjects = getFacultySubjects(user.id, currentSY.id);
  const mySubjectIds = new Set(mySubjects.map((s) => String(s.id)));

  const myTopics = DB.topics.filter((t) => mySubjectIds.has(String(t.subjectId)));
  const myManuals = (DB.manuals || []).filter(
    (m) =>
      String(m.instructorId) === String(user.id) ||
      ((m.subjectCode || m.subject) &&
        mySubjects.some((s) => (m.subjectCode || m.subject).toLowerCase().includes(s.code.toLowerCase())))
  );
  const myStudents = [
    ...new Set(DB.enrollments.filter((e) => mySubjectIds.has(String(e.subjectId))).map((e) => e.studentId)),
  ];
  const mySubs = DB.submissions.filter(
    (s) => myTopics.some((t) => String(t.id) === String(s.topicId)) && s.status === "submitted"
  );

  const sidebarItems = [
    {
      label: null,
      items: [
        { key: "dashboard", icon: "🏠", label: "Dashboard" },
        { key: "subjects", icon: "📚", label: "My Subjects" },
        { key: "students", icon: "👥", label: "My Students" },
        { key: "topics", icon: "🔬", label: "Lab Topics" },
        { key: "manuals", icon: "📑", label: "Lab Manuals" },
      ],
    },
    {
      label: "Class Management",
      items: [
        { key: "import-classlist", icon: "📥", label: "Import Class List" },
        { key: "import-history", icon: "📜", label: "Import History" },
      ],
    },
    { label: "Reports", items: [{ key: "submissions", icon: "📋", label: "Submissions" }] },
  ];

  if (page === "subjects")
    return <InstructorSubjects user={user} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page === "students")
    return <InstructorStudents user={user} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page === "import-classlist")
    return <ImportClassList user={user} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page === "import-history")
    return <ClassListHistory user={user} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page === "topics")
    return <InstructorTopics user={user} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page === "manuals" || (page && page.startsWith("manual:")))
    return <InstructorManuals user={user} page={page} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page === "submissions")
    return <InstructorSubmissions user={user} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} onSchoolYearChange={handleSchoolYearChange} />;
  if (page && page.startsWith("generate:"))
    return <GenerateQuestions user={user} topicId={Number(page.split(":")[1])} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} />;
  if (page && page.startsWith("view_sub:"))
    return <ViewSubmission user={user} subId={page.replace("view_sub:", "")} setPage={handleNav} sidebar={sidebarItems} selectedSchoolYear={currentSY} />;

  const displayName = user?.name
    ? user.name.replace(/^(Dr|Prof|Engr|Mr|Ms|Mrs)\.?\s+/i, "").split(" ")[0]
    : "Instructor";

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="dashboard" onNav={handleNav} />
      <main className="main fade-in">
        {/* Header with School Year Filter at Top */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Good day, {displayName}! 👋</h1>
            <p>Welcome to your SmartLab faculty portal. Managing classes for <strong>{currentSY.schoolYearName}</strong>.</p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              className="btn btn-primary"
              onClick={() => handleNav("import-classlist")}
              style={{ background: "#0066cc", borderColor: "#0066cc", borderRadius: 999, fontWeight: 700, padding: "8px 18px" }}
            >
              📥 Import Class List
            </button>
            <SchoolYearFilter
              selectedYearId={selectedSyId}
              onChange={handleSchoolYearChange}
              showManageButton={false}
            />
          </div>
        </div>

        {/* Stat Grid */}
        <div className="stat-grid">
          {[
            ["📚", "si-blue", mySubjects.length, `Assigned Subjects`],
            ["🔬", "si-green", myTopics.length, "Lab Topics"],
            ["📑", "si-purple", myManuals.length, "Lab Manuals"],
            ["🎓", "si-sky", myStudents.length, "Students Enrolled"],
            ["📋", "si-amber", mySubs.length, "Pending Submissions"],
          ].map(([ic, cls, v, l]) => (
            <div
              key={l}
              className="stat-card"
              onClick={l === "Lab Manuals" ? () => handleNav("manuals") : undefined}
              style={{ cursor: l === "Lab Manuals" ? "pointer" : "default" }}
            >
              <div className={"stat-icon " + cls}>{ic}</div>
              <div>
                <div className="sv">{v}</div>
                <div className="sl">{l}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Assigned Subjects in Selected School Year */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>
              Assigned Subjects ({currentSY.schoolYearName})
            </h3>
            {mySubjects.length > 0 && (
              <button className="btn btn-outline btn-sm" onClick={() => handleNav("subjects")}>
                View All Subjects →
              </button>
            )}
          </div>
          <div className="card-b" style={{ padding: mySubjects.length === 0 ? 32 : 0 }}>
            {mySubjects.length === 0 ? (
              <div className="empty" style={{ padding: "20px 0" }}>
                <div className="ei">📚</div>
                <h3 style={{ color: "#003366", marginBottom: 6 }}>No subjects assigned for {currentSY.schoolYearName}</h3>
                <p style={{ maxWidth: 460, margin: "0 auto", color: "#64748b" }}>
                  The Administrator assigns subjects to faculty members per academic year. Please contact your academic administrator to assign your teaching subjects.
                </p>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject Name</th>
                      <th>Units</th>
                      <th>Students</th>
                      <th>Topics</th>
                      <th>Access Code</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySubjects.map((s) => {
                      const tCount = DB.topics.filter((t) => String(t.subjectId) === String(s.id)).length;
                      const eCount = DB.enrollments.filter((e) => String(e.subjectId) === String(s.id)).length;
                      return (
                        <tr key={s.id}>
                          <td><span className="badge b-blue" style={{ fontWeight: 800 }}>{s.code}</span></td>
                          <td className="fw7">{s.name}</td>
                          <td>{s.credit || "3 Units"}</td>
                          <td>{eCount}</td>
                          <td>{tCount}</td>
                          <td>
                            <span className="code-pill" style={{ fontSize: ".75rem", padding: "4px 9px" }}>
                              {s.accessCode || "—"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div className="fac gap8" style={{ justifyContent: "flex-end" }}>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleNav("topics")}
                                style={{ fontSize: "0.78rem" }}
                              >
                                Lab Topics
                              </button>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => handleNav("manuals")}
                                style={{ fontSize: "0.78rem" }}
                              >
                                Manuals
                              </button>
                            </div>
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

        {/* Recent Lab Topics */}
        <div className="card">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Recent Lab Topics ({currentSY.schoolYearName})</h3>
            {mySubjects.length > 0 && (
              <button className="btn btn-primary btn-sm" onClick={() => handleNav("topics")}>
                + New Topic
              </button>
            )}
          </div>
          <div className="card-b" style={{ padding: 0 }}>
            {myTopics.length === 0 ? (
              <div className="empty">
                <div className="ei">🔬</div>
                <h3>No lab topics yet</h3>
                <p>Create your first lab topic for your assigned subjects.</p>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Topic</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Questions</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myTopics.slice(0, 5).map((t) => {
                      const sub = mySubjects.find((s) => String(s.id) === String(t.subjectId));
                      const qCount = DB.questions.filter((q) => String(q.topicId) === String(t.id)).length;
                      return (
                        <tr key={t.id}>
                          <td>
                            <div className="fw7" style={{ color: "var(--t0)" }}>{t.title}</div>
                            <div className="txs tm">{t.createdAt}</div>
                          </td>
                          <td><span className="badge b-blue">{sub ? sub.code : "Subject"}</span></td>
                          <td>
                            <span className={"badge " + (t.status === "published" ? "b-green" : "b-gray")}>
                              {t.status === "published" ? "● Published" : "○ Draft"}
                            </span>
                          </td>
                          <td>
                            <span className="fw7">{qCount}</span> <span className="tm txs">questions</span>
                          </td>
                          <td>
                            <div className="fac gap8">
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleNav("generate:" + t.id)}
                              >
                                🤖 Generate
                              </button>
                            </div>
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
