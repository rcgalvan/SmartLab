import { useState, useEffect, useMemo } from "react";
import AppIcon from "./common/AppIcon";
import { getCourseByCode } from "../constants/courseSyllabusData";
import {
  fetchCourses,
  fetchWeekBlocks,
  subscribeCourseManual,
} from "../services/courseWeekBlocksService";
import Sidebar from "./Sidebar";
import BackButton from "./common/BackButton";
import { useRouter } from "../hooks/useRouter";
import { ROUTES } from "../routes/routeConfig";
import StudentManualDocument from "./manual/StudentManualDocument";
import "./manual/manualStyles.css";
import SchoolYearFilter from "./common/SchoolYearFilter";
import { injectManualsStyle } from "./InstructorManuals";
import {
  getActiveSchoolYear,
  DB,
} from "../dataLayer";
import { STUDENT_SIDEBAR_ITEMS } from "../constants/sidebarConfig";

/* ── colour palette icons for courses matching Instructor Manuals ── */
const COVER_PALETTES = [
  { bg: "linear-gradient(135deg,#1E3A8A,#2563EB)", icon: "cpu" },
  { bg: "linear-gradient(135deg,#7C3AED,#A855F7)", icon: "lock" },
  { bg: "linear-gradient(135deg,#0891B2,#22D3EE)", icon: "globe" },
  { bg: "linear-gradient(135deg,#059669,#34D399)", icon: "shield" },
  { bg: "linear-gradient(135deg,#B45309,#F59E0B)", icon: "settings" },
  { bg: "linear-gradient(135deg,#DC2626,#F87171)", icon: "radio" },
  { bg: "linear-gradient(135deg,#4338CA,#818CF8)", icon: "brain" },
];

