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
  const [courseProgressFilter, setCourseProgressFilter] = useState("all");
  const [courseSemesterFilter, setCourseSemesterFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  // Interactive Runner State (ONE AT A TIME)
  const [interactiveMode, setInteractiveMode] = useState(false);
  const [activePhase, setActivePhase] = useState("prelab"); // "prelab" | "inlab" | "postlab"
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [inlabCompleted, setInlabCompleted] = useState({});
  const [proofs, setProofs] = useState({});
  const [submittedPhases, setSubmittedPhases] = useState({});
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

  // Next / Previous in One-At-A-Time Runner
  const handleNext = () => {
    if (stepIndex < currentQuestions.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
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
      <main className="main fade-in" style={{ paddingBottom: 60 }}>
        {/* Back Button Navigation */}
        <BackButton
          label={
            interactiveMode
              ? "Back to Manual Overview"
              : selectedBlockId
              ? "Back to Course Modules"
              : detailCourseCode
              ? "Back to All Courses"
              : "Back to Dashboard"
          }
          fallback={ROUTES.STUDENT.DASHBOARD}
          onBack={() => {
            if (interactiveMode) setInteractiveMode(false);
            else if (selectedBlockId) setSelectedBlockId(null);
            else if (detailCourseCode) setDetailCourseCode(null);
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
              {activeBlock && (
                <>
                  <span>›</span>
                  <span className="fw7">{activeBlock.weekLabel}</span>
                </>
              )}
            </div>
            <h1 className="sl-page-heading" style={{ margin: 0 }}>Official Laboratory Manuals</h1>
            <p className="sl-page-sub" style={{ margin: "4px 0 0" }}>
              Explore official weekly laboratory manuals for <strong>{currentSY.schoolYearName}</strong>. Only published manuals can be viewed and started.
            </p>
          </div>

          {!detailCourseCode && !selectedBlockId && !interactiveMode && (
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <SchoolYearFilter />
            </div>
          )}
        </div>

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
                    style={{ width: 170 }}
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
                    style={{ width: 175 }}
                    value={courseProgressFilter}
                    onChange={(e) => setCourseProgressFilter(e.target.value)}
                  >
                    <option value="all">All Progress</option>
                    <option value="not_started">Not Started (0%)</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed (100%)</option>
                  </select>
                  {(courseSearch || courseSemesterFilter !== "all" || courseProgressFilter !== "all") && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setCourseSearch("");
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
              /* ── Course Cards Grid ── */
              <div className="sl-cards-grid">
                {visibleCourses.map((c, idx) => {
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
                              onClick={() => setSelectedBlockId(b.blockId)}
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
        {/* VIEW 3: CMS-STYLE DOCUMENT VIEWER (PUBLICATION-GRADE LAB MANUAL)     */}
        {/* ==================================================================== */}
        {selectedBlockId && !interactiveMode && activeBlock && activeManual && (
          <StudentManualDocument
            manual={activeManual}
            activeCourse={activeCourse}
            block={activeBlock}
            studentUser={user}
            onStartInteractiveRunner={() => {
              setInteractiveMode(true);
              setActivePhase("prelab");
              setStepIndex(0);
              setShowSummary(false);
            }}
          />
        )}

        {/* ==================================================================== */}
        {/* VIEW 4: INTERACTIVE LAB RUNNER (QUESTIONS ONE AT A TIME)             */}
        {/* ==================================================================== */}
        {interactiveMode && activeManual && (
          <div>
            {/* Header Bar */}
            <div className="card mb16 p16 fb fac" style={{ flexWrap: "wrap", gap: 10 }}>
              <div>
                <span className="badge b-blue mr6">{activeCourse.code}</span>
                <strong style={{ fontSize: "1.05rem" }}>
                  {activeBlock.weekLabel}: {activeBlock.topic}
                </strong>
              </div>
              <div className="fac gap8">
                <span className="badge b-gray">Phase: {activePhase.toUpperCase()}</span>
                <span className="badge b-green">
                  {stepIndex + 1} of {currentQuestions.length}
                </span>
              </div>
            </div>

            {/* Stepper Progress Bar */}
            <div className="prog mb20" style={{ height: 8 }}>
              <div
                className="prog-f"
                style={{
                  width: `${((stepIndex + 1) / (currentQuestions.length || 1)) * 100}%`,
                  background: "#2563EB",
                  transition: "width 0.2s ease",
                }}
              />
            </div>

            {/* Phase Selector Tabs */}
            <div className="ptabs mb20">
              {["prelab", "inlab", "postlab"].map((p) => {
                const isCurrent = activePhase === p;
                const isDone = submittedPhases[p];
                return (
                  <button
                    key={p}
                    className={"ptab" + (isCurrent ? " active" : "")}
                    onClick={() => {
                      setActivePhase(p);
                      setStepIndex(0);
                    }}
                  >
                    {isDone ? "" : ""}
                    {p.toUpperCase()} ({getPhaseQuestions(p).length})
                  </button>
                );
              })}
            </div>

            {/* Question Card: ONE AT A TIME */}
            {!showSummary && currentQ ? (
              <div className="card p24 mb20 fade-in" style={{ minHeight: 320 }}>
                {/* Item Metadata Badges */}
                <div className="fb fac mb16">
                  <div className="fac gap8">
                    <span className="badge b-purple">{currentQ.co || "CO1"}</span>
                    <span className="badge b-gray">
                      Subtopic: {currentQ.subtopic || activeBlock.topic}
                    </span>
                    <span className="badge b-blue">{currentQ.points || 10} pts</span>
                  </div>
                  <span className="txs tm">
                    Item {stepIndex + 1} of {currentQuestions.length}
                  </span>
                </div>

                {/* Question Task Heading */}
                <h2 style={{ fontSize: "1.2rem", margin: "0 0 16px", lineHeight: 1.5 }}>
                  {currentQ.task || currentQ.question}
                </h2>

                {/* In-Lab Procedure Details */}
                {activePhase === "inlab" && (
                  <div className="mb20">
                    {currentQ.instruction && (
                      <div
                        className="card p16 mb12"
                        style={{ background: "#F8FAFC", borderLeft: "4px solid #2563EB" }}
                      >
                        <div className="txs fw7 tm uppercase mb2">Instructions:</div>
                        <p style={{ margin: 0, lineHeight: 1.6 }}>{currentQ.instruction}</p>
                      </div>
                    )}
                    {currentQ.expectedOutput && (
                      <div
                        className="card p12 mb16"
                        style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}
                      >
                        <strong style={{ color: "#065F46" }}>Expected Output: </strong>
                        <span style={{ color: "#166534" }}>{currentQ.expectedOutput}</span>
                      </div>
                    )}

                    {/* Step Completion Checkbox */}
                    <div className="fac gap8 mb16">
                      <input
                        type="checkbox"
                        id={`check_${currentQ.id}`}
                        style={{ width: 20, height: 20, cursor: "pointer" }}
                        checked={!!inlabCompleted[currentQ.id]}
                        onChange={(e) =>
                          setInlabCompleted((prev) => ({
                            ...prev,
                            [currentQ.id]: e.target.checked,
                          }))
                        }
                      />
                      <label htmlFor={`check_${currentQ.id}`} style={{ cursor: "pointer", fontWeight: 600 }}>
                        {inlabCompleted[currentQ.id]
                          ? "Step Completed & Verified"
                          : "Mark Step as Completed"}
                      </label>
                    </div>

                    {/* Proof of Work File Upload */}
                    <div
                      className="card p16"
                      style={{ background: "#FAFAFA", border: "1.5px dashed #CBD5E1" }}
                    >
                      <div className="txs fw7 tm uppercase mb4">Required Proof of Work</div>
                      <div className="txs tm mb8">
                        Upload screenshot, photo of circuit/hardware, or terminal telemetry verification:
                      </div>
                      <input
                        type="file"
                        className="form-control mb8"
                        onChange={(e) => handleProofUpload(currentQ.id, e)}
                      />
                      {proofs[currentQ.id] && (
                        <div className="txs fw7" style={{ color: "#16A34A" }}>
                          Attached: {proofs[currentQ.id].name} ({proofs[currentQ.id].size})
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Multiple Choice Options */}
                {currentQ.type === "multiple_choice" && currentQ.options && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      margin: "20px 0",
                    }}
                  >
                    {Object.entries(currentQ.options).map(([optKey, optVal]) => {
                      const isSelected = answers[currentQ.id] === optKey;
                      return (
                        <div
                          key={optKey}
                          onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optKey }))}
                          style={{
                            padding: "12px 16px",
                            borderRadius: 8,
                            cursor: "pointer",
                            border: isSelected ? "2px solid #2563EB" : "1px solid #E2E8F0",
                            backgroundColor: isSelected ? "#EFF6FF" : "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                          }}
                        >
                          <span
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: "50%",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: isSelected ? "#2563EB" : "#E2E8F0",
                              color: isSelected ? "#FFFFFF" : "#334155",
                              fontWeight: 700,
                              fontSize: "0.82rem",
                            }}
                          >
                            {optKey.toUpperCase()}
                          </span>
                          <span style={{ fontSize: "0.95rem" }}>{optVal}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Short Answer / Essay Input */}
                {(currentQ.type === "short_answer" ||
                  currentQ.type === "essay" ||
                  !currentQ.type) &&
                  activePhase !== "inlab" && (
                    <div style={{ margin: "20px 0" }}>
                      <label className="txs fw7 tm uppercase block mb4">
                        Your Response / Analysis:
                      </label>
                      <textarea
                        className="form-control"
                        rows={4}
                        placeholder="Type your response here..."
                        value={answers[currentQ.id] || ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                        }
                      />
                    </div>
                  )}

                {/* Navigation Buttons: Previous & Next */}
                <div className="fb fac mt24 pt16" style={{ borderTop: "1px solid #E2E8F0" }}>
                  <button
                    className="btn btn-outline"
                    onClick={handlePrev}
                    disabled={stepIndex === 0}
                  >
                    ← Previous
                  </button>

                  <button className="btn btn-primary" onClick={handleNext}>
                    {stepIndex < currentQuestions.length - 1
                      ? "Next Question →"
                      : activePhase === "postlab"
                      ? "Review & Submit →"
                      : `Complete ${activePhase.toUpperCase()} →`}
                  </button>
                </div>
              </div>
            ) : showSummary ? (
              /* Section Review & Completion Screen */
              <div className="card p28 text-center fade-in">
                <div style={{ fontSize: "3rem", marginBottom: 12 }}></div>
                <h2 style={{ margin: "0 0 8px" }}>Laboratory Exercise Completed!</h2>
                <p className="tm" style={{ maxWidth: 520, margin: "0 auto 24px" }}>
                  You have answered all questions and documented proof of work across Pre-Lab,
                  In-Lab, and Post-Lab for <strong>{activeBlock.topic}</strong>.
                </p>

                <div className="fac gap12" style={{ justifyContent: "center" }}>
                  <button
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
          </div>
        )}
      </main>
    </div>
  );
}
