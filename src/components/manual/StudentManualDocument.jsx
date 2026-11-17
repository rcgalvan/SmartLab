import React, { useState } from "react";
import "./manualStyles.css";
import { exportStudentManualPdf, exportStudentManualDocx } from "../../services/labExportService";

/**
 * StudentManualDocument
 * 
 * Publication-grade, read-only document viewer for students based on the instructor's
 * published lab manual. Organized into Pre-Lab, Hands-On In-Lab Procedures, Post-Lab Reflections,
 * and Laboratory Rubrics with interactive submission response fields and proof-of-work uploads.
 */
export default function StudentManualDocument({
  manual,
  activeCourse,
  block,
  onStartInteractiveRunner,
  studentUser,
}) {
  const [studentAnswers, setStudentAnswers] = useState({});
  const [completedSteps, setCompletedSteps] = useState({});
  const [proofs, setProofs] = useState({});
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'prelab' | 'inlab' | 'postlab' | 'rubric'
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!manual || !block || !activeCourse) {
    return (
      <div className="card p24 text-center tm">
        <p>No published laboratory manual selected.</p>
      </div>
    );
  }

  const preLabList = manual.preLab || [];
  const inLabList = manual.inLab || [];
  const postLabList = manual.postLab || [];

  // Group in-lab steps by Part if present
  const groupedInLab = inLabList.reduce((acc, step, idx) => {
    const partKey = step.part || "Part 1: Core Procedures";
    if (!acc[partKey]) acc[partKey] = [];
    acc[partKey].push({ ...step, originalIndex: idx });
    return acc;
  }, {});

  const totalPoints =
    preLabList.reduce((sum, q) => sum + (Number(q.points) || 5), 0) +
    inLabList.reduce((sum, s) => sum + (Number(s.points) || 10), 0) +
    postLabList.reduce((sum, q) => sum + (Number(q.points) || 10), 0);

  const completedStepsCount = Object.values(completedSteps).filter(Boolean).length;
  const progressPercent = inLabList.length > 0 ? Math.round((completedStepsCount / inLabList.length) * 100) : 0;

  // Handle proof upload per step
  const handleUploadProof = (stepId, e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setProofs((prev) => ({
      ...prev,
      [stepId]: {
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        uploadedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    }));
  };

  const handleToggleStep = (stepId) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const handleAnswerChange = (qId, val) => {
    setStudentAnswers((prev) => ({
      ...prev,
      [qId]: val,
    }));
  };

  // Export handlers
  const handlePdf = () => {
    exportLabToPdf({
      topic: {
        title: block.topic,
        weekLabel: block.weekLabel,
        header: {
          courseCode: activeCourse.code,
          courseTitle: activeCourse.title,
          credit: activeCourse.units,
          prerequisite: activeCourse.prerequisite,
        },
        labMeta: {
          assessmentTask: manual.assessmentTask || block.assessmentTasks?.[0] || "Laboratory Exercise",
          week: block.weekLabel,
          labHours: block.labHours,
          topic: block.topic,
          subtopics: block.subtopics,
          teachingActivity: "Lecture-Demonstration / Hands-on Lab",
        },
      },
      subject: {
        code: activeCourse.code,
        name: activeCourse.title,
      },
      questions: {
        prelab: preLabList,
        inlab: inLabList,
        postlab: postLabList,
      },
      section: "complete",
      includeVisionMission: true,
    });
  };

  const handleDocx = async () => {
    await exportStudentManualDocx({
      topic: {
        title: block.topic,
        weekLabel: block.weekLabel,
        header: {
          courseCode: activeCourse.code,
          courseTitle: activeCourse.title,
          credit: activeCourse.units,
          prerequisite: activeCourse.prerequisite,
        },
        labMeta: {
          assessmentTask: manual.assessmentTask || block.assessmentTasks?.[0] || "Laboratory Exercise",
          week: block.weekLabel,
          labHours: block.labHours,
          topic: block.topic,
          subtopics: block.subtopics,
          teachingActivity: "Lecture-Demonstration / Hands-on Lab",
        },
      },
      subject: {
        code: activeCourse.code,
        name: activeCourse.title,
      },
      questions: {
        prelab: preLabList,
        inlab: inLabList,
        postlab: postLabList,
      },
      section: "complete",
      includeVisionMission: true,
    });
  };

  const handleSaveProgress = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="manual-document-container">
      {/* Sticky Top Document Bar */}
      <div className="manual-topbar">
        <div className="manual-topbar-left">
          <div className="fac gap8">
            <span className="badge b-green fw7">● Published Student Edition</span>
            <span className="badge b-blue">{activeCourse.code} • {block.weekLabel}</span>
            <span className="badge b-purple">{totalPoints} Total Points</span>
          </div>
          <div className="manual-topbar-title">
            {block.topic}
          </div>
        </div>

        <div className="manual-topbar-actions">
          {onStartInteractiveRunner && (
            <button className="btn btn-outline btn-sm" onClick={onStartInteractiveRunner} title="One Question at a Time Mode">
              🚀 Interactive Runner
            </button>
          )}
          <button
            className="btn btn-outline btn-sm"
            onClick={handleDocx}
            style={{ background: "#E0F2FE", borderColor: "#0284C7", color: "#0369A1", fontWeight: 700 }}
            title="Download Editable Word File: STUDENT VERSION – WITHOUT ANSWER KEY (.docx)"
          >
            📗 Download Student (.docx)
          </button>
          <button className="btn btn-outline btn-sm" onClick={handlePdf} title="Export Student Version as PDF">
            📄 PDF
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => window.print()} title="Print document">
            🖨️ Print
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleSaveProgress}>
            💾 {savedSuccess ? "Saved!" : "Save My Work"}
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="card p12 mb16" style={{ background: "#F8FAFC", border: "1px solid #E2E8F0" }}>
        <div className="fb fac mb6">
          <div className="fac gap8">
            <span className="txs fw7 uppercase tm">Lab Progress:</span>
            <span className="txs fw7 text-primary">{completedStepsCount} of {inLabList.length} procedures checked off</span>
          </div>
          <span className="badge b-blue fw7">{progressPercent}% Completed</span>
        </div>
        <div style={{ width: "100%", height: 6, background: "#E2E8F0", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${progressPercent}%`, height: "100%", background: "#10B981", transition: "width 0.3s ease" }} />
        </div>
      </div>

      {/* Navigation Filter Tabs */}
      <div className="manual-tabs-bar mb16">
        {[
          { id: "all", label: "📄 Complete Manual" },
          { id: "prelab", label: `🔬 Pre-Lab (${preLabList.length})` },
          { id: "inlab", label: `⚙️ In-Lab Procedures (${inLabList.length})` },
          { id: "postlab", label: `📝 Post-Lab Reflection (${postLabList.length})` },
          { id: "rubric", label: "📊 Grading Rubric" },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`manual-tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Document Sheet (A4 Styled Canvas) */}
      <div className="manual-document-paper">
        {/* Official Letterhead */}
        <div className="manual-doc-header">
          <div className="manual-doc-inst-title">SmartLab • College of Information Technology</div>
          <div className="manual-doc-sub">{activeCourse.code}: {activeCourse.title} — Official Laboratory Manual</div>
          <div className="manual-doc-sub">Syllabus Term Module • Hands-on Laboratory Experimentation</div>
        </div>

        {/* Course & Manual Metadata Block */}
        <table className="manual-doc-meta-table">
          <tbody>
            <tr>
              <td className="meta-label">Course Code & Title</td>
              <td className="meta-val"><strong>{activeCourse.code}</strong> — {activeCourse.title}</td>
              <td className="meta-label">Credit Units</td>
              <td className="meta-val">{activeCourse.units || "3.0 Units (2 Lec / 3 Lab)"}</td>
            </tr>
            <tr>
              <td className="meta-label">Assessment Task</td>
              <td className="meta-val">{manual.assessmentTask || block.assessmentTasks?.[0] || "Laboratory Activity"}</td>
              <td className="meta-label">Laboratory Schedule</td>
              <td className="meta-val">{block.weekLabel} ({block.labHours} Lab Hours)</td>
            </tr>
            <tr>
              <td className="meta-label">Topic / Unit</td>
              <td className="meta-val"><strong>{block.topic}</strong></td>
              <td className="meta-label">Course Outcomes</td>
              <td className="meta-val">{(block.cos || []).join(", ") || "CO1, CO2"}</td>
            </tr>
            <tr>
              <td className="meta-label">Subtopics / Scope</td>
              <td className="meta-val" colSpan={3}>{(block.subtopics || []).join(" • ")}</td>
            </tr>
          </tbody>
        </table>

        {/* Student Name & Section Input Header */}
        <div className="card p12 mb20" style={{ background: "#F1F5F9", border: "1px dashed #CBD5E1" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 12 }}>
            <div>
              <span className="txs fw7 tm uppercase">Student Name:</span>
              <div className="fw7" style={{ fontSize: "0.95rem" }}>
                {studentUser?.name || studentUser?.fullName || "Student Account"} ({studentUser?.studentId || studentUser?.email || "Enrolled"})
              </div>
            </div>
            <div>
              <span className="txs fw7 tm uppercase">Date Conducted:</span>
              <div className="fw7" style={{ fontSize: "0.95rem" }}>{new Date().toLocaleDateString()}</div>
            </div>
            <div>
              <span className="txs fw7 tm uppercase">Score / Grade:</span>
              <div className="fw7 text-primary" style={{ fontSize: "0.95rem" }}>____ / {totalPoints} pts</div>
            </div>
          </div>
        </div>

        {/* Focus & Objectives Overview */}
        {manual.labFocus && (
          <div className="card mb24 p16" style={{ borderLeft: "5px solid #10B981", background: "#F0FDF4" }}>
            <div className="txs fw7 tm uppercase mb4">Laboratory Experiment Objective & Focus</div>
            <div className="fw7" style={{ fontSize: "1.05rem", color: "#065F46" }}>
              {manual.labFocus}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 1: PRE-LAB READINESS QUESTIONS                         */}
        {/* ============================================================== */}
        {(activeTab === "all" || activeTab === "prelab") && (
          <div className="manual-doc-section">
            <div className="manual-doc-sec-header">
              <h3>Section 1: Pre-Lab Readiness Questions</h3>
              <span className="badge b-blue">{preLabList.length} Questions</span>
            </div>
            <p className="manual-doc-sec-desc">
              Answer the following preparation questions prior to beginning the hands-on laboratory exercises.
            </p>

            {preLabList.length === 0 ? (
              <p className="txs tm italic">No pre-lab questions assigned for this module.</p>
            ) : (
              preLabList.map((q, idx) => {
                const qId = q.id || `prelab-${idx}`;
                const chosen = studentAnswers[qId] || "";

                return (
                  <div key={qId} className="manual-doc-step-box">
                    <div className="manual-doc-step-header">
                      <div className="fac gap8">
                        <span className="manual-doc-step-num">Q{idx + 1}</span>
                        <span className="badge b-purple">{q.co || "CO1"}</span>
                        <span className="txs tm">{q.points || 5} Points</span>
                      </div>
                    </div>

                    <div className="manual-doc-step-instruction">
                      {q.question}
                    </div>

                    {q.options && Object.keys(q.options).length > 0 ? (
                      <div className="manual-options-grid mt12">
                        {Object.entries(q.options).map(([optKey, optText]) => {
                          const isSelected = chosen === optKey;
                          return (
                            <label
                              key={optKey}
                              className={`manual-opt-item ${isSelected ? "selected" : ""}`}
                              onClick={() => handleAnswerChange(qId, optKey)}
                            >
                              <input
                                type="radio"
                                name={qId}
                                checked={isSelected}
                                onChange={() => handleAnswerChange(qId, optKey)}
                              />
                              <span className="opt-key">{optKey.toUpperCase()}</span>
                              <span className="opt-text">{optText}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt12">
                        <label className="txs fw7 tm uppercase mb4 block">Your Answer / Solution:</label>
                        <textarea
                          className="form-control"
                          rows={3}
                          placeholder="Type your explanation or answer here..."
                          value={chosen}
                          onChange={(e) => handleAnswerChange(qId, e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 2: HANDS-ON IN-LAB PROCEDURES                           */}
        {/* ============================================================== */}
        {(activeTab === "all" || activeTab === "inlab") && (
          <div className="manual-doc-section">
            <div className="manual-doc-sec-header">
              <h3>Section 2: Hands-On In-Lab Procedures</h3>
              <span className="badge b-green">{inLabList.length} Practical Steps</span>
            </div>
            <p className="manual-doc-sec-desc">
              Execute each step systematically. Ensure your implementation matches the Expected Deliverable and fulfills the Verification Criteria before checking the step as completed.
            </p>

            {inLabList.length === 0 ? (
              <p className="txs tm italic">No in-lab procedures configured for this module.</p>
            ) : (
              Object.entries(groupedInLab).map(([partTitle, stepsInPart]) => (
                <div key={partTitle} className="mb24">
                  <div className="manual-doc-part-divider">
                    📌 {partTitle}
                  </div>

                  {stepsInPart.map((step) => {
                    const stepId = step.id || `inlab-${step.originalIndex}`;
                    const isChecked = !!completedSteps[stepId];
                    const proofFile = proofs[stepId];

                    return (
                      <div
                        key={stepId}
                        className={`manual-doc-step-box ${isChecked ? "step-completed" : ""}`}
                      >
                        <div className="manual-doc-step-header">
                          <div className="fac gap8">
                            <span className="manual-doc-step-num">Step {step.step || step.originalIndex + 1}</span>
                            <span className="badge b-blue">{step.activityType || "Hands-on Practical"}</span>
                            <span className="badge b-gray">{step.points || 10} pts</span>
                          </div>

                          <label className="fac gap6 cursor-pointer" style={{ userSelect: "none" }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleStep(stepId)}
                              style={{ width: 16, height: 16 }}
                            />
                            <span className={`txs fw7 ${isChecked ? "text-success" : "tm"}`}>
                              {isChecked ? "✅ Step Completed" : "Mark as Completed"}
                            </span>
                          </label>
                        </div>

                        {/* Step Task Title */}
                        <div className="manual-doc-step-title">
                          {step.task || `Laboratory Step ${step.step || step.originalIndex + 1}`}
                        </div>

                        {/* Instructions (Formatted readable text) */}
                        <div className="manual-doc-step-instruction">
                          {step.instruction}
                        </div>

                        {/* Expected Output Callout */}
                        {step.expectedOutput && (
                          <div className="manual-doc-expected-box">
                            <div className="manual-doc-box-title">
                              🎯 Expected Deliverable & Output
                            </div>
                            <div className="manual-doc-box-body">
                              {step.expectedOutput}
                            </div>
                          </div>
                        )}

                        {/* Verification Criteria */}
                        {step.verificationCriteria && (
                          <div className="manual-doc-verification-box">
                            <div className="manual-doc-box-title">
                              ✅ Verification & Validation Criteria
                            </div>
                            <div className="manual-doc-box-body">
                              {step.verificationCriteria}
                            </div>
                          </div>
                        )}

                        {/* Student Proof of Work Upload Area */}
                        <div className="manual-doc-proof-zone">
                          <div className="fb fac">
                            <div>
                              <span className="txs fw7 tm uppercase">Proof of Work / Output Screenshot:</span>
                              {proofFile ? (
                                <div className="fac gap6 mt2 text-success fw7 txs">
                                  <span>📎 {proofFile.name}</span>
                                  <span className="tm">({proofFile.size} • Uploaded at {proofFile.uploadedAt})</span>
                                </div>
                              ) : (
                                <div className="txs tm mt2">No file attached yet. Attach your terminal output, code, or screenshot.</div>
                              )}
                            </div>

                            <label className="btn btn-outline btn-sm cursor-pointer" style={{ margin: 0 }}>
                              📁 {proofFile ? "Replace Proof" : "Attach Proof"}
                              <input
                                type="file"
                                style={{ display: "none" }}
                                onChange={(e) => handleUploadProof(stepId, e)}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 3: POST-LAB REFLECTIONS & ANALYSIS                      */}
        {/* ============================================================== */}
        {(activeTab === "all" || activeTab === "postlab") && (
          <div className="manual-doc-section">
            <div className="manual-doc-sec-header">
              <h3>Section 3: Post-Lab Analysis & Reflections</h3>
              <span className="badge b-purple">{postLabList.length} Questions</span>
            </div>
            <p className="manual-doc-sec-desc">
              Demonstrate conceptual mastery and problem-solving synthesis based on your hands-on laboratory experience.
            </p>

            {postLabList.length === 0 ? (
              <p className="txs tm italic">No post-lab reflection questions assigned for this module.</p>
            ) : (
              postLabList.map((q, idx) => {
                const qId = q.id || `postlab-${idx}`;
                const answer = studentAnswers[qId] || "";

                return (
                  <div key={qId} className="manual-doc-step-box">
                    <div className="manual-doc-step-header">
                      <div className="fac gap8">
                        <span className="manual-doc-step-num">Q{idx + 1}</span>
                        <span className="badge b-purple">{q.co || "CO3"}</span>
                        <span className="txs tm">{q.points || 10} Points</span>
                      </div>
                    </div>

                    <div className="manual-doc-step-instruction">
                      {q.question}
                    </div>

                    <div className="mt12">
                      <label className="txs fw7 tm uppercase mb4 block">Your Technical Analysis & Reflection:</label>
                      <textarea
                        className="form-control"
                        rows={4}
                        placeholder="Provide detailed analytical answers, commands executed, or troubleshooting steps encountered..."
                        value={answer}
                        onChange={(e) => handleAnswerChange(qId, e.target.value)}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* SECTION 4: LABORATORY EVALUATION RUBRIC                        */}
        {/* ============================================================== */}
        {(activeTab === "all" || activeTab === "rubric") && (
          <div className="manual-doc-section">
            <div className="manual-doc-sec-header">
              <h3>Official Laboratory Evaluation Rubric</h3>
              <span className="badge b-blue">Grading Criteria</span>
            </div>

            <table className="manual-rubric-table">
              <thead>
                <tr>
                  <th style={{ width: "25%" }}>Performance Criteria</th>
                  <th style={{ width: "12%" }}>Weight</th>
                  <th style={{ width: "21%" }}>Exemplary (90-100%)</th>
                  <th style={{ width: "21%" }}>Proficient (75-89%)</th>
                  <th style={{ width: "21%" }}>Needs Work (&lt;75%)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Pre-Lab Readiness</strong></td>
                  <td className="fw7 text-center">20%</td>
                  <td>Accurately answers all foundational concepts with zero misconceptions.</td>
                  <td>Answers most questions correctly with minor gaps in understanding.</td>
                  <td>Incomplete answers or significant gaps in preparatory principles.</td>
                </tr>
                <tr>
                  <td><strong>Hands-On Execution & Accuracy</strong></td>
                  <td className="fw7 text-center">50%</td>
                  <td>Follows all instructions correctly, achieves all Expected Deliverables, and produces valid output.</td>
                  <td>Completes procedures with minor assistance or minor output discrepancies.</td>
                  <td>Fails to produce expected deliverables or skips critical verification steps.</td>
                </tr>
                <tr>
                  <td><strong>Post-Lab Analysis & Synthesis</strong></td>
                  <td className="fw7 text-center">20%</td>
                  <td>Demonstrates deep critical thinking, thorough troubleshooting explanations, and accurate conclusions.</td>
                  <td>Sufficient explanation with basic understanding of observed behaviors.</td>
                  <td>Superficial or incomplete analysis with little conceptual understanding.</td>
                </tr>
                <tr>
                  <td><strong>Documentation & Submission</strong></td>
                  <td className="fw7 text-center">10%</td>
                  <td>Clean, organized submission with all screenshots/proofs properly labeled and attached on time.</td>
                  <td>Minor formatting issues or missing 1 proof of work deliverable.</td>
                  <td>Messy formatting, missing multiple deliverables, or late submission.</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Document Footer Sign-off */}
        <div className="manual-doc-footer">
          <div>SmartLab Academic Learning Management System • Automated Evaluation Engine</div>
          <div>Course: {activeCourse.code} • {block.weekLabel} • Master Laboratory Document</div>
        </div>
      </div>
    </div>
  );
}

