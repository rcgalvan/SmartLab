import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  flush,
  getActiveSchoolYear,
  getSchoolYears,
  getAssignedFaculty,
  getSubjectAssignments,
  subscribeDB,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import StudentManualsView from "../../components/StudentManualsView";
import LabActivity from "./LabActivity";
import StudentSubjectView from "./StudentSubjectView";
import StudentActivities from "./StudentActivities";
import StudentResults from "./StudentResults";
import StudentEnroll from "./StudentEnroll";
import ForcePasswordChangeModal from "../../components/auth/ForcePasswordChangeModal";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { getPhaseStatus } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export const STUDENT_SIDEBAR_ITEMS = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "", label: "Dashboard" },
      { key: "subjects", icon: "", label: "Subjects" },
      { key: "manuals", icon: "", label: "Lab Manuals" },
      { key: "activities", icon: "", label: "Activities" },
      { key: "enroll", icon: "", label: "Join Subject" },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "results", icon: "", label: "My Results" },
      { key: "logout", icon: "", label: "Logout" },
    ],
  },
];

export default function StudentDashboard({ user, page = "dashboard", setPage }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [quickCode, setQuickCode] = useState("");
  const [quickMsg, setQuickMsg] = useState(null);
  const [mustChangePw, setMustChangePw] = useState(() => Boolean(user?.mustChangePassword));
  const [subjectSearch, setSubjectSearch] = useState("");
  const [subjectInstructorFilter, setSubjectInstructorFilter] = useState("all");
  const [subjectYearFilter, setSubjectYearFilter] = useState("all");
  const [subjectPage, setSubjectPage] = useState(1);
  const SUBJECTS_PER_PAGE = 10;

  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const activeSY = getActiveSchoolYear();
  const currentSY = activeSY;

  // Robust ID comparison matching string or number, with fallback to authoritative curriculum subjects
  const allSubjects = (DB.subjects || []).filter(
    (s) => !s.schoolYearId || !currentSY?.id || String(s.schoolYearId) === String(currentSY.id)
  );
  const enrolled = (DB.enrollments || []).filter((e) => String(e.studentId) === String(user.id));
  // All 8 curriculum subjects are automatically enrolled system-wide for students
  const mySubjects = allSubjects;
  const filteredMySubjects = mySubjects.filter((sub) => {
    const q = subjectSearch.trim().toLowerCase();
    const fac = getAssignedFaculty(sub.id, currentSY?.id);
    const facName = fac?.name || "";
    if (subjectInstructorFilter === "assigned" && !facName) return false;
    if (subjectInstructorFilter === "unassigned" && facName) return false;
    if (subjectYearFilter !== "all") {
      const yl = String(sub.yearLevel || sub.year || "").toLowerCase();
      if (!yl.includes(subjectYearFilter.toLowerCase())) return false;
    }
    if (q) {
      const hay = `${sub.code || ""} ${sub.title || ""} ${sub.name || ""} ${facName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalSubjectPages = Math.max(1, Math.ceil(filteredMySubjects.length / SUBJECTS_PER_PAGE));
  const safeSubjectPage = Math.min(subjectPage, totalSubjectPages);
  const subjectStartIdx = (safeSubjectPage - 1) * SUBJECTS_PER_PAGE;
  const paginatedSubjects = filteredMySubjects.slice(subjectStartIdx, subjectStartIdx + SUBJECTS_PER_PAGE);

  useEffect(() => {
    setSubjectPage(1);
  }, [subjectSearch, subjectInstructorFilter, subjectYearFilter]);
  const availableSubjects = allSubjects.filter((s) => !enrolled.some((e) => String(e.subjectId) === String(s.id)));

  // Filter only published topics for enrolled subjects in read-only access
  const myTopics = (DB.topics || []).filter(
    (t) => mySubjects.some((s) => String(s.id) === String(t.subjectId)) && t.status === "published"
  );
  const mySubs = (DB.submissions || []).filter(
    (s) =>
      String(s.studentId) === String(user.id) &&
      (s.status === "submitted" || s.status === "graded" || s.status === "under_review" || s.status === "returned")
  );

  const pendingCount = myTopics.reduce((acc, topic) => {
    return (
      acc +
      ["prelab", "inlab", "postlab"].filter((p) => {
        const s = getPhaseStatus(user.id, topic.id, p);
        return s !== "submitted" && s !== "graded" && s !== "under_review";
      }).length
    );
  }, 0);

  const handleQuickEnroll = (e) => {
    e.preventDefault();
    const trimmed = quickCode.trim().toUpperCase();
    const target = allSubjects.find((s) => String(s.accessCode).trim().toUpperCase() === trimmed || String(s.courseCode || s.code).trim().toUpperCase() === trimmed);
    if (!target) {
      setQuickMsg({ type: "err", text: "That access code does not match any subject. Please verify with your instructor." });
      return;
    }
    if ((DB.enrollments || []).some((en) => String(en.studentId) === String(user.id) && String(en.subjectId) === String(target.id))) {
      setQuickMsg({ type: "err", text: `You are already enrolled in ${target.code}.` });
      return;
    }
    if (!DB.enrollments) DB.enrollments = [];
    DB.enrollments.push({ studentId: user.id, subjectId: target.id });
    flush();
    setQuickMsg({ type: "ok", text: `Successfully enrolled in ${target.code} — ${target.name}!` });
    setQuickCode("");
    forceUpdate((n) => n + 1);
  };

  // Subpage dispatching
  if (page === "manuals")
    return <StudentManualsView user={user} setPage={setPage} sidebar={STUDENT_SIDEBAR_ITEMS} selectedSchoolYear={currentSY} />;
  if (page && page.startsWith("lab:")) {
    const parts = page.split(":");
    return (
      <LabActivity
        user={user}
        topicId={isNaN(Number(parts[1])) ? parts[1] : Number(parts[1])}
        initialPhase={parts[2] || "prelab"}
        setPage={setPage}
        sidebar={STUDENT_SIDEBAR_ITEMS}
      />
    );
  }
  if (page && page.startsWith("subject:")) {
    const parts = page.split(":");
    return (
      <StudentSubjectView
        user={user}
        subjectId={isNaN(Number(parts[1])) ? parts[1] : Number(parts[1])}
        setPage={setPage}
        sidebar={STUDENT_SIDEBAR_ITEMS}
      />
    );
  }
  if (page === "activities")
    return <StudentActivities user={user} setPage={setPage} sidebar={STUDENT_SIDEBAR_ITEMS} myTopics={myTopics} />;
  if (page === "results")
    return <StudentResults user={user} setPage={setPage} sidebar={STUDENT_SIDEBAR_ITEMS} />;
  if (page === "enroll")
    return <StudentEnroll user={user} setPage={setPage} sidebar={STUDENT_SIDEBAR_ITEMS} />;

  const isSubjectsView = page === "subjects";

  return (
    <div className="layout">
      {mustChangePw && (
        <ForcePasswordChangeModal
          user={user}
          onPasswordChanged={() => {
            setMustChangePw(false);
            if (user) user.mustChangePassword = false;
            forceUpdate((n) => n + 1);
          }}
        />
      )}
      <Sidebar items={STUDENT_SIDEBAR_ITEMS} active={isSubjectsView ? "subjects" : "dashboard"} onNav={setPage} />
      <main className="main fade-in">
        {isSubjectsView && (
          <BackButton label="Back to Dashboard" fallback={ROUTES.STUDENT.DASHBOARD} onBack={() => setPage("dashboard")} />
        )}

        {/* Top Header with School Year Filter */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {isSubjectsView ? (
                <>Subjects Catalog <AppIcon name="subjects" size={24} style={{ color: "#2D5F9F" }} /></>
              ) : (
                <>Welcome, {user.name.split(" ")[0]}! <AppIcon name="instructors" size={24} style={{ color: "#2D5F9F" }} /></>
              )}
            </h1>
            <p>
              {isSubjectsView
                ? `Explore CICT curriculum subjects and join classes for ${currentSY.schoolYearName}.`
                : `Your enrolled subjects, published lab manuals, and hands-on activities for ${currentSY.schoolYearName}.`}
            </p>
          </div>

          <SchoolYearFilter />
        </div>

        {quickMsg && (
          <div className={"alert mb20 " + (quickMsg.type === "ok" ? "al-ok" : "al-err")}>
            <AppIcon name={quickMsg.type === "ok" ? "checkCircle" : "alert"} size={16} /> {quickMsg.text}
          </div>
        )}

        {!isSubjectsView && (
          <div className="stat-grid">
            {[
              ["subjects", "si-blue", mySubjects.length, "Enrolled Subjects"],
              ["enroll", "si-purple", availableSubjects.length, "Available to Join"],
              ["topics", "si-green", myTopics.length, "Published Topics"],
              ["checkCircle", "si-sky", mySubs.length, "Completed Labs"],
              ["pending", "si-amber", pendingCount, "Pending Tasks"],
            ].map(([iconName, cls, v, l]) => (
              <div key={l} className="stat-card">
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
        )}

        {/* SECTION 1: ENROLLED SUBJECTS */}
        <div className="fb mb16" style={{ alignItems: "center" }}>
          <div>
            <h2 style={{ fontSize: "1.2rem", margin: 0 }}>
              My Enrolled Subjects ({filteredMySubjects.length}{filteredMySubjects.length !== mySubjects.length ? ` of ${mySubjects.length}` : ""})
            </h2>
            <p className="txs tm" style={{ margin: "4px 0 0" }}>
              Active courses for academic year <strong>{currentSY.schoolYearName}</strong>.
            </p>
          </div>
          {mySubjects.length > 0 && !isSubjectsView && (
            <button className="btn btn-ghost btn-sm" onClick={() => setPage("subjects")}>
              View All Subjects →
            </button>
          )}
        </div>

        {mySubjects.length > 0 && (
          <>
            <div className="fac gap7 mb12" style={{ flexWrap: "wrap" }}>
              {[
                { val: "all", label: "All Years" },
                { val: "1", label: "1st Year" },
                { val: "2", label: "2nd Year" },
                { val: "3", label: "3rd Year" },
                { val: "4", label: "4th Year" },
              ].map((yr) => (
                <button
                  key={yr.val}
                  type="button"
                  className={`btn btn-sm ${subjectYearFilter === yr.val ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setSubjectYearFilter(yr.val)}
                >
                  {yr.label}
                </button>
              ))}
            </div>

            <div className="card mb16">
              <div className="card-b" style={{ padding: "12px 16px" }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <input
                    type="text"
                    className="fc"
                    style={{ flex: "1 1 240px", minWidth: 180 }}
                    placeholder="Search subject code, title, or instructor..."
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                  />
                  <select
                    className="fc"
                    style={{ width: 170 }}
                    value={subjectYearFilter}
                    onChange={(e) => setSubjectYearFilter(e.target.value)}
                  >
                    <option value="all">All Year Levels</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                  <select
                    className="fc"
                    style={{ width: 180 }}
                    value={subjectInstructorFilter}
                    onChange={(e) => setSubjectInstructorFilter(e.target.value)}
                  >
                    <option value="all">All Instructors</option>
                    <option value="assigned">Assigned Only</option>
                    <option value="unassigned">Unassigned Only</option>
                  </select>
                  {(subjectSearch || subjectYearFilter !== "all" || subjectInstructorFilter !== "all") && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setSubjectSearch("");
                        setSubjectYearFilter("all");
                        setSubjectInstructorFilter("all");
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {mySubjects.length === 0 ? (
          <div className="card mb24" style={{ padding: "28px 20px", textAlign: "center", background: "#EFF6FF", border: "1px dashed #93C5FD", borderRadius: 14 }}>
            <div style={{ marginBottom: 8 }}><AppIcon name="key" size={32} style={{ color: "#2D5F9F" }} /></div>
            <h3 style={{ fontSize: "1.1rem", marginBottom: 6, color: "#1e3a8a" }}>
              You haven't enrolled in any subjects for {currentSY.schoolYearName} yet
            </h3>
            <p className="txs tm" style={{ maxWidth: 480, margin: "0 auto 16px" }}>
              Enter an access code provided by your instructor below to enroll instantly in your laboratory class.
            </p>
            <form onSubmit={handleQuickEnroll} style={{ display: "inline-flex", gap: 8, maxWidth: 360, width: "100%" }}>
              <input
                className="fc code-pill"
                style={{ textAlign: "center", textTransform: "uppercase" }}
                placeholder="Enter Access Code"
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" style={{ whiteSpace: "nowrap" }}>
                Enroll
              </button>
            </form>
          </div>
        ) : filteredMySubjects.length === 0 ? (
          <div className="card mb24" style={{ padding: "28px 20px", textAlign: "center" }}>
            <h3 style={{ margin: "0 0 6px" }}>No matching subjects</h3>
            <p className="txs tm" style={{ margin: 0 }}>Try adjusting your search or filter selections.</p>
          </div>
        ) : (
          <>
            <div className="lab-grid mb20">
              {paginatedSubjects.map((sub) => {
              const faculty = getAssignedFaculty(sub.id, currentSY.id);
              const subTopics = DB.topics.filter(
                (t) => String(t.subjectId) === String(sub.id) && t.status === "published"
              );
              const phases = ["prelab", "inlab", "postlab"];
              let totalPhases = subTopics.length * 3;
              let donePhases = 0;
              subTopics.forEach((t) => {
                phases.forEach((p) => {
                  const s = getPhaseStatus(user.id, t.id, p);
                  if (s === "submitted" || s === "graded") donePhases++;
                });
              });
              const pct = totalPhases > 0 ? Math.round((donePhases / totalPhases) * 100) : 0;

              return (
                <div key={sub.id} className="lab-card" onClick={() => setPage("subject:" + sub.id)}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span className="badge b-blue">{sub.code}</span>
                        <span className="badge b-green" style={{ fontSize: "0.68rem", display: "inline-flex", alignItems: "center", gap: 3 }}><AppIcon name="check" size={11} /> Enrolled</span>
                      </div>
                      <span className="badge b-purple" style={{ fontSize: "0.68rem" }}>
                        {currentSY.schoolYearName}
                      </span>
                    </div>

                    <h3 style={{ marginTop: 8, fontSize: "1.08rem" }}>
                      {sub.code === sub.name || !sub.name ? sub.code : `${sub.code} — ${sub.name}`}
                    </h3>

                    {/* Assigned Professor Display */}
                    <div style={{ marginTop: 6, fontSize: "0.82rem", color: "#1e40af", display: "flex", alignItems: "center", gap: 5 }}>
                      <AppIcon name="instructors" size={14} />
                      {faculty ? (
                        <strong>Instructor: {faculty.name || faculty.fullName}</strong>
                      ) : (
                        <span style={{ color: "#b45309" }}>Instructor: Unassigned</span>
                      )}
                    </div>

                    {sub.description && (
                      <p style={{ marginTop: 6, fontSize: ".82rem", color: "var(--t2)", lineHeight: 1.5 }}>
                        {(sub.description || "").slice(0, 95)}...
                      </p>
                    )}
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <div className="txs tl mb4">
                      <strong>{subTopics.length}</strong> Published Lab Activities
                    </div>
                    <div className="fb mb6">
                      <span className="txs tl fw6">Overall Progress</span>
                      <span className="txs fw7 tp">{donePhases}/{totalPhases} phases</span>
                    </div>
                    <div className="prog">
                      <div className={"prog-f" + (pct === 100 ? " g" : "")} style={{ width: pct + "%" }} />
                    </div>
                  </div>

                  <div className="lc-meta" style={{ marginTop: 12 }}>
                    <button
                      className="btn btn-outline btn-sm btn-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPage("subject:" + sub.id);
                      }}
                    >
                      Open Subject Lab Activities →
                    </button>
                  </div>
                </div>
              );
            })}
            </div>

            {filteredMySubjects.length > SUBJECTS_PER_PAGE && (
              <div className="card mb28">
                <div className="card-b fb fac" style={{ padding: "12px 16px", flexWrap: "wrap", gap: 10 }}>
                  <span className="txs tm">
                    Showing <strong>{subjectStartIdx + 1}–{Math.min(subjectStartIdx + SUBJECTS_PER_PAGE, filteredMySubjects.length)}</strong> of <strong>{filteredMySubjects.length}</strong> subjects
                  </span>
                  <div className="fac gap7" style={{ flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={safeSubjectPage <= 1}
                      onClick={() => setSubjectPage((p) => Math.max(1, p - 1))}
                    >
                      ← Previous
                    </button>
                    {Array.from({ length: totalSubjectPages }, (_, i) => i + 1).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        className={`btn btn-sm ${safeSubjectPage === pg ? "btn-primary" : "btn-outline"}`}
                        onClick={() => setSubjectPage(pg)}
                      >
                        {pg}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={safeSubjectPage >= totalSubjectPages}
                      onClick={() => setSubjectPage((p) => Math.min(totalSubjectPages, p + 1))}
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* SECTION 2: AVAILABLE SUBJECTS TO JOIN */}
        <div className="fb mb16" style={{ alignItems: "center", marginTop: 20 }}>
          <div>
            <h2 style={{ fontSize: "1.2rem", margin: 0 }}>
              Available Subjects ({availableSubjects.length})
            </h2>
            <p className="txs tm" style={{ margin: "4px 0 0" }}>
              CICT curriculum subjects available for {currentSY.schoolYearName}.
            </p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setPage("enroll")}>
            Join by Access Code
          </button>
        </div>

        {availableSubjects.length === 0 ? (
          <div className="alert al-ok mb20">
            You are already enrolled in all {DB.subjects.length} available subjects for {currentSY.schoolYearName}!
          </div>
        ) : (
          <div className="lab-grid">
            {availableSubjects.map((sub) => {
              const faculty = getAssignedFaculty(sub.id, currentSY.id);
              const subTopics = DB.topics.filter(
                (t) => String(t.subjectId) === String(sub.id) && t.status === "published"
              );
              return (
                <div key={sub.id} className="lab-card" style={{ cursor: "pointer" }} onClick={() => setPage("subject:" + sub.id)}>
                  <div>
                    <div className="fb" style={{ alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span className="badge b-blue">{sub.code}</span>
                        <span className="badge b-green" style={{ fontSize: ".72rem" }}>Enrolled</span>
                      </div>
                      <span className="badge b-purple" style={{ fontSize: "0.68rem" }}>
                        {currentSY.schoolYearName}
                      </span>
                    </div>
                    <h3 style={{ marginTop: 8, fontSize: "1.05rem" }}>
                      {sub.name || sub.code}
                    </h3>

                    {/* Assigned Professor Display */}
                    <div style={{ marginTop: 4, fontSize: "0.8rem", color: "#1e40af", display: "flex", alignItems: "center", gap: 5 }}>
                      <AppIcon name="instructors" size={14} />
                      {faculty ? (
                        <span>Instructor: {faculty.name || faculty.fullName}</span>
                      ) : (
                        <span style={{ color: "#94a3b8" }}>Instructor: Unassigned</span>
                      )}
                    </div>

                    <p style={{ marginTop: 6, fontSize: ".82rem", color: "var(--t2)", lineHeight: 1.5 }}>
                      {(sub.description || "Comprehensive laboratory syllabus subject for STI West Negros University CICT curriculum.").slice(0, 110)}...
                    </p>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <div className="txs tm">
                      <strong>{subTopics.length}</strong> Published Lab Topics Available
                    </div>
                    {sub.credit && <div className="txs tm mt4">Units: {sub.credit} Credits</div>}
                  </div>

                  <div className="lc-meta" style={{ marginTop: 14 }}>
                    <button
                      className="btn btn-outline btn-sm btn-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPage("subject:" + sub.id);
                      }}
                    >
                      Open Subject Lab Activities →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
