import { useState, useEffect, useRef } from "react";
import "./manualStyles.css";
import { saveLabManual, publishLabManual, unpublishLabManual } from "../../services/courseWeekBlocksService";
import {
  exportInstructorManualDocx,
  exportStudentManualDocx,
  exportBothManualVersionsDocx,
  exportInstructorManualPdf,
  exportStudentManualPdf,
} from "../../services/labExportService";
import LabSheetHeader from "../LabSheetHeader";
import GradingRubricCard from "../GradingRubricCard";

const DEFAULT_STEPS = [
  {
    t: "Part 1 (Week 1): Execute hands-on investigation of Computer Systems (Von Neumann architectural tracing)",
    task: "Part 1 (Week 1): Execute hands-on investigation of Computer Systems (Von Neumann architectural tracing)",
    i: "Step 1: Configure test harness and parameters for “Computer Systems”. Carry out physical or software actions aligned with “Von Neumann architectural tracing and CPU clock frequency vs transistor density Moore’s Law benchmarking”. Verify measurements, signal waveforms, or data structures, recording all milestone telemetry into the laboratory log.",
    instruction: "Step 1: Configure test harness and parameters for “Computer Systems”. Carry out physical or software actions aligned with “Von Neumann architectural tracing and CPU clock frequency vs transistor density Moore’s Law benchmarking”. Verify measurements, signal waveforms, or data structures, recording all milestone telemetry into the laboratory log.",
    g: "Verified system state or measurement recorded in the lab log.",
    expectedOutput: "Verified system state or measurement recorded in the lab log.",
    v: "",
    verificationCriteria: "",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Part 1 (Week 1): Execute hands-on investigation of Computer System Elements",
    task: "Part 1 (Week 1): Execute hands-on investigation of Computer System Elements",
    i: "Step 2: Identify and document each major element of the system under test.",
    instruction: "Step 2: Identify and document each major element of the system under test.",
    g: "",
    expectedOutput: "",
    v: "",
    verificationCriteria: "",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Part 1 (Week 1): Trace instruction flow through the CPU",
    task: "Part 1 (Week 1): Trace instruction flow through the CPU",
    i: "Step 3: Follow a sample instruction from memory to execution.",
    instruction: "Step 3: Follow a sample instruction from memory to execution.",
    g: "",
    expectedOutput: "",
    v: "",
    verificationCriteria: "",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Part 1 (Week 1): Benchmark clock frequency across CPU generations",
    task: "Part 1 (Week 1): Benchmark clock frequency across CPU generations",
    i: "Step 4: Collect clock frequency data and tabulate the results.",
    instruction: "Step 4: Collect clock frequency data and tabulate the results.",
    g: "",
    expectedOutput: "",
    v: "",
    verificationCriteria: "",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Part 1 (Week 1): Plot transistor density against time",
    task: "Part 1 (Week 1): Plot transistor density against time",
    i: "Step 5: Chart transistor count per year against Moore’s Law.",
    instruction: "Step 5: Chart transistor count per year against Moore’s Law.",
    g: "",
    expectedOutput: "",
    v: "",
    verificationCriteria: "",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Part 1 (Week 1): Summarize findings in the laboratory log",
    task: "Part 1 (Week 1): Summarize findings in the laboratory log",
    i: "Step 6: Consolidate telemetry and conclusions into the final log entry.",
    instruction: "Step 6: Consolidate telemetry and conclusions into the final log entry.",
    g: "",
    expectedOutput: "",
    v: "",
    verificationCriteria: "",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
];

function gr(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}

export default function InstructorManualEditor({
  manual: initialManual,
  activeCourse,
  block: initialBlock,
  onClose,
  onRegenerate,
}) {
  const [manual, setManual] = useState(initialManual);
  const blk = manual._block || initialBlock;

  const normalizeInitialSteps = () => {
    const raw = manual.inLab;
    if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_STEPS;
    return raw.map((s, idx) => ({
      id: s.id || idx + 1,
      t: s.t || s.task || `Part 1 (Week 1): Step ${idx + 1}`,
      task: s.task || s.t || `Part 1 (Week 1): Step ${idx + 1}`,
      i: s.i || s.instruction || "",
      instruction: s.instruction || s.i || "",
      g: s.g || s.expectedOutput || "",
      expectedOutput: s.expectedOutput || s.g || "",
      v: s.v || s.verificationCriteria || "",
      verificationCriteria: s.verificationCriteria || s.v || "",
      a: s.a || s.instructorNotes || "",
      instructorNotes: s.instructorNotes || s.a || "",
      part: s.part || "Part 1 (Week 1)",
      type: s.type || s.activityType || "Hands-on Exercise",
      activityType: s.activityType || s.type || "Hands-on Exercise",
      pts: Number(s.pts !== undefined ? s.pts : s.points) || 10,
      points: Number(s.points !== undefined ? s.points : s.pts) || 10,
    }));
  };

  const [steps, setSteps] = useState(normalizeInitialSteps);
  const [sel, setSel] = useState(0);
  const [activeSec, setActiveSec] = useState(0);
  const [rightTab, setRightTab] = useState("s"); // "s" | "m"

  const [labFocus, setLabFocus] = useState(
    manual.labFocus ||
      "Von Neumann architectural tracing and CPU clock frequency vs transistor density Moore’s Law benchmarking"
  );
  const [labHours, setLabHours] = useState(manual.labHours || blk?.labHours || 6);
  const [assessmentTask, setAssessmentTask] = useState(
    manual.assessmentTask || blk?.assessmentTasks?.[0] || "Laboratory Exercise 1"
  );

  const [saveStatus, setSaveStatus] = useState("✓ Saved");
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(null); // null | "instructor" | "student"

  const saveTimerRef = useRef(null);

  const triggerSaved = () => {
    setSaveStatus("Saving…");
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setSaveStatus("✓ Saved");
    }, 700);
  };

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".dd")) {
        setPreviewOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // Auto-resize active textareas
  useEffect(() => {
    const textareas = document.querySelectorAll(".cms-editor-root textarea");
    textareas.forEach((ta) => gr(ta));
  }, [sel, rightTab, activeSec, steps.length, previewMode]);

  const sectionsList = [
    ["In-Lab Procedures", steps.length],
    ["Pre-Lab Readiness", manual.preLab?.length || 6],
    ["Post-Lab Reflections", manual.postLab?.length || 3],
    ["Course Wrap-up", 1],
  ];

  const curStep = steps[sel] || steps[0] || {};

  const handleStepChange = (k, field, val) => {
    setSteps((prev) => {
      const copy = [...prev];
      const target = { ...copy[k] };
      target[field] = val;
      if (field === "t") target.task = val;
      if (field === "i") target.instruction = val;
      if (field === "g") target.expectedOutput = val;
      if (field === "v") target.verificationCriteria = val;
      if (field === "a") target.instructorNotes = val;
      if (field === "type") target.activityType = val;
      if (field === "pts") target.points = Number(val) || 0;
      copy[k] = target;
      return copy;
    });
    triggerSaved();
  };

  const pick = (k) => {
    setSel(k);
    triggerSaved();
  };

  const moveStep = (k, dir) => {
    const targetIdx = k + dir;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      const temp = copy[k];
      copy[k] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
    setSel(targetIdx);
    triggerSaved();
  };

  const duplicateStep = (k) => {
    setSteps((prev) => {
      const copy = [...prev];
      const cloned = JSON.parse(JSON.stringify(copy[k]));
      cloned.id = Date.now();
      copy.splice(k + 1, 0, cloned);
      return copy;
    });
    setSel(k + 1);
    triggerSaved();
  };

  const deleteStep = (k) => {
    if (steps.length <= 1) return;
    setSteps((prev) => {
      const copy = [...prev];
      copy.splice(k, 1);
      return copy;
    });
    setSel((prev) => Math.min(prev, steps.length - 2));
    triggerSaved();
  };

  const addStep = () => {
    const newStep = {
      id: Date.now(),
      t: "Part 1 (Week 1): New step",
      task: "Part 1 (Week 1): New step",
      i: "",
      instruction: "",
      g: "",
      expectedOutput: "",
      v: "",
      verificationCriteria: "",
      a: "",
      instructorNotes: "",
      part: steps[sel]?.part || "Part 1 (Week 1)",
      type: "Hands-on Exercise",
      activityType: "Hands-on Exercise",
      pts: 10,
      points: 10,
    };
    setSteps((prev) => [...prev, newStep]);
    const nextIdx = steps.length;
    setSel(nextIdx);
    triggerSaved();
    setTimeout(() => {
      const el = document.getElementById(`blk_${nextIdx}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const applyFormat = (k, prefix, suffix = "") => {
    const el = document.getElementById(`i_ta_${k}`);
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = el.value;
    const before = text.substring(0, start);
    const selected = text.substring(start, end) || "formatted text";
    const after = text.substring(end);
    const updated = `${before}${prefix}${selected}${suffix}${after}`;

    handleStepChange(k, "i", updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
      gr(el);
    }, 0);
  };

  /* ── Export Packager ── */
  const getExportData = (isInstructor = true) => {
    const packagedInLab = steps.map((s, idx) => ({
      ...s,
      step: idx + 1,
      task: s.t || s.task,
      instruction: s.i || s.instruction,
      expectedOutput: s.g || s.expectedOutput,
      verificationCriteria: s.v || s.verificationCriteria,
      instructorNotes: s.a || s.instructorNotes,
      part: s.part,
      activityType: s.type || s.activityType,
      points: Number(s.pts || s.points) || 10,
    }));

    return {
      topic: {
        title: blk?.topic || "Laboratory Topic",
        weekLabel: blk?.weekLabel || "Weeks 1–2",
        header: {
          courseCode: activeCourse?.code || "INTE1015",
          courseTitle: activeCourse?.title || "Introduction to Computing",
          credit: activeCourse?.units || 3,
          prerequisite: activeCourse?.prerequisite || "None",
        },
        labMeta: {
          assessmentTask: assessmentTask || "Laboratory Exercise 1",
          week: blk?.weekLabel || "Weeks 1–2",
          labHours: Number(labHours) || 6,
          topic: blk?.topic || "Laboratory Topic",
          subtopics: blk?.subtopics || [],
          teachingActivity: "Lecture-Demonstration / Hands-on Lab",
        },
      },
      subject: {
        code: activeCourse?.code || "INTE1015",
        name: activeCourse?.title || "Introduction to Computing",
      },
      questions: {
        prelab: manual.preLab || [],
        inlab: packagedInLab,
        postlab: manual.postLab || [],
      },
      section: "complete",
      isInstructorCopy: isInstructor,
      includeVisionMission: true,
    };
  };

  const handleExportInstructorDocx = () => {
    setExportOpen(false);
    exportInstructorManualDocx(getExportData(true));
  };
  const handleExportStudentDocx = () => {
    setExportOpen(false);
    exportStudentManualDocx(getExportData(false));
  };
  const handleExportBothDocx = () => {
    setExportOpen(false);
    exportBothManualVersionsDocx(getExportData(true));
  };
  const handleExportInstructorPdf = () => {
    setExportOpen(false);
    exportInstructorManualPdf(getExportData(true));
  };
  const handleExportStudentPdf = () => {
    setExportOpen(false);
    exportStudentManualPdf(getExportData(false));
  };

  const packageCurrentManual = () => ({
    ...manual,
    labFocus,
    labHours: Number(labHours) || 6,
    assessmentTask,
    inLab: steps.map((s, idx) => ({
      ...s,
      id: s.id || idx + 1,
      step: idx + 1,
      task: s.t || s.task,
      t: s.t || s.task,
      instruction: s.i || s.instruction,
      i: s.i || s.instruction,
      expectedOutput: s.g || s.expectedOutput,
      g: s.g || s.expectedOutput,
      verificationCriteria: s.v || s.verificationCriteria,
      v: s.v || s.verificationCriteria,
      instructorNotes: s.a || s.instructorNotes,
      a: s.a || s.instructorNotes,
      part: s.part || "Part 1 (Week 1)",
      type: s.type || s.activityType || "Hands-on Exercise",
      activityType: s.type || s.activityType || "Hands-on Exercise",
      pts: Number(s.pts || s.points) || 10,
      points: Number(s.pts || s.points) || 10,
    })),
    updatedAt: new Date().toISOString(),
  });

  const handleSaveDraft = async () => {
    if (!activeCourse || !blk) return;
    try {
      setIsSavingDraft(true);
      const pkg = packageCurrentManual();
      await saveLabManual(activeCourse.code, blk.blockId, pkg);
      setManual(pkg);
      setSaveStatus("✓ Saved");
    } catch (err) {
      alert("Failed to save draft: " + err.message);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    if (!activeCourse || !blk) return;
    if (!window.confirm(`Publish this laboratory manual to all students enrolled in ${activeCourse.code}?`)) {
      return;
    }
    try {
      setIsSavingDraft(true);
      const pkg = packageCurrentManual();
      const updated = await publishLabManual(activeCourse.code, blk.blockId, pkg);
      setManual((prev) => ({ ...prev, ...pkg, status: "published", publishedAt: updated.publishedAt }));
      setSaveStatus("✓ Saved");
    } catch (err) {
      alert("Failed to publish: " + err.message);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleRevertDraft = async () => {
    if (!activeCourse || !blk) return;
    if (!window.confirm("Revert this manual to private Draft status? Students will no longer see it until republished.")) {
      return;
    }
    try {
      setIsSavingDraft(true);
      await unpublishLabManual(activeCourse.code, blk.blockId);
      setManual((prev) => ({ ...prev, status: "draft" }));
      setSaveStatus("✓ Saved");
    } catch (err) {
      alert("Failed to revert: " + err.message);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const isPublished = manual.status === "published";

  return (
    <div className="cms-editor-root">
      {/* 1. Header */}
      <div className="hd">🎓 SmartLab – STI West Negros University</div>

      {/* 2. Top Action Toolbar */}
      <div className="top">
        <button className="b gh" onClick={onClose}>
          ← Courses
        </button>
        <div className="ttl">
          <b>
            {activeCourse?.code || "INTE1015"} • {blk?.weekLabel || "Weeks 1–2"}
          </b>
          <small>{activeCourse?.title || "Introduction to Computing"}</small>
        </div>
        <span className="pill">{isPublished ? "● Published" : "🔒 Private draft"}</span>
        <span className={`save ${saveStatus === "✓ Saved" ? "ok" : ""}`} id="sv">
          {saveStatus}
        </span>
        <span className="sp"></span>

        {onRegenerate && (
          <button className="b gh" onClick={() => onRegenerate(blk)} title="Re-generate content with AI">
            🔄 Re-gen
          </button>
        )}

        <div className="dd">
          <button className="b" data-dd onClick={(e) => { e.stopPropagation(); setPreviewOpen(!previewOpen); setExportOpen(false); }}>
            Preview ▾
          </button>
          <div className={`mn ${previewOpen ? "open" : ""}`}>
            <button onClick={() => { setPreviewOpen(false); setPreviewMode("instructor"); }}>
              Instructor copy
            </button>
            <button onClick={() => { setPreviewOpen(false); setPreviewMode("student"); }}>
              Student copy
            </button>
          </div>
        </div>

        <div className="dd">
          <button className="b" data-dd onClick={(e) => { e.stopPropagation(); setExportOpen(!exportOpen); setPreviewOpen(false); }}>
            Export ▾
          </button>
          <div className={`mn ${exportOpen ? "open" : ""}`}>
            <button onClick={handleExportInstructorDocx}>Instructor (.docx)</button>
            <button onClick={handleExportStudentDocx}>Student (.docx)</button>
            <button onClick={handleExportBothDocx}>Both (.docx)</button>
            <button onClick={handleExportInstructorPdf}>PDF (Key)</button>
            <button onClick={handleExportStudentPdf}>PDF (Student)</button>
          </div>
        </div>

        <button className="b s" onClick={handleSaveDraft} disabled={isSavingDraft}>
          💾 Save draft
        </button>

        {isPublished ? (
          <button className="b p" onClick={handleRevertDraft} disabled={isSavingDraft}>
            ↩️ Revert to Draft
          </button>
        ) : (
          <button className="b p" onClick={handlePublish} disabled={isSavingDraft}>
            🚀 Publish
          </button>
        )}
      </div>

      {/* ── PREVIEW MODE OVERLAY (WHEN INSTRUCTOR OR STUDENT PREVIEW IS SELECTED) ── */}
      {previewMode ? (
        <div className="cms-preview-overlay">
          <div className="cms-preview-card">
            <div className="fb fac mb16" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 14 }}>
              <div>
                <span className="pill" style={{ background: previewMode === "instructor" ? "#fef3c7" : "#e0f2fe", color: previewMode === "instructor" ? "#b45309" : "#0369a1", borderColor: "transparent" }}>
                  {previewMode === "instructor" ? "📘 INSTRUCTOR PREVIEW (WITH ANSWER KEY & VERIFICATION)" : "📗 STUDENT PREVIEW (WITHOUT ANSWER KEY)"}
                </span>
                <h2 style={{ margin: "8px 0 0", fontSize: 20 }}>
                  {activeCourse?.code} • {blk?.weekLabel}: {blk?.topic}
                </h2>
              </div>
              <button className="b" onClick={() => setPreviewMode(null)}>
                ← Back to Editor
              </button>
            </div>

            {/* In-Lab Steps Preview */}
            <div style={{ marginBottom: 28 }}>
              <h3 style={{ fontSize: 17, marginBottom: 14, color: "var(--navy)" }}>
                ⚙️ In-Lab Procedures
              </h3>
              {steps.map((s, idx) => (
                <div key={idx} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 10, padding: 18, marginBottom: 16 }}>
                  <div className="fb fac mb8">
                    <span className="tag" style={{ margin: 0 }}>
                      Step {idx + 1} • {s.type} • {s.pts} pts
                    </span>
                    <span style={{ fontSize: 12, color: "var(--mut)" }}>{s.part}</span>
                  </div>
                  <h4 style={{ margin: "4px 0 8px", fontSize: 16 }}>{s.t}</h4>
                  <div style={{ fontSize: 14, lineHeight: 1.7, color: "var(--tx)", whiteSpace: "pre-wrap", marginBottom: 12 }}>
                    {s.i}
                  </div>

                  {s.g && (
                    <div style={{ background: "#f0fdf4", borderLeft: "4px solid var(--g)", padding: "10px 14px", borderRadius: 6, marginBottom: 8, fontSize: 13 }}>
                      <strong style={{ color: "var(--g)" }}>Expected Output:</strong> {s.g}
                    </div>
                  )}

                  {previewMode === "instructor" ? (
                    <>
                      {s.v && (
                        <div style={{ background: "#f8fafc", borderLeft: "4px solid var(--v)", padding: "10px 14px", borderRadius: 6, marginBottom: 8, fontSize: 13 }}>
                          <strong style={{ color: "var(--v)" }}>Verification Criteria:</strong> {s.v}
                        </div>
                      )}
                      {s.a && (
                        <div style={{ background: "#fffbeb", borderLeft: "4px solid var(--a)", padding: "10px 14px", borderRadius: 6, fontSize: 13 }}>
                          <strong style={{ color: "var(--a)" }}>Instructor Notes (Private):</strong> {s.a}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ background: "var(--bg)", border: "1px dashed var(--line)", padding: "12px 14px", borderRadius: 6, fontSize: 13, color: "var(--mut)" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "not-allowed" }}>
                        <input type="checkbox" disabled />
                        <span style={{ fontWeight: 600 }}>Step Completed & Telemetry Verified</span>
                      </label>
                      <div style={{ fontStyle: "italic", marginTop: 4 }}>Student observations and results space...</div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <GradingRubricCard />
          </div>
        </div>
      ) : (
        /* 3. Three-Column CMS Grid */
        <div className="grid">
          {/* Left Sidebar */}
          <aside className="left">
            <div className="ph">Sections</div>
            <div id="secs">
              {sectionsList.map((sec, idx) => (
                <div
                  key={idx}
                  className={`sec ${activeSec === idx ? "on" : ""}`}
                  onClick={() => setActiveSec(idx)}
                >
                  <b style={{ fontWeight: "inherit" }}>{sec[0]}</b>
                  <span>{sec[1]}</span>
                </div>
              ))}
            </div>

            <div className="ol">
              <div className="ph">Outline</div>
              <div id="ol">
                {steps.map((d, k) => (
                  <div
                    key={k}
                    className={`oi ${k === sel ? "on" : ""}`}
                    onClick={() => {
                      pick(k);
                      const el = document.getElementById(`blk_${k}`);
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                  >
                    <i>{k + 1}</i>
                    <span>{d.t}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Central Document Canvas */}
          <main className="cv" id="cv">
            <div className="doc">
              <h1 id="h1">{sectionsList[activeSec][0]}</h1>
              <div className="sub" id="sb">
                {labHours} lab hours • Assessment: {assessmentTask}
              </div>

              {activeSec === 0 ? (
                <>
                  <div id="bl">
                    {steps.map((d, k) => (
                      <div
                        key={d.id || k}
                        id={`blk_${k}`}
                        className={`blk ${k === sel ? "sel" : ""}`}
                        onClick={() => {
                          if (sel !== k) pick(k);
                        }}
                      >
                        <div className="fl">
                          <button
                            type="button"
                            title="Move up"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStep(k, -1);
                            }}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            title="Move down"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStep(k, 1);
                            }}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateStep(k);
                            }}
                          >
                            ⧉
                          </button>
                          <button
                            type="button"
                            className="x"
                            title="Delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteStep(k);
                            }}
                          >
                            🗑
                          </button>
                        </div>

                        <div className="tag">
                          Step {k + 1} • {d.type.toLowerCase()} • {d.pts} pts
                        </div>

                        <textarea
                          id={`t_ta_${k}`}
                          className="ta t"
                          rows={1}
                          value={d.t}
                          onFocus={() => {
                            if (sel !== k) pick(k);
                          }}
                          onInput={(e) => {
                            handleStepChange(k, "t", e.target.value);
                            gr(e.target);
                          }}
                        />

                        <div className="rt">
                          <button type="button" onClick={() => applyFormat(k, "**", "**")}>
                            <b>B</b>
                          </button>
                          <button
                            type="button"
                            style={{ fontStyle: "italic" }}
                            onClick={() => applyFormat(k, "*", "*")}
                          >
                            I
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "### ", "")}>
                            H3
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "• ", "")}>
                            • List
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "1. ", "")}>
                            1. Number
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "`", "`")}>
                            &lt;/&gt; Code
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "💡 Note: ", "")}>
                            💡 Note
                          </button>
                        </div>

                        <textarea
                          id={`i_ta_${k}`}
                          className="ta i"
                          rows={2}
                          value={d.i}
                          onFocus={() => {
                            if (sel !== k) pick(k);
                          }}
                          onInput={(e) => {
                            handleStepChange(k, "i", e.target.value);
                            gr(e.target);
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <button className="add" id="ad" onClick={addStep}>
                    + Add step
                  </button>
                </>
              ) : (
                <div className="empty" id="emp">
                  This preview shows the In-Lab section only.
                </div>
              )}
            </div>
          </main>

          {/* Right Sidebar */}
          <aside className="right">
            <div className="tabs" id="rt">
              <button
                className={rightTab === "s" ? "on" : ""}
                data-t="s"
                onClick={() => setRightTab("s")}
              >
                Step
              </button>
              <button
                className={rightTab === "m" ? "on" : ""}
                data-t="m"
                onClick={() => setRightTab("m")}
              >
                Manual
              </button>
            </div>

            {rightTab === "s" ? (
              <div id="ps">
                <div className="f">
                  <label>Part</label>
                  <select
                    className="in p"
                    id="pt"
                    value={curStep.part || "Part 1 (Week 1)"}
                    onChange={(e) => handleStepChange(sel, "part", e.target.value)}
                  >
                    <option>Part 1 (Week 1)</option>
                    <option>Part 2 (Week 2)</option>
                  </select>
                </div>

                <div className="two f">
                  <div>
                    <label>Type</label>
                    <select
                      className="in k"
                      id="ty"
                      value={curStep.type || "Hands-on Exercise"}
                      onChange={(e) => handleStepChange(sel, "type", e.target.value)}
                    >
                      <option>Hands-on Exercise</option>
                      <option>Observation</option>
                      <option>Analysis</option>
                    </select>
                  </div>
                  <div>
                    <label>Points</label>
                    <input
                      className="in"
                      id="pp"
                      type="number"
                      value={curStep.pts !== undefined ? curStep.pts : 10}
                      onChange={(e) => handleStepChange(sel, "pts", e.target.value)}
                    />
                  </div>
                </div>

                <div className="f g">
                  <label>🎯 Expected output</label>
                  <textarea
                    className="in"
                    id="eg"
                    value={curStep.g || ""}
                    onInput={(e) => {
                      handleStepChange(sel, "g", e.target.value);
                      gr(e.target);
                    }}
                  />
                </div>

                <div className="f v">
                  <label>✅ Verification criteria</label>
                  <textarea
                    className="in"
                    id="ev"
                    value={curStep.v || ""}
                    onInput={(e) => {
                      handleStepChange(sel, "v", e.target.value);
                      gr(e.target);
                    }}
                  />
                </div>

                <div className="f a">
                  <label>🔒 Instructor notes (private)</label>
                  <textarea
                    className="in"
                    id="ea"
                    value={curStep.a || ""}
                    onInput={(e) => {
                      handleStepChange(sel, "a", e.target.value);
                      gr(e.target);
                    }}
                  />
                </div>
              </div>
            ) : (
              <div id="pm">
                <div className="f">
                  <label>🔬 Central laboratory focus</label>
                  <textarea
                    className="in"
                    id="fo"
                    style={{ background: "#f0fdf4", borderColor: "#bbf7d0", color: "#047857", fontWeight: 600 }}
                    value={labFocus}
                    onInput={(e) => {
                      setLabFocus(e.target.value);
                      triggerSaved();
                      gr(e.target);
                    }}
                  />
                </div>
                <div className="f">
                  <label>Total lab hours</label>
                  <input
                    className="in"
                    id="hr"
                    type="number"
                    value={labHours}
                    onChange={(e) => {
                      setLabHours(e.target.value);
                      triggerSaved();
                    }}
                  />
                </div>
                <div className="f">
                  <label>Assessment task</label>
                  <input
                    className="in"
                    id="as"
                    value={assessmentTask}
                    onChange={(e) => {
                      setAssessmentTask(e.target.value);
                      triggerSaved();
                    }}
                  />
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
