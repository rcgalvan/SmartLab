import { useState, useEffect } from "react";
import { getAllCourses, getCourseByCode } from "../constants/courseSyllabusData";
import { fetchCourses, fetchWeekBlocks, fetchLabManual, subscribeCourseManual } from "../services/courseWeekBlocksService";
import { exportLabToPdf, exportLabToDocx } from "../services/labExportService";
import Sidebar from "./Sidebar";
import BackButton from "./common/BackButton";
import { useRouter } from "../hooks/useRouter";
import { ROUTES } from "../routes/routeConfig";
import StudentManualDocument from "./manual/StudentManualDocument";
import SchoolYearFilter from "./common/SchoolYearFilter";
import { getActiveSchoolYear } from "../dataLayer";

const DEFAULT_STUDENT_SIDEBAR = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "🏠", label: "Dashboard" },
      { key: "subjects", icon: "📚", label: "Subjects" },
      { key: "manuals", icon: "📑", label: "Lab Manuals" },
      { key: "activities", icon: "📋", label: "Activities" },
      { key: "enroll", icon: "🔑", label: "Join Subject" },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "results", icon: "📊", label: "My Results" },
      { key: "logout", icon: "🚪", label: "Logout" },
    ],
  },
];

export default function StudentManualsView({ user, setPage, sidebar, selectedSchoolYear }) {
  const router = useRouter();
  const [selectedSyId, setSelectedSyId] = useState(() => selectedSchoolYear?.id || getActiveSchoolYear().id);
  const [courses, setCourses] = useState([]);
  const [selectedCourseCode, setSelectedCourseCode] = useState(null);
  const [weekBlocks, setWeekBlocks] = useState([]);
  const [blockManuals, setBlockManuals] = useState({}); // { [blockId]: manualData }
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [loading, setLoading] = useState(false);

  // Interactive Runner State (ONE AT A TIME)
  const [interactiveMode, setInteractiveMode] = useState(false);
  const [activePhase, setActivePhase] = useState("prelab"); // "prelab" | "inlab" | "postlab"
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [qId]: answer }
  const [inlabCompleted, setInlabCompleted] = useState({}); // { [qId]: boolean }
  const [proofs, setProofs] = useState({}); // { [qId]: { name, type, uploadedAt } }
  const [submittedPhases, setSubmittedPhases] = useState({}); // { [phase]: boolean }
  const [showSummary, setShowSummary] = useState(false);

  // Load courses
  useEffect(() => {
    async function load() {
      setLoading(true);
      const list = await fetchCourses();
      setCourses(list);
      if (list.length > 0 && !selectedCourseCode) {
        setSelectedCourseCode(list[0].code);
      }
      setLoading(false);
    }
    load();
  }, []);

  // Load week-blocks & subscribe to real-time manuals for selected course
  useEffect(() => {
    if (!selectedCourseCode) return;
    const unsubs = [];

    async function loadBlocks() {
      setLoading(true);
      setSelectedBlockId(null);
      setInteractiveMode(false);
      const blocks = await fetchWeekBlocks(selectedCourseCode);
      setWeekBlocks(blocks);

      // Attach real-time Firestore listeners for each week-block manual
      // so student views update instantly when an instructor publishes
      blocks.forEach((b) => {
        const unsub = subscribeCourseManual(selectedCourseCode, b.blockId, (m) => {
          setBlockManuals((prev) => ({ ...prev, [b.blockId]: m }));
        });
        unsubs.push(unsub);
      });
      setLoading(false);
    }

    loadBlocks();

    // Properly unsubscribe when course changes or component unmounts
    return () => {
      unsubs.forEach((u) => {
        try { u(); } catch (e) {}
      });
    };
  }, [selectedCourseCode]);

  const activeCourse = courses.find((c) => c.code === selectedCourseCode) || getCourseByCode(selectedCourseCode);
  const activeBlock = weekBlocks.find((b) => b.blockId === selectedBlockId);
  const activeManual = selectedBlockId ? blockManuals[selectedBlockId] : null;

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

  // PDF Export
  const handleExportPdf = () => {
    if (!activeManual || !activeCourse || !activeBlock) return;
    exportLabToPdf({
      topic: {
        title: activeBlock.topic,
        weekLabel: activeBlock.weekLabel,
        header: {
          courseCode: activeCourse.code,
          courseTitle: activeCourse.title,
          credit: activeCourse.units,
          prerequisite: activeCourse.prerequisite,
        },
        labMeta: {
          assessmentTask: activeManual.assessmentTask || activeBlock.assessmentTasks[0] || "Laboratory Exercise",
          week: activeBlock.weekLabel,
          labHours: activeBlock.labHours,
          topic: activeBlock.topic,
          subtopics: activeBlock.subtopics,
          teachingActivity: "Lecture-Demonstration / Hands-on Lab",
        },
      },
      subject: {
        code: activeCourse.code,
        name: activeCourse.title,
      },
      questions: {
        prelab: activeManual.preLab || [],
        inlab: activeManual.inLab || [],
        postlab: activeManual.postLab || [],
      },
      section: "complete",
      isInstructorCopy: false,
      includeVisionMission: true,
    });
  };

  // Word Export
  const handleExportDocx = async () => {
    if (!activeManual || !activeCourse || !activeBlock) return;
    await exportLabToDocx({
      topic: {
        title: activeBlock.topic,
        weekLabel: activeBlock.weekLabel,
        header: {
          courseCode: activeCourse.code,
          courseTitle: activeCourse.title,
          credit: activeCourse.units,
          prerequisite: activeCourse.prerequisite,
        },
        labMeta: {
          assessmentTask: activeManual.assessmentTask || activeBlock.assessmentTasks[0] || "Laboratory Exercise",
          week: activeBlock.weekLabel,
          labHours: activeBlock.labHours,
          topic: activeBlock.topic,
          subtopics: activeBlock.subtopics,
          teachingActivity: "Lecture-Demonstration / Hands-on Lab",
        },
      },
      subject: {
        code: activeCourse.code,
        name: activeCourse.title,
      },
      questions: {
        prelab: activeManual.preLab || [],
        inlab: activeManual.inLab || [],
        postlab: activeManual.postLab || [],
      },
      section: "complete",
      isInstructorCopy: false,
      includeVisionMission: true,
    });
  };

  // Proof mock upload for interactive tasks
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
      // Completed current phase!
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
        <Sidebar items={DEFAULT_STUDENT_SIDEBAR} active="manuals" onNav={setPage} />
      )}
      <main className="main fade-in" style={{ paddingBottom: 60 }}>
        {/* Back Button */}
        <BackButton
          label={interactiveMode ? "Back to Manual Overview" : selectedBlockId ? "Back to Course Timeline" : "Back to Dashboard"}
          fallback={ROUTES.STUDENT.DASHBOARD}
          onBack={() => {
            if (interactiveMode) setInteractiveMode(false);
            else if (selectedBlockId) setSelectedBlockId(null);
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
              <span className="fw7">{activeCourse?.code}</span>
              {activeBlock && (
                <>
                  <span>›</span>
                  <span className="fw7 text-primary">{activeBlock.weekLabel}</span>
                </>
              )}
            </div>
            <h1 style={{ margin: 0 }}>📚 Official Laboratory Manuals</h1>
            <p className="txs tm" style={{ margin: "2px 0 0" }}>
              Explore official weekly laboratory manuals. Only published manuals can be viewed and completed.
            </p>
          </div>

          <SchoolYearFilter
            selectedYearId={selectedSyId}
            onChange={(sy) => setSelectedSyId(sy.id)}
            showManageButton={false}
          />
        </div>

        {/* Course Selection Cards */}
        {!selectedBlockId && !interactiveMode && (
          <div className="mb24">
            <div className="txs fw7 uppercase tm mb8">Select Syllabus Course</div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 12,
              }}
            >
              {courses.map((c) => {
                const isSelected = c.code === selectedCourseCode;
                return (
                  <div
                    key={c.code}
                    className={"card p12" + (isSelected ? " border-primary" : "")}
                    onClick={() => setSelectedCourseCode(c.code)}
                    style={{
                      cursor: "pointer",
                      border: isSelected ? "2px solid #2563EB" : "1px solid var(--border, #E2E8F0)",
                      backgroundColor: isSelected ? "#F0F7FF" : "var(--bgc, #FFFFFF)",
                      borderRadius: 10,
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div className="fb fac mb4">
                      <span className="badge b-blue font-bold">{c.code}</span>
                      <span className="txs tm">{c.units || "3 Units"}</span>
                    </div>
                    <div className="fw7" style={{ fontSize: "0.95rem", color: "var(--t0, #0F172A)" }}>
                      {c.title}
                    </div>
                    {c.prerequisite && c.prerequisite !== "None" && (
                      <div className="txs tm mt4">Prereq: {c.prerequisite}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* VIEW 1: STUDENT TIMELINE OF WEEK-BLOCKS (PUBLISHED MANUALS ONLY)     */}
        {/* ==================================================================== */}
        {!selectedBlockId && !interactiveMode && activeCourse && (
          <div className="card">
            <div className="card-h fb fac">
              <div>
                <h2 style={{ margin: 0, fontSize: "1.2rem" }}>
                  {activeCourse.code}: {activeCourse.title}
                </h2>
                <div className="txs tm mt2">
                  Timeline of Syllabus Week-Blocks • Exam rows are not included
                </div>
              </div>
            </div>

            <div className="card-b" style={{ padding: "16px 20px" }}>
              {loading ? (
                <div className="p24 text-center tm">Loading week blocks...</div>
              ) : weekBlocks.length === 0 ? (
                <div className="empty">
                  <div className="ei">🔬</div>
                  <h3>No Lab Blocks Posted</h3>
                  <p>Check back later when your instructor posts activities.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {weekBlocks.map((b) => {
                    const manual = blockManuals[b.blockId];
                    const isPublished = manual && manual.status === "published";
                    const hrsBadge = `${b.lecHours !== null && b.lecHours !== undefined ? b.lecHours + " lec / " : ""}${b.labHours} lab hrs`;

                    return (
                      <div
                        key={b.blockId}
                        className={"card" + (isPublished ? " hover-lift" : "")}
                        onClick={isPublished ? () => setSelectedBlockId(b.blockId) : undefined}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "16px 20px",
                          borderRadius: 8,
                          borderLeft: isPublished ? "5px solid #10B981" : "5px solid #CBD5E1",
                          cursor: isPublished ? "pointer" : "not-allowed",
                          backgroundColor: isPublished ? "#F0FDF4" : "#F8FAFC",
                          opacity: isPublished ? 1 : 0.72,
                          flexWrap: "wrap",
                          gap: 12,
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 260 }}>
                          <div className="fac gap8 mb4">
                            <span className="badge b-blue fw7">{b.weekLabel}</span>
                            <span className="badge b-gray">{hrsBadge}</span>
                            <span className={"badge " + (isPublished ? "b-green" : "b-gray")}>
                              {isPublished ? "● Published Manual" : "🔒 Not Yet Published"}
                            </span>
                          </div>
                          <h3 style={{ margin: "4px 0 6px", fontSize: "1.05rem" }}>
                            {b.topic}
                          </h3>
                          <div className="fac gap6" style={{ flexWrap: "wrap" }}>
                            {(b.subtopics || []).slice(0, 5).map((s, i) => (
                              <span
                                key={i}
                                style={{
                                  fontSize: "0.74rem",
                                  padding: "2px 8px",
                                  background: isPublished ? "#DCFCE7" : "#E2E8F0",
                                  borderRadius: 4,
                                  color: "#334155",
                                }}
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          {isPublished ? (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBlockId(b.blockId);
                              }}
                            >
                              Open Manual →
                            </button>
                          ) : (
                            <span className="txs tm italic">Available once published</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* VIEW 2: OPEN PUBLISHED MANUAL (PUBLICATION-GRADE STUDENT DOCUMENT)   */}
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
        {/* VIEW 3: INTERACTIVE LAB RUNNER (QUESTIONS ONE AT A TIME)             */}
        {/* ==================================================================== */}
        {interactiveMode && activeManual && (
          <div>
            {/* Header Bar */}
            <div className="card mb16 p16 fb fac" style={{ flexWrap: "wrap", gap: 10 }}>
              <div>
                <span className="badge b-blue mr6">{activeCourse.code}</span>
                <strong style={{ fontSize: "1.05rem" }}>{activeBlock.weekLabel}: {activeBlock.topic}</strong>
              </div>
              <div className="fac gap8">
                <span className="badge b-gray">
                  Phase: {activePhase.toUpperCase()}
                </span>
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
                    {isDone ? "✓ " : ""}{p.toUpperCase()} ({getPhaseQuestions(p).length})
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
                    <span className="badge b-gray">Subtopic: {currentQ.subtopic || activeBlock.topic}</span>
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
                      <div className="card p16 mb12" style={{ background: "#F8FAFC", borderLeft: "4px solid #2563EB" }}>
                        <div className="txs fw7 tm uppercase mb2">Instructions:</div>
                        <p style={{ margin: 0, lineHeight: 1.6 }}>{currentQ.instruction}</p>
                      </div>
                    )}
                    {currentQ.expectedOutput && (
                      <div className="card p12 mb16" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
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
                          setInlabCompleted((prev) => ({ ...prev, [currentQ.id]: e.target.checked }))
                        }
                      />
                      <label htmlFor={`check_${currentQ.id}`} style={{ cursor: "pointer", fontWeight: 600 }}>
                        {inlabCompleted[currentQ.id] ? "✓ Step Completed & Verified" : "Mark Step as Completed"}
                      </label>
                    </div>

                    {/* Proof of Work File Upload */}
                    <div className="card p16" style={{ background: "#FAFAFA", border: "1.5px dashed #CBD5E1" }}>
                      <div className="txs fw7 tm uppercase mb4">📌 Required Proof of Work</div>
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
                          ✓ Attached: {proofs[currentQ.id].name} ({proofs[currentQ.id].size})
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Multiple Choice Options */}
                {currentQ.type === "multiple_choice" && currentQ.options && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "20px 0" }}>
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
                {(currentQ.type === "short_answer" || currentQ.type === "essay" || !currentQ.type) && activePhase !== "inlab" && (
                  <div style={{ margin: "20px 0" }}>
                    <label className="txs fw7 tm uppercase block mb4">Your Response / Analysis:</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      placeholder="Type your response here..."
                      value={answers[currentQ.id] || ""}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))}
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
                <div style={{ fontSize: "3rem", marginBottom: 12 }}>🎉</div>
                <h2 style={{ margin: "0 0 8px" }}>Laboratory Exercise Completed!</h2>
                <p className="tm" style={{ maxWidth: 520, margin: "0 auto 24px" }}>
                  You have answered all questions and documented proof of work across Pre-Lab, In-Lab, and Post-Lab for <strong>{activeBlock.topic}</strong>.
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
                    ✅ Submit Laboratory Exercise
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