/* ── SVG progress ring ── */
function ProgressRing({ pct = 0, size = 26, stroke = 3 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg className="sl-ring" width={size} height={size}>
      <circle className="sl-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
      <circle
        className="sl-ring-fill"
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export default function StudentManualsView({
  user,
  setPage,
  sidebar,
  selectedSchoolYear,
  onSchoolYearChange,
}) {
  const router = useRouter();

  /* ── School Year Synchronization (Locked to Super Admin active term) ── */
  const currentSY = getActiveSchoolYear();

  /* ── Course and Manual States ── */
  const [courses, setCourses] = useState([]);
  const [detailCourseCode, setDetailCourseCode] = useState(null);
  const [weekBlocks, setWeekBlocks] = useState([]);
  const [blockManuals, setBlockManuals] = useState({}); // { [blockId]: manualData }
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [courseTab, setCourseTab] = useState("courses"); // "courses" | "completed"
  const [courseSearch, setCourseSearch] = useState("");
  const [courseYearFilter, setCourseYearFilter] = useState("all");
  const [courseProgressFilter, setCourseProgressFilter] = useState("all");
  const [courseSemesterFilter, setCourseSemesterFilter] = useState("all");
  const [coursePage, setCoursePage] = useState(1);
  const COURSES_PER_PAGE = 10;
  const [loading, setLoading] = useState(false);

  // Interactive Runner State (ONE AT A TIME)
  const [interactiveMode, setInteractiveMode] = useState(false);
  const [activePhase, setActivePhase] = useState("prelab"); // "prelab" | "inlab" | "postlab"
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [inlabCompleted, setInlabCompleted] = useState({});
  const [proofs, setProofs] = useState({});
  const [submittedPhases, setSubmittedPhases] = useState({});
  const [phaseGateError, setPhaseGateError] = useState("");
  const [showSummary, setShowSummary] = useState(false);

  // Inject shared SmartLab manual card styles matching Instructor Lab Manuals
  useEffect(() => {
    injectManualsStyle();
  }, []);

  // Load courses for the selected school year
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const list = await fetchCourses(null, currentSY.id);
      if (active) {
        setCourses(list);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [currentSY.id]);

  // Load week-blocks & subscribe to real-time manuals for selected course
  useEffect(() => {
    if (!detailCourseCode) {
      setWeekBlocks([]);
      setSelectedBlockId(null);
      return;
    }
    const unsubs = [];

    async function loadBlocks() {
      setLoading(true);
      setSelectedBlockId(null);
      setInteractiveMode(false);
      const blocks = await fetchWeekBlocks(detailCourseCode);
      setWeekBlocks(blocks);

      // Attach real-time Firestore listeners for each week-block manual
      // so student views update instantly when an instructor publishes
      blocks.forEach((b) => {
        const unsub = subscribeCourseManual(detailCourseCode, b.blockId, (m) => {
          setBlockManuals((prev) => ({ ...prev, [b.blockId]: m }));
        });
        unsubs.push(unsub);
      });
      setLoading(false);
    }

    loadBlocks();

    return () => {
      unsubs.forEach((u) => {
        try {
          u();
        } catch (e) {}
      });
    };
  }, [detailCourseCode]);

  const activeCourse =
    courses.find(
      (c) =>
        c.code === detailCourseCode ||
        c.courseCode === detailCourseCode ||
        c.id === detailCourseCode
    ) || getCourseByCode(detailCourseCode);

  const activeBlock = weekBlocks.find((b) => b.blockId === selectedBlockId);
  const activeManual = selectedBlockId ? blockManuals[selectedBlockId] : null;

  /* ── Course Progress calculation (Published manuals vs syllabus blocks) ── */
  const courseProgressMap = useMemo(() => {
    const map = {};
    courses.forEach((c) => {
      const code = c.code;
      const confirmed = c.confirmedSyllabus || getCourseByCode(code);
      const totalBlocks = (confirmed?.weekBlocks || []).filter(
        (b) =>
          b.type !== "exam" &&
          !String(b.weeksLabel || b.weekLabel || "").toLowerCase().includes("exam")
      ).length;

      const publishedCount = (DB.manuals || []).filter(
        (m) =>
          ((m.courseCode && m.courseCode.toUpperCase() === code.toUpperCase()) ||
            (m.subjectCode && m.subjectCode.toUpperCase() === code.toUpperCase()) ||
            (m.subject && m.subject.toUpperCase().includes(code.toUpperCase()))) &&
          m.status === "published"
      ).length;

      const effective = totalBlocks > 0 ? Math.min(publishedCount, totalBlocks) : publishedCount;
      const pct = totalBlocks > 0 ? Math.round((effective / totalBlocks) * 100) : 0;
      map[code] = { pct, published: effective, total: totalBlocks };
    });
    return map;
  }, [courses, DB.manuals]);

  /* ── Progress for detail course ── */
  const detailCourseProgress = useMemo(() => {
    if (!weekBlocks.length) return { pct: 0, published: 0, total: 0 };
    const published = weekBlocks.filter((b) => {
      const m = blockManuals[b.blockId];
      return b.manualStatus === "published" || (m && m.status === "published");
    }).length;
    const total = weekBlocks.length;
    const pct = total > 0 ? Math.round((published / total) * 100) : 0;
    return { pct, published, total };
  }, [weekBlocks, blockManuals]);

  /* ── Split courses into Courses / Completed ── */
  const enrolledCourses = courses;
  const completedCourses = courses.filter(
    (c) =>
      (courseProgressMap[c.code]?.pct ?? 0) === 100 &&
      (courseProgressMap[c.code]?.total ?? 0) > 0
  );

  const visibleCourses = (courseTab === "courses" ? enrolledCourses : completedCourses).filter((c) => {
    const q = courseSearch.trim().toLowerCase();
    const prog = courseProgressMap[c.code] || { pct: 0, published: 0, total: 0 };
    if (courseYearFilter !== "all") {
      const yl = String(c.yearLevel || c.year || "").toLowerCase();
      if (!yl.includes(courseYearFilter.toLowerCase())) return false;
    }
    if (courseProgressFilter === "in_progress" && !(prog.pct > 0 && prog.pct < 100)) return false;
    if (courseProgressFilter === "not_started" && prog.pct !== 0) return false;
    if (courseProgressFilter === "completed" && prog.pct !== 100) return false;
    if (courseSemesterFilter !== "all") {
      const sem = String(c.semester || "").toLowerCase();
      if (!sem.includes(courseSemesterFilter.toLowerCase())) return false;
    }
    if (q) {
      const hay = `${c.code || ""} ${c.title || ""} ${c.name || ""} ${c.description || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalCoursePages = Math.max(1, Math.ceil(visibleCourses.length / COURSES_PER_PAGE));
  const safeCoursePage = Math.min(coursePage, totalCoursePages);
  const courseStartIdx = (safeCoursePage - 1) * COURSES_PER_PAGE;
  const paginatedCourses = visibleCourses.slice(courseStartIdx, courseStartIdx + COURSES_PER_PAGE);

  useEffect(() => {
    setCoursePage(1);
  }, [courseTab, courseSearch, courseYearFilter, courseProgressFilter, courseSemesterFilter]);

  // Flattened questions for interactive runner by phase
  const getPhaseQuestions = (phase) => {
    if (!activeManual) return [];
    if (phase === "prelab") return activeManual.preLab || [];
    if (phase === "inlab") return activeManual.inLab || [];
    if (phase === "postlab") return activeManual.postLab || [];
    return [];
  };

  const currentQuestions = getPhaseQuestions(activePhase);
  const currentQ = currentQuestions[stepIndex];

  const isPhaseItemDone = (phase, item, idx) => {
    if (!item) return false;
    const key = item.id ?? `${phase}-${idx}`;
    if (phase === "inlab") {
      return Boolean(inlabCompleted[key] || inlabCompleted[item.id]);
    }
    const ans = answers[key] ?? answers[item.id];
    return Boolean(String(ans || "").trim());
  };

  const isPhaseComplete = (phase) => {
    const list = getPhaseQuestions(phase);
    if (list.length === 0) return Boolean(submittedPhases[phase]);
    return Boolean(submittedPhases[phase]) && list.every((item, idx) => isPhaseItemDone(phase, item, idx));
  };

  const prelabFinished = isPhaseComplete("prelab");
  const inlabFinished = isPhaseComplete("inlab");
  const isPhaseUnlocked = (phase) => {
    if (phase === "prelab") return true;
    if (phase === "inlab") return prelabFinished;
    if (phase === "postlab") return prelabFinished && inlabFinished;
    return false;
  };

  // Proof mock upload for interactive runner
  const handleProofUpload = (qId, e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setProofs((prev) => ({
      ...prev,
      [qId]: {
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        uploadedAt: new Date().toLocaleTimeString(),
      },
    }));
  };

  // Next / Previous in One-At-A-Time CMS Runner (with strict Pre-Lab -> In-Lab -> Post-Lab gating)
  const handleNext = () => {
    if (currentQ && !isPhaseItemDone(activePhase, currentQ, stepIndex)) {
      setPhaseGateError(
        activePhase === "inlab"
          ? "Please mark this In-Lab step as completed before proceeding."
          : "Please enter your answer before proceeding to the next question."
      );
      return;
    }
    setPhaseGateError("");

    if (stepIndex < currentQuestions.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      const allDone = currentQuestions.every((item, idx) => isPhaseItemDone(activePhase, item, idx));
      if (!allDone) {
        setPhaseGateError(
          activePhase === "inlab"
            ? "Complete all In-Lab steps before proceeding to Post-Lab."
            : `Complete all ${activePhase.toUpperCase()} questions before proceeding.`
        );
        return;
      }
      setSubmittedPhases((prev) => ({ ...prev, [activePhase]: true }));
      if (activePhase === "prelab") {
        setActivePhase("inlab");
        setStepIndex(0);
      } else if (activePhase === "inlab") {
        setActivePhase("postlab");
        setStepIndex(0);
      } else {
        setShowSummary(true);
      }
    }
  };

  const handlePrev = () => {
    setPhaseGateError("");
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="layout">
      {Array.isArray(sidebar) ? (
        <Sidebar items={sidebar} active="manuals" onNav={setPage} />
      ) : sidebar ? (
        sidebar
      ) : (
        <Sidebar items={STUDENT_SIDEBAR_ITEMS} active="manuals" onNav={setPage} />
      )}
      <main
        className="main fade-in"
        style={selectedBlockId ? { padding: 0, overflow: "hidden" } : { paddingBottom: 60 }}
      >
        {!selectedBlockId && (
          <>
            {/* Back Button Navigation */}
            <BackButton
              label={detailCourseCode ? "Back to All Courses" : "Back to Dashboard"}
              fallback={ROUTES.STUDENT.DASHBOARD}
              onBack={() => {
                if (detailCourseCode) setDetailCourseCode(null);
                else if (setPage) setPage("dashboard");
                else router?.navigate(ROUTES.STUDENT.DASHBOARD);
              }}
            />

            {/* Top Header */}
            <div className="fb mb20" style={{ flexWrap: "wrap", gap: 12, alignItems: "center" }}>
              <div>
                <div className="txs tm fac gap6 mb4">
                  <span>SmartLab Student Portal</span>
                  <span>›</span>
                  <span className="fw7">Laboratory Manuals</span>
                  {activeCourse && (
                    <>
                      <span>›</span>
                      <span className="fw7 text-primary">{activeCourse.code}</span>
                    </>
                  )}
                </div>
                <h1 className="sl-page-heading" style={{ margin: 0 }}>Official Laboratory Manuals</h1>
                <p className="sl-page-sub" style={{ margin: "4px 0 0" }}>
                  Explore official weekly laboratory manuals for <strong>{currentSY.schoolYearName}</strong>. Only published manuals can be viewed and started.
                </p>
              </div>

              {!detailCourseCode && (
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <SchoolYearFilter />
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================================================================== */}
        {/* VIEW 1: COURSE CARDS GRID (MATCHES INSTRUCTOR LAB MANUALS)          */}
        {/* ==================================================================== */}
        {!detailCourseCode && !selectedBlockId && !interactiveMode && (
          <>
            {/* ── Pill Tab Switcher & Search/Filter Bar ── */}
            <div className="fac gap7 mb16" style={{ flexWrap: "wrap" }}>
              <button
                type="button"
                className={`btn btn-sm ${courseTab === "courses" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setCourseTab("courses")}
              >
                Courses ({enrolledCourses.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${courseTab === "completed" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setCourseTab("completed")}
              >
                Completed ({completedCourses.length})
              </button>
            </div>

            <div className="card mb16">
              <div className="card-b" style={{ padding: "12px 16px" }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <input
                    type="text"
                    className="fc"
                    style={{ flex: "1 1 240px", minWidth: 180 }}
                    placeholder="Search course code, title, or description..."
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                  />
                  <select
                    className="fc"
                    style={{ width: 155 }}
                    value={courseYearFilter}
                    onChange={(e) => setCourseYearFilter(e.target.value)}
                  >
                    <option value="all">All Year Levels</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                  <select
                    className="fc"
                    style={{ width: 165 }}
                    value={courseSemesterFilter}
                    onChange={(e) => setCourseSemesterFilter(e.target.value)}
                  >
                    <option value="all">All Semesters</option>
                    <option value="1st">1st Semester</option>
                    <option value="2nd">2nd Semester</option>
                    <option value="summer">Summer</option>
                  </select>
                  <select
                    className="fc"
                    style={{ width: 170 }}
                    value={courseProgressFilter}
                    onChange={(e) => setCourseProgressFilter(e.target.value)}
                  >
                    <option value="all">All Progress</option>
                    <option value="not_started">Not Started (0%)</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed (100%)</option>
                  </select>
                  {(courseSearch || courseYearFilter !== "all" || courseSemesterFilter !== "all" || courseProgressFilter !== "all") && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setCourseSearch("");
                        setCourseYearFilter("all");
                        setCourseSemesterFilter("all");
                        setCourseProgressFilter("all");
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: "center", padding: 48, color: "var(--sl-text-muted)" }}>
                Loading course manuals...
              </div>
            ) : visibleCourses.length === 0 ? (
              <div className="card" style={{ padding: "48px 24px", textAlign: "center", borderRadius: 16 }}>
                <div style={{ fontSize: "3rem", marginBottom: 12 }}></div>
                <h3 style={{ margin: "0 0 8px 0", color: "#0f172a" }}>
                  {courseTab === "completed"
                    ? "No Completed Courses Yet"
                    : `No Enrolled Subjects for ${currentSY.schoolYearName}`}
                </h3>
                <p style={{ color: "#64748b", maxWidth: 500, margin: "0 auto" }}>
                  {courseTab === "completed"
                    ? "Complete all published weekly laboratory manuals to view the course here."
                    : `No subjects available for ${currentSY.schoolYearName}. Select another academic year above.`}
                </p>
              </div>
            ) : (
              /* ── Course Cards Grid (10 per page) ── */
              <>
                <div className="sl-cards-grid">
                  {paginatedCourses.map((c, idx) => {
                  const palette = COVER_PALETTES[idx % COVER_PALETTES.length];
                  const prog = courseProgressMap[c.code] || { pct: 0, published: 0, total: 0 };
                  return (
                    <div
                      key={c.code}
                      className="sl-course-card"
                      onClick={() => setDetailCourseCode(c.code)}
                    >
                      {/* Cover Banner */}
                      <div className="sl-course-cover" style={{ background: c.coverUrl ? undefined : palette.bg }}>
                        {c.coverUrl ? (
                          <img src={c.coverUrl} alt={`Cover for ${c.code}`} width="300" height="140" loading="lazy" />
                        ) : (
                          <div className="sl-course-cover-placeholder"><AppIcon name={palette.icon} size={34} color="#ffffff" /></div>
                        )}
                        <span className="sl-cover-code">{c.code}</span>
                      </div>

                      {/* Card Body */}
                      <div className="sl-course-body" style={{ display: "flex", flexDirection: "column", flex: 1, padding: "16px 16px 12px 16px" }}>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                          <span className="badge b-purple" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                            {c.academicYear || currentSY.schoolYearName}
                          </span>
                          <span className="badge b-blue" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                            {c.semester || "1st Semester"}
                          </span>
                          <span className="badge b-green" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                            {c.units || c.credit || "3 Units"}
                          </span>
                        </div>

                        <h3 className="sl-course-title" style={{ fontSize: "1.05rem", fontWeight: 700, margin: "0 0 6px 0", color: "var(--sl-text)" }}>
                          {c.title}
                        </h3>

                        {c.description && (
                          <p
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--sl-text-muted)",
                              margin: "0 0 12px 0",
                              lineHeight: 1.45,
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {c.description}
                          </p>
                        )}

                        {/* Progress Pill Button */}
                        <div className="sl-progress-btn" style={{ marginTop: "auto" }}>
                          <ProgressRing pct={prog.pct} />
                          <span className="sl-progress-label">
                            {prog.pct === 100
                              ? "100% Complete"
                              : prog.pct > 0
                              ? `${prog.pct}% In Progress`
                              : "0% Start"}
                          </span>
                          <span className="sl-play-icon">▶</span>
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div
                        className="sl-card-footer"
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 16px",
                          borderTop: "1px solid var(--sl-border)",
                          background: "#fafbfc",
                          fontSize: "0.78rem",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden", maxWidth: "60%" }}>
                          <span style={{ fontSize: "0.95rem" }}></span>
                          <span
                            style={{
                              color: "var(--sl-text)",
                              fontWeight: 600,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            title={c.assignedInstructor || c.instructorName || "Faculty"}
                          >
                            {c.assignedInstructor || c.instructorName || "Faculty"}
                          </span>
                        </div>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--sl-blue)", whiteSpace: "nowrap" }}>
                          {prog.published} of {prog.total} Manuals
                        </span>
                      </div>
                    </div>
                  );
                })}
                </div>

                {visibleCourses.length > COURSES_PER_PAGE && (
                  <div className="card mt16">
                    <div className="card-b fb fac" style={{ padding: "12px 16px", flexWrap: "wrap", gap: 10 }}>
                      <span className="txs tm">
                        Showing <strong>{courseStartIdx + 1}–{Math.min(courseStartIdx + COURSES_PER_PAGE, visibleCourses.length)}</strong> of <strong>{visibleCourses.length}</strong> courses
                      </span>
                      <div className="fac gap7" style={{ flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={safeCoursePage <= 1}
                          onClick={() => setCoursePage((p) => Math.max(1, p - 1))}
                        >
                          ← Previous
                        </button>
                        {Array.from({ length: totalCoursePages }, (_, i) => i + 1).map((pg) => (
                          <button
                            key={pg}
                            type="button"
                            className={`btn btn-sm ${safeCoursePage === pg ? "btn-primary" : "btn-outline"}`}
                            onClick={() => setCoursePage(pg)}
                          >
                            {pg}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={safeCoursePage >= totalCoursePages}
                          onClick={() => setCoursePage((p) => Math.min(totalCoursePages, p + 1))}
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ==================================================================== */}
        {/* VIEW 2: WEEK-BLOCK DETAIL GRID (MATCHES INSTRUCTOR WEEK-BLOCK GRID)  */}
        {/* ==================================================================== */}
        {detailCourseCode && !selectedBlockId && !interactiveMode && activeCourse && (
          <>
            {/* Back to All Courses Link */}
            <button className="sl-detail-back" onClick={() => setDetailCourseCode(null)}>
              ← All courses
            </button>

            {/* Course Detail Header Card */}
            <div className="sl-detail-header">
              <div
                className="sl-detail-icon-tile"
                style={{
                  background:
                    COVER_PALETTES[courses.indexOf(activeCourse) % COVER_PALETTES.length]?.bg ||
                    COVER_PALETTES[0].bg,
                }}
              >
                <AppIcon name={COVER_PALETTES[courses.indexOf(activeCourse) % COVER_PALETTES.length]?.icon || "cpu"} size={24} color="#ffffff" />
              </div>
              <div className="sl-detail-info">
                <div className="sl-detail-code">{activeCourse.code}</div>
                <h2 className="sl-detail-title">{activeCourse.title}</h2>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4, marginBottom: 6 }}>
                  <span className="badge b-purple" style={{ fontSize: "0.72rem" }}>
                    {activeCourse.academicYear || currentSY.schoolYearName}
                  </span>
                  <span className="badge b-blue" style={{ fontSize: "0.72rem" }}>
                    {activeCourse.semester || "1st Semester"}
                  </span>
                  <span className="badge b-green" style={{ fontSize: "0.72rem" }}>
                    {activeCourse.assignedInstructor || activeCourse.instructorName || "Assigned Faculty"}
                  </span>
                  <span className="badge b-sky" style={{ fontSize: "0.72rem" }}>
                    {activeCourse.units || activeCourse.credit || "3 Units"}
                  </span>
                </div>
                {activeCourse.description && (
                  <p
                    style={{
                      margin: "4px 0 6px 0",
                      fontSize: "0.85rem",
                      color: "var(--sl-text-muted)",
                      maxWidth: 700,
                    }}
                  >
                    {activeCourse.description}
                  </p>
                )}
                <div className="sl-detail-sub">
                  {detailCourseProgress.published} of {detailCourseProgress.total} weekly manuals available
                </div>
              </div>
              <div className="sl-detail-ring">
                <ProgressRing pct={detailCourseProgress.pct} size={52} stroke={4} />
                <div className="sl-detail-ring-pct">{detailCourseProgress.pct}%</div>
              </div>
            </div>

            {/* Week-Block Cards Grid */}
            {loading ? (
              <div style={{ textAlign: "center", padding: 40, color: "var(--sl-text-muted)" }}>
                Loading weekly lab modules...
              </div>
            ) : weekBlocks.length === 0 ? (
              <div style={{ textAlign: "center", padding: 40, color: "var(--sl-text-muted)" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}></div>
                <h3>No Lab Modules Found</h3>
                <p>Check back later when your instructor posts laboratory modules.</p>
              </div>
            ) : (
              <div className="sl-wb-detail-grid">
                {weekBlocks.map((b, idx) => {
                  const manual = blockManuals[b.blockId];
                  const isPublished =
                    b.manualStatus === "published" || (manual && manual.status === "published");
                  const palette = COVER_PALETTES[idx % COVER_PALETTES.length];

                  return (
                    <div key={b.blockId} className="sl-wb-card">
                      {/* Cover */}
                      <div className="sl-wb-cover" style={{ background: palette.bg }}>
                        <span className="sl-wb-cover-icon"><AppIcon name={palette.icon} size={22} color="#ffffff" /></span>
                        <span className="sl-wb-weeks-pill">{b.weekLabel}</span>
                      </div>

                      {/* Body */}
                      <div className="sl-wb-body">
                        <h4 className="sl-wb-title">{b.topic}</h4>

                        {/* Subtopics preview */}
                        <div
                          style={{
                            display: "flex",
                            gap: 4,
                            flexWrap: "wrap",
                            marginBottom: 10,
                            minHeight: 22,
                          }}
                        >
                          {(b.subtopics || []).slice(0, 2).map((s, i) => (
                            <span
                              key={i}
                              style={{
                                fontSize: "0.7rem",
                                padding: "2px 6px",
                                background: "#F1F5F9",
                                borderRadius: 4,
                                color: "#475569",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                maxWidth: 180,
                              }}
                            >
                              {s}
                            </span>
                          ))}
                        </div>

                        {/* View & Start Lab / Locked Button */}
                        <div style={{ marginTop: "auto", paddingTop: 8, width: "100%" }}>
                          {isPublished ? (
                            <button
                              className="sl-gen-btn sl-btn-done"
                              onClick={() => {
                                setSelectedBlockId(b.blockId);
                                setInteractiveMode(true);
                                setActivePhase("prelab");
                                setStepIndex(0);
                                setShowSummary(false);
                                setPhaseGateError("");
                              }}
                              title="Open and start this laboratory manual"
                            >
                              View & Start Lab
                            </button>
                          ) : (
                            <button
                              className="sl-gen-btn sl-btn-locked"
                              disabled
                              title="Locked: This manual has not been published by your instructor yet."
                            >
                              Not Yet Published
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="sl-wb-footer">
                        <span>⏱️ {b.labHours} lab hrs</span>
                        <span>{(b.cos || []).join(", ") || "CO1"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ==================================================================== */}
        {/* VIEW 3: CMS-FORMAT INTERACTIVE LAB RUNNER (DIRECTLY ON OPEN)         */}
        {/* ==================================================================== */}
        {selectedBlockId && activeBlock && activeManual && (
          <div
            className="cms-editor-root"
            style={{
              position: "relative",
              inset: "auto",
              zIndex: 1,
              width: "100%",
              minHeight: "calc(100vh - 64px)",
              borderRadius: 0,
              border: "none",
              background: "#fff",
            }}
          >
            {/* Top CMS Bar */}
            <div
              className="top"
              style={{
                position: "static",
                height: "auto",
                minHeight: 54,
                padding: "10px 18px",
                flexWrap: "wrap",
                gap: 10,
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span className="badge b-blue">{activeCourse.code}</span>
                <div className="ttl">
                  {activeBlock.weekLabel}: {activeBlock.topic}
                </div>
                <span className="pill" style={{ background: "#eff6ff", color: "#1e40af", borderColor: "#bfdbfe" }}>
                  {activePhase === "prelab" ? "Pre-Lab Readiness" : activePhase === "inlab" ? "In-Lab Procedures" : "Post-Lab Reflections"}
                </span>
              </div>
              <div className="act" style={{ marginLeft: "auto" }}>
                <span className="badge b-green">
                  Question {Math.min(stepIndex + 1, Math.max(currentQuestions.length, 1))} of {currentQuestions.length}
                </span>
                <button
                  type="button"
                  className="b"
                  onClick={() => {
                    setInteractiveMode(false);
                    setSelectedBlockId(null);
                    setPhaseGateError("");
                  }}
                >
                  ← Course Modules
                </button>
              </div>
            </div>

            {/* 2-Column Full-Width CMS Grid (Left Outline + Full-Width Canvas) */}
            <div
              className="grid"
              style={{
                flex: 1,
                height: "auto",
                minHeight: "calc(100vh - 120px)",
                gridTemplateColumns: "260px minmax(0, 1fr)",
              }}
            >
              {/* Left Sidebar: Sections (with Lock Gating) & One-at-a-Time Items */}
              <aside className="left">
                <div className="ph">Sections</div>
                <div id="secs">
                  {[
                    { key: "prelab", label: "Pre-Lab Readiness", count: getPhaseQuestions("prelab").length },
                    { key: "inlab", label: "In-Lab Procedures", count: getPhaseQuestions("inlab").length },
                    { key: "postlab", label: "Post-Lab Reflections", count: getPhaseQuestions("postlab").length },
                  ].map((sec) => {
                    const unlocked = isPhaseUnlocked(sec.key);
                    const done = isPhaseComplete(sec.key);
                    const isCurrent = activePhase === sec.key && !showSummary;
                    return (
                      <div
                        key={sec.key}
                        className={`sec ${isCurrent ? "on" : ""}`}
                        style={{
                          opacity: unlocked ? 1 : 0.55,
                          cursor: unlocked ? "pointer" : "not-allowed",
                        }}
                        onClick={() => {
                          if (!unlocked) {
                            setPhaseGateError(
                              sec.key === "inlab"
                                ? "Finish all Pre-Lab questions first before proceeding to In-Lab."
                                : "Finish both Pre-Lab and In-Lab first before proceeding to Post-Lab."
                            );
                            return;
                          }
                          setPhaseGateError("");
                          setShowSummary(false);
                          setActivePhase(sec.key);
                          setStepIndex(0);
                        }}
                      >
                        <b style={{ fontWeight: "inherit" }}>
                          {!unlocked ? "🔒 " : done ? "✓ " : ""}
                          {sec.label}
                        </b>
                        <span>{sec.count}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="ol">
                  <div className="ph">
                    {activePhase === "prelab" ? "Pre-Lab Questions" : activePhase === "inlab" ? "In-Lab Steps" : "Post-Lab Questions"}
                  </div>
                  <div id="ol">
                    {currentQuestions.map((item, idx) => {
                      const done = isPhaseItemDone(activePhase, item, idx);
                      return (
                        <div
                          key={item.id || idx}
                          className={`oi ${idx === stepIndex && !showSummary ? "on" : ""}`}
                          onClick={() => {
                            if (idx > stepIndex && !isPhaseItemDone(activePhase, currentQ, stepIndex)) {
                              setPhaseGateError("Answer/complete the current item before jumping ahead.");
                              return;
                            }
                            setPhaseGateError("");
                            setShowSummary(false);
                            setStepIndex(idx);
                          }}
                        >
                          <i style={done ? { background: "#dcfce7", color: "#15803d" } : undefined}>
                            {done ? "✓" : idx + 1}
                          </i>
                          <span>{item.task || item.question || `Item ${idx + 1}`}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </aside>

              {/* Center CMS Canvas: ONE QUESTION PER ACTIVITY VIEW */}
              <section className="mid" style={{ overflowY: "auto", padding: "20px 28px 28px" }}>
                <div className="doc" style={{ maxWidth: "none", width: "100%", margin: 0, padding: 0 }}>
                  <div className="kicker">
                    {activeCourse.code} • {activeBlock.weekLabel} •{" "}
                    {activePhase === "prelab" ? "Pre-Lab Readiness" : activePhase === "inlab" ? "In-Lab Procedures" : "Post-Lab Reflections"}
                  </div>
                  <h1 id="h1">
                    {activePhase === "prelab"
                      ? "Pre-Lab Readiness"
                      : activePhase === "inlab"
                      ? "In-Lab Procedures"
                      : "Post-Lab Reflections"}
                  </h1>
                  <div className="sub" style={{ marginBottom: 14 }}>
                    {activePhase === "prelab"
                      ? "Complete all Pre-Lab questions one by one to unlock In-Lab."
                      : activePhase === "inlab"
                      ? "Complete each In-Lab step one by one to unlock Post-Lab."
                      : "Complete all Post-Lab reflections to submit your laboratory activity."}
                  </div>

                  {phaseGateError && (
                    <div
                      className="alert al-warn mb16"
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #f59e0b",
                        color: "#92400e",
                        padding: "10px 14px",
                        borderRadius: 8,
                        fontWeight: 600,
                        fontSize: "0.86rem",
                      }}
                    >
                      {phaseGateError}
                    </div>
                  )}

                  {!showSummary && currentQ ? (() => {
                    const qKey = currentQ.id ?? `${activePhase}-${stepIndex}`;
                    return (
                      <div id="bl">
                        <div className="blk sel" style={{ cursor: "default" }}>
                          <div className="tag">
                            {activePhase === "prelab"
                              ? `PRE-LAB QUESTION ${stepIndex + 1}`
                              : activePhase === "inlab"
                              ? `IN-LAB STEP ${stepIndex + 1}`
                              : `POST-LAB QUESTION ${stepIndex + 1}`}
                            {" • "}
                            {currentQ.co || "CO1"}
                            {" • "}
                            {currentQ.points || 10} PTS
                          </div>

                          <div
                            style={{
                              fontSize: "1.06rem",
                              fontWeight: 700,
                              color: "#0f172a",
                              lineHeight: 1.5,
                              marginBottom: 14,
                            }}
                          >
                            {currentQ.task || currentQ.question}
                          </div>

                          {activePhase === "inlab" ? (
                            <div>
                              {currentQ.instruction && (
                                <div
                                  style={{
                                    background: "#f8fafc",
                                    borderLeft: "4px solid #2563eb",
                                    padding: "12px 14px",
                                    borderRadius: 6,
                                    marginBottom: 12,
                                    whiteSpace: "pre-line",
                                    lineHeight: 1.6,
                                    fontSize: "0.92rem",
                                  }}
                                >
                                  {currentQ.instruction}
                                </div>
                              )}
                              {currentQ.expectedOutput && (
                                <div
                                  style={{
                                    background: "#f0fdf4",
                                    border: "1px solid #bbf7d0",
                                    padding: "10px 12px",
                                    borderRadius: 6,
                                    marginBottom: 14,
                                    fontSize: "0.88rem",
                                    color: "#166534",
                                  }}
                                >
                                  <strong>Expected Output:</strong> {currentQ.expectedOutput}
                                </div>
                              )}

                              <label
                                htmlFor={`check_${qKey}`}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 8,
                                  cursor: "pointer",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  marginBottom: 14,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  id={`check_${qKey}`}
                                  style={{ width: 18, height: 18, cursor: "pointer" }}
                                  checked={!!inlabCompleted[qKey]}
                                  onChange={(e) => {
                                    setPhaseGateError("");
                                    setInlabCompleted((prev) => ({
                                      ...prev,
                                      [qKey]: e.target.checked,
                                    }));
                                  }}
                                />
                                {inlabCompleted[qKey]
                                  ? "Step Completed & Verified"
                                  : "Mark Step as Completed"}
                              </label>

                              <div
                                style={{
                                  background: "#f8fafc",
                                  border: "1.5px dashed #cbd5e1",
                                  borderRadius: 8,
                                  padding: 14,
                                }}
                              >
                                <div className="tag" style={{ marginBottom: 4 }}>
                                  Proof of Work (Optional Screenshot / File)
                                </div>
                                <input
                                  type="file"
                                  className="fc"
                                  onChange={(e) => handleProofUpload(qKey, e)}
                                />
                                {proofs[qKey] && (
                                  <div className="txs fw7 mt6" style={{ color: "#16a34a" }}>
                                    Attached: {proofs[qKey].name} ({proofs[qKey].size})
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="tag" style={{ marginBottom: 6 }}>
                                Your Answer / Technical Explanation
                              </div>
                              <textarea
                                className="ta i"
                                rows={8}
                                placeholder="Type your technical answer here..."
                                value={answers[qKey] || ""}
                                onChange={(e) => {
                                  setPhaseGateError("");
                                  setAnswers((prev) => ({ ...prev, [qKey]: e.target.value }));
                                }}
                                style={{
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: 8,
                                  padding: "10px 12px",
                                  width: "100%",
                                }}
                              />
                            </div>
                          )}

                          <div
                            className="fb fac mt20 pt16"
                            style={{ borderTop: "1px solid #e2e8f0" }}
                          >
                            <button
                              type="button"
                              className="btn btn-outline"
                              onClick={handlePrev}
                              disabled={stepIndex === 0}
                            >
                              ← Previous
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={handleNext}
                            >
                              {stepIndex < currentQuestions.length - 1
                                ? "Next Question →"
                                : activePhase === "prelab"
                                ? "Complete Pre-Lab & Unlock In-Lab →"
                                : activePhase === "inlab"
                                ? "Complete In-Lab & Unlock Post-Lab →"
                                : "Review & Submit →"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })() : showSummary ? (
                    <div id="bl">
                      <div className="blk sel" style={{ textAlign: "center", padding: 28 }}>
                        <div className="tag">ALL PHASES COMPLETED</div>
                        <h2 style={{ margin: "6px 0 8px" }}>Laboratory Exercise Completed!</h2>
                        <p className="tm" style={{ maxWidth: 520, margin: "0 auto 20px" }}>
                          You have completed Pre-Lab, In-Lab, and Post-Lab for{" "}
                          <strong>{activeBlock.topic}</strong>.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-lg"
                          onClick={() => {
                            alert("Laboratory submission recorded successfully!");
                            setInteractiveMode(false);
                            setSelectedBlockId(null);
                          }}
                        >
                          Submit Laboratory Exercise
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Instructions, Progress & Unlock Rules Placed Below */}
                  <div
                    style={{
                      marginTop: 20,
                      padding: "14px 18px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: 16,
                    }}
                  >
                    <div>
                      <div className="tag" style={{ marginBottom: 6 }}>Current Phase Progress</div>
                      <div className="prog mb6" style={{ height: 8 }}>
                        <div
                          className="prog-f"
                          style={{
                            width: `${((stepIndex + 1) / (currentQuestions.length || 1)) * 100}%`,
                            background: "#2563EB",
                          }}
                        />
                      </div>
                      <div className="txs tm">
                        Item {Math.min(stepIndex + 1, Math.max(currentQuestions.length, 1))} of {currentQuestions.length}
                      </div>
                    </div>

                    <div>
                      <div className="tag" style={{ marginBottom: 6 }}>Instructions &amp; Unlock Rules</div>
                      <div className="txs tm" style={{ lineHeight: 1.6 }}>
                        <div>1. Pre-Lab: {prelabFinished ? "Completed ✓" : "In Progress"}</div>
                        <div>2. In-Lab: {inlabFinished ? "Completed ✓" : prelabFinished ? "Unlocked" : "Locked (Finish Pre-Lab)"}</div>
                        <div>3. Post-Lab: {isPhaseComplete("postlab") ? "Completed ✓" : prelabFinished && inlabFinished ? "Unlocked" : "Locked (Finish Pre & In-Lab)"}</div>
                      </div>
                    </div>

                    <div>
                      <div className="tag" style={{ marginBottom: 6 }}>Course Outcome &amp; Focus</div>
                      <div className="txs tm" style={{ lineHeight: 1.6 }}>
                        <div><strong>CO:</strong> {currentQ?.co || "CO1"} &nbsp;•&nbsp; <strong>Points:</strong> {currentQ?.points || 10} pts</div>
                        <div><strong>Topic:</strong> {activeBlock.topic}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
