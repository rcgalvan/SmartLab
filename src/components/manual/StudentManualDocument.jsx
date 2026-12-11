import React, { useState } from "react";
import "./manualStyles.css";
import STILabManualHeader from "../common/STILabManualHeader";
import OfficialLabManualTableDoc from "./OfficialLabManualTableDoc";
import {
  exportStudentManualPdf,
  exportStudentManualDocx,
  exportLabToPdf,
} from "../../services/labExportService";

/**
 * StudentManualDocument
 * 
 * Publication-grade, read-only CMS-style document viewer for students based on the instructor's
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
  const [activeTab, setActiveTab] = useState("overview");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [viewFormat, setViewFormat] = useState("cosc1003");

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

  // Scroll to section smoothly
  const handleScrollToSection = (sectionId) => {
    setActiveTab(sectionId);
    const element = document.getElementById(`manual-${sectionId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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
      {/* ── Sticky Toolbar ── */}
      <div className="manual-topbar">
        <div className="manual-topbar-left">
          <div className="fac gap8" style={{ flexWrap: "wrap" }}>
            <span className="badge b-green fw7">● Published Student Edition</span>
            <span className="badge b-blue">{activeCourse.code} • {block.weekLabel}</span>
            <span className="badge b-purple">{totalPoints} Total Points</span>
          </div>
          <div className="manual-topbar-title">
            {block.topic}
          </div>
        </div>

        <div className="manual-topbar-actions">
          <button
            className="btn btn-outline"
            onClick={() =>
              setViewFormat(
                viewFormat === "cosc1003" ? "legacy" : viewFormat === "legacy" ? "cards" : "cosc1003"
              )
            }
            style={{
              background: viewFormat === "cosc1003" ? "#1F4E79" : viewFormat === "legacy" ? "#FFFF00" : "#ffffff",
              borderColor: "#1F4E79",
              color: viewFormat === "cosc1003" ? "#ffffff" : "#000000",
              fontWeight: 700,
            }}
            title="Switch between Official COSC1003 Format, Legacy Table Format, and Cards View"
          >
            {viewFormat === "cosc1003"
              ? "Format: Official (COSC1003)"
              : viewFormat === "legacy"
              ? "Format: Legacy Table"
              : "Format: Cards View"}
          </button>
          {onStartInteractiveRunner && (
            <button className="btn btn-outline" onClick={onStartInteractiveRunner} title="One Question at a Time Mode">
              Interactive Runner
            </button>
          )}
          <button
            className="btn btn-outline"
            onClick={handleDocx}
            style={{ background: "#E0F2FE", borderColor: "#0284C7", color: "#0369A1", fontWeight: 700 }}
            title="Download Editable Word File (.docx)"
          >
            Download .docx
          </button>
          <button className="btn btn-outline" onClick={handlePdf} title="Export Student Version as PDF">
            PDF
          </button>
          <button className="btn btn-outline" onClick={() => window.print()} title="Print document">
            Print
          </button>
          <button className="btn btn-primary" onClick={handleSaveProgress}>
            {savedSuccess ? "Saved!" : "Save My Work"}
          </button>
        </div>
      </div>

      {/* ── Progress Bar Strip ── */}
      <div className="manual-progress-strip">
        <div className="manual-progress-info">
          <div className="fac gap8">
            <span className="txs fw7 uppercase tm">Lab Progress:</span>
            <span className="txs fw7 text-primary">{completedStepsCount} of {inLabList.length} procedures checked off</span>
          </div>
          <span className="badge b-green fw7">{progressPercent}% Completed</span>
        </div>
        <div className="manual-progress-track">
          <div className="manual-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      {/* ── Pill Tabs Bar (Smooth Scroll to Sections) ── */}
      <div className="manual-tabs-bar">
        {[
          { id: "overview", label: "Overview" },
          { id: "prelab", label: `Pre-Lab (${preLabList.length})` },
          { id: "inlab", label: `In-Lab Procedures (${inLabList.length})` },
          { id: "postlab", label: `Post-Lab (${postLabList.length})` },
          { id: "rubric", label: "Grading Rubric" },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`manual-tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => handleScrollToSection(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Centered Document Canvas (Max 960px) ── */}
      <div className="manual-document-paper" style={{ padding: viewFormat !== "cards" ? "0" : "32px", background: viewFormat !== "cards" ? "transparent" : "#ffffff", border: viewFormat !== "cards" ? "none" : undefined }}>
        {viewFormat !== "cards" ? (
          <div style={{ background: viewFormat === "legacy" ? "#ffffff" : "transparent", padding: viewFormat === "legacy" ? "20px 24px" : "0", border: viewFormat === "legacy" ? "1px solid #cbd5e1" : "none", borderRadius: "8px" }}>
            <OfficialLabManualTableDoc
              manual={manual}
              activeCourse={activeCourse}
              block={block}
              isInstructorCopy={false}
              studentAnswers={studentAnswers}
              onAnswerChange={(qId, val) => setStudentAnswers((prev) => ({ ...prev, [qId]: val }))}
              completedSteps={completedSteps}
              onToggleStep={(idx) => setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
              studentUser={studentUser}
              format={viewFormat === "legacy" ? "legacy" : "cosc1003"}
            />
          </div>
        ) : (
          <>
            {/* Official Letterhead */}
            <STILabManualHeader
              courseCode={activeCourse?.code || "INTE1015"}
              isInstructorCopy={false}
            />

        {/* ── Two-Column Info Block Table ── */}
        <table className="manual-doc-meta-table">
          <tbody>
            <tr>
              <td className="meta-label">Course Code & Title</td>
              <td className="meta-val"><strong>{activeCourse.code}</strong> — {activeCourse.title}</td>
              <td className="meta-label">Credit Units</td>
              <td className="meta-val">{activeCourse.units || activeCourse.credit || "3.0 Units (2 Lec / 3 Lab)"}</td>
            </tr>
            <tr>
              <td className="meta-label">Assessment Task</td>
              <td className="meta-val">{manual.assessmentTask || block.assessmentTasks?.[0] || "Laboratory Activity"}</td>
              <td className="meta-label">Laboratory Schedule</td>
              <td className="meta-val">{block.weekLabel} ({block.labHours || 3} Lab Hours)</td>
            </tr>
            <tr>
              <td className="meta-label">Topic / Unit</td>
              <td className="meta-val"><strong>{block.topic}</strong></td>
              <td className="meta-label">Course Outcomes</td>
              <td className="meta-val">{(block.cos || []).join(", ") || "CO1, CO2"}</td>
            </tr>
            <tr>
              <td className="meta-label">Subtopics / Scope</td>
              <td className="meta-val">{(block.subtopics || []).join(" • ") || "Hands-on Implementation"}</td>
              <td className="meta-label">Prerequisites / Term</td>
              <td className="meta-val">{activeCourse.prerequisite || "None"} • {activeCourse.semester || "1st Semester"}</td>
            </tr>
          </tbody>
        </table>

        {/* ── Bordered Strip for Student Name, Date and Score ── */}
        <div className="manual-student-strip">
          <div className="manual-strip-col">
            <span className="strip-label">Student Name:</span>
            <div className="strip-val">
              {studentUser?.name || studentUser?.fullName || "Student Account"}
              <span className="strip-sub">({studentUser?.studentId || studentUser?.email || "Enrolled"})</span>
            </div>
          </div>
          <div className="manual-strip-col">
            <span className="strip-label">Date Conducted:</span>
            <div className="strip-val">
              {new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
            </div>
          </div>
          <div className="manual-strip-col">
            <span className="strip-label">Evaluation Score:</span>
            <div className="strip-val strip-score">____ / {totalPoints} pts</div>
          </div>
        </div>

        {/* ── Green Callout for Objective ── */}
        <div className="manual-objective-callout" id="manual-overview">
          <div className="callout-header">
            <span className="callout-icon"></span>
            <span className="callout-title">Laboratory Experiment Objective & Focus</span>
          </div>
          <div className="callout-body">
            {manual.labFocus || "Gain practical, hands-on mastery of foundational techniques and methodologies outlined in the course syllabus."}
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECTION 1: PRE-LAB READINESS QUESTIONS                         */}
        {/* ============================================================== */}
        <div className="manual-doc-section" id="manual-prelab">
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
                <div key={qId} className="manual-question-card">
                  <div className="manual-q-header">
                    <div className="fac gap8">
                      <span className="manual-q-num">Q{idx + 1}</span>
                      <span className="badge b-purple">{q.co || "CO1"}</span>
                      <span className="badge b-gray">{q.points || 5} Points</span>
                    </div>
                  </div>

                  <div className="manual-q-text">
                    {q.question}
                  </div>

                  {q.options && Object.keys(q.options).length > 0 ? (
                    <div className="manual-options-stacked">
                      {Object.entries(q.options).map(([optKey, optText]) => {
                        const isSelected = chosen === optKey;
                        return (
                          <label
                            key={optKey}
                            className={`manual-opt-row ${isSelected ? "selected" : ""}`}
                            onClick={() => handleAnswerChange(qId, optKey)}
                          >
                            <input
                              type="radio"
                              name={qId}
                              checked={isSelected}
                              onChange={() => handleAnswerChange(qId, optKey)}
                              className="manual-radio"
                            />
                            <span className="manual-opt-letter">{optKey.toUpperCase()}</span>
                            <span className="manual-opt-label-text">{optText}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="manual-open-answer-box">
                      <label className="manual-open-label">Your Technical Answer & Solution:</label>
                      <textarea
                        className="manual-open-textarea"
                        placeholder="Type your explanation, analysis, or answer here..."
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

        {/* ============================================================== */}
        {/* SECTION 2: HANDS-ON IN-LAB PROCEDURES                           */}
        {/* ============================================================== */}
        <div className="manual-doc-section" id="manual-inlab">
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
                  {partTitle}
                </div>

                {stepsInPart.map((step) => {
                  const stepId = step.id || `inlab-${step.originalIndex}`;
                  const isChecked = !!completedSteps[stepId];
                  const proofFile = proofs[stepId];

                  return (
                    <div
                      key={stepId}
                      className={`manual-step-card ${isChecked ? "step-checked" : ""}`}
                    >
                      <div className="manual-step-header">
                        <div className="fac gap8">
                          <span className="manual-step-num">Step {step.step || step.originalIndex + 1}</span>
                          <span className="badge b-blue">{step.activityType || "Hands-on Practical"}</span>
                          <span className="badge b-gray">{step.points || 10} pts</span>
                        </div>

                        <label className="manual-complete-toggle">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleStep(stepId)}
                            className="manual-checkbox"
                          />
                          <span className={`manual-complete-label ${isChecked ? "is-completed" : ""}`}>
                            {isChecked ? "Completed" : "Mark as Completed"}
                          </span>
                        </label>
                      </div>

                      {/* Step Task Title */}
                      <div className="manual-step-title">
                        {step.task || `Laboratory Step ${step.step || step.originalIndex + 1}`}
                      </div>

                      {/* Instructions */}
                      <div className="manual-step-instruction">
                        {step.instruction}
                      </div>

                      {/* Expected Deliverable Box */}
                      {step.expectedOutput && (
                        <div className="manual-box-deliverable">
                          <div className="box-deliverable-title">
                            Expected Deliverable & Output
                          </div>
                          <div className="box-deliverable-content">
                            {step.expectedOutput}
                          </div>
                        </div>
                      )}

                      {/* Verification Criteria Box */}
                      {step.verificationCriteria && (
                        <div className="manual-box-verification">
                          <div className="box-verification-title">
                            Verification & Validation Criteria
                          </div>
                          <div className="box-verification-content">
                            {step.verificationCriteria}
                          </div>
                        </div>
                      )}

                      {/* Student Proof of Work Upload Area */}
                      <div className="manual-proof-zone">
                        <div className="fb fac" style={{ flexWrap: "wrap", gap: 10 }}>
                          <div>
                            <span className="proof-label">Proof of Work / Output Screenshot:</span>
                            {proofFile ? (
                              <div className="fac gap6 mt2 text-success fw7 txs">
                                <span>{proofFile.name}</span>
                                <span className="tm">({proofFile.size} • Uploaded at {proofFile.uploadedAt})</span>
                              </div>
                            ) : (
                              <div className="txs tm mt2">Attach your terminal output, code artifact, or verification screenshot.</div>
                            )}
                          </div>

                          <label className="btn btn-outline btn-sm cursor-pointer" style={{ margin: 0 }}>
                            {proofFile ? "Replace Proof" : "Attach Proof"}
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

        {/* ============================================================== */}
        {/* SECTION 3: POST-LAB REFLECTIONS & ANALYSIS                      */}
        {/* ============================================================== */}
        <div className="manual-doc-section" id="manual-postlab">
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
                <div key={qId} className="manual-question-card">
                  <div className="manual-q-header">
                    <div className="fac gap8">
                      <span className="manual-q-num">Q{idx + 1}</span>
                      <span className="badge b-purple">{q.co || "CO3"}</span>
                      <span className="badge b-gray">{q.points || 10} Points</span>
                    </div>
                  </div>

                  <div className="manual-q-text">
                    {q.question}
                  </div>

                  <div className="manual-open-answer-box">
                    <label className="manual-open-label">Your Technical Analysis & Reflection:</label>
                    <textarea
                      className="manual-open-textarea"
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

        {/* ============================================================== */}
        {/* SECTION 4: LABORATORY EVALUATION RUBRIC                        */}
        {/* ============================================================== */}
        <div className="manual-doc-section" id="manual-rubric">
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

        {/* Document Footer Sign-off */}
        <div className="manual-doc-footer">
          <div>SmartLab Academic Learning Management System • Automated Evaluation Engine</div>
          <div>Course: {activeCourse.code} • {block.weekLabel} • Master Laboratory Document</div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
