import { useState, useEffect, useRef } from "react";
import { DB, uploadSubmissionProof, persist, flush, subscribeDB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import Spinner from "../../components/common/Spinner";
import LabSheetHeader from "../../components/LabSheetHeader";
import GradingRubricCard from "../../components/GradingRubricCard";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { genId, nowISO, getSubmission, getPhaseStatus, phaseName, phaseBadge, callClaude } from "../../utils/constants";
import { exportLabToPdf, exportLabToDocx, getExportFilename, formatWeekLabelForFilename } from "../../services/labExportService";
import BackButton from "../../components/common/BackButton";
import { STUDENT_SIDEBAR_ITEMS } from "./StudentDashboard";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function LabActivity({ user, topicId, initialPhase, setPage, sidebar }) {
  const router = useRouter();
  const [phase, setPhase] = useState(initialPhase || "prelab");
  const [stepIndex, setStepIndex] = useState(0);
  const [viewMode, setViewMode] = useState("stepper"); // "stepper" | "section_complete" | "review"
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [textAnswers, setTextAnswers] = useState({});
  const [inlabDone, setInlabDone] = useState({});
  const [inlabNotes, setInlabNotes] = useState({});
  const [proofs, setProofs] = useState({}); // { [qId]: { url, fileName, fileType, mimeType, size, uploadedAt } }
  const [uploadingProof, setUploadingProof] = useState({});
  const [uploadProgress, setUploadProgress] = useState({});
  const [proofErrors, setProofErrors] = useState({});
  const [isRevising, setIsRevising] = useState(false);
  const [activeProofModal, setActiveProofModal] = useState(null);
  const [autosaveStatus, setAutosaveStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [, forceUpdate] = useState(0);

  useEffect(() => subscribeDB(() => forceUpdate(n => n + 1)), []);

  const sTopicId = String(topicId ?? "").trim();
  const topic = (DB.topics || []).find(
    (t) =>
      String(t.id) === sTopicId ||
      String(t.topicId) === sTopicId ||
      (t.docId && String(t.docId) === sTopicId)
  );

  const subject = (() => {
    if (!topic) return null;
    const sSubId = String(topic.subjectId ?? "").trim();
    let found = (DB.subjects || []).find((s) => String(s.id) === sSubId);
    if (found) return found;

    if (topic.subjectCode || topic.courseCode) {
      const code = String(topic.subjectCode || topic.courseCode).trim().toUpperCase();
      found = (DB.subjects || []).find(
        (s) =>
          String(s.code || "").trim().toUpperCase() === code ||
          String(s.courseCode || "").trim().toUpperCase() === code
      );
      if (found) return found;
    }

    const title = String(topic.title || "").toUpperCase();
    found = (DB.subjects || []).find((s) => {
      const sCode = String(s.code || "").toUpperCase();
      const sCourse = String(s.courseCode || "").toUpperCase();
      return (sCourse && title.includes(sCourse)) || (sCode && title.includes(sCode));
    });
    if (found) return found;

    found = CENTRAL_SUBJECTS.find(
      (s) =>
        String(s.id) === sSubId ||
        s.code === sSubId ||
        s.courseCode === sSubId
    );
    if (found) return found;

    return CENTRAL_SUBJECTS.find((s) => {
      const sCode = String(s.code || "").toUpperCase();
      const sCourse = String(s.courseCode || "").toUpperCase();
      return (sCourse && title.includes(sCourse)) || (sCode && title.includes(sCode));
    }) || null;
  })();
  const phaseOrder = { prelab: 1, inlab: 2, postlab: 3 };
  const allTopicQuestions = DB.questions.filter(q => String(q.topicId) === String(topicId));
  const currentQuestions = allTopicQuestions
    .filter(q => q.phase === phase)
    .sort((a, b) => (a.step || 0) - (b.step || 0));
  const reviewQuestions = [...allTopicQuestions].sort((a, b) => {
    const pA = phaseOrder[a.phase] || 99;
    const pB = phaseOrder[b.phase] || 99;
    if (pA !== pB) return pA - pB;
    return (a.step || 0) - (b.step || 0);
  });

  const submission = getSubmission(user.id, topicId, phase);
  const isSubmitted = submission && (submission.status === "submitted" || submission.status === "graded" || submission.status === "under_review" || submission.status === "returned");

  const phaseStatuses = {
    prelab: getPhaseStatus(user.id, topicId, "prelab"),
    inlab: getPhaseStatus(user.id, topicId, "inlab"),
    postlab: getPhaseStatus(user.id, topicId, "postlab")
  };

  // Restore saved draft or existing submission answers & proofs on mount / phase change
  useEffect(() => {
    // 1. Check for draft
    const draftSub = DB.submissions.find(s => s.studentId === user.id && String(s.topicId) === String(topicId) && s.status === "draft");
    if (draftSub && draftSub.draftData) {
      if (draftSub.draftData.selectedAnswers) setSelectedAnswers(draftSub.draftData.selectedAnswers);
      if (draftSub.draftData.textAnswers) setTextAnswers(draftSub.draftData.textAnswers);
      if (draftSub.draftData.inlabDone) setInlabDone(draftSub.draftData.inlabDone);
      if (draftSub.draftData.inlabNotes) setInlabNotes(draftSub.draftData.inlabNotes);
      if (draftSub.draftData.proofs) setProofs(draftSub.draftData.proofs);
    }

    // 2. Load existing submission if exists (especially for returned revisions or review)
    const existingSub = DB.submissions.find(s => s.studentId === user.id && String(s.topicId) === String(topicId) && s.phase === phase);
    if (existingSub) {
      const existingAns = DB.answers.filter(a => a.submissionId === existingSub.id);
      const loadedSelected = {};
      const loadedText = {};
      const loadedInlabDone = {};
      const loadedInlabNotes = {};
      const loadedProofs = {};

      existingAns.forEach(a => {
        const q = DB.questions.find(item => String(item.id) === String(a.questionId));
        if (q) {
          if (q.type === "multiple_choice") {
            loadedSelected[q.id] = a.answer;
          } else if (phase === "inlab") {
            loadedInlabDone[q.id] = true;
            loadedInlabNotes[q.id] = (a.answer || "").replace(/^Completed(\.\s*Observations:\s*)?/, "");
          } else {
            loadedText[q.id] = a.answer;
          }
        }
        if (a.proof) {
          loadedProofs[a.questionId] = a.proof;
        }
      });

      if (existingSub.proofs && Array.isArray(existingSub.proofs)) {
        existingSub.proofs.forEach(p => {
          if (p.questionId) loadedProofs[p.questionId] = p;
        });
      }

      setSelectedAnswers(prev => ({ ...loadedSelected, ...prev }));
      setTextAnswers(prev => ({ ...loadedText, ...prev }));
      setInlabDone(prev => ({ ...loadedInlabDone, ...prev }));
      setInlabNotes(prev => ({ ...loadedInlabNotes, ...prev }));
      setProofs(prev => ({ ...loadedProofs, ...prev }));
    }
  }, [user.id, topicId, phase]);

  // Expected proof label generator
  const getExpectedProofLabel = (q, currentPhase) => {
    if (q.expectedProof && q.expectedProof.trim()) return q.expectedProof.trim();
    if (q.expectedOutput && q.expectedOutput.trim()) return `Attach proof verifying expected output: "${q.expectedOutput.trim()}"`;
    if (currentPhase === "inlab") return "Upload proof of completed procedure (photo of circuit/hardware, simulation screenshot, or terminal output)";
    if (q.type === "multiple_choice") return "Upload supporting worksheet, scratch calculations, or reference photo";
    return "Upload supporting evidence (screenshot, code execution output, or signed worksheet)";
  };

  // Proof upload handler
  const handleProofFileSelected = async (qId, file) => {
    if (!file) return;

    setProofErrors(prev => ({ ...prev, [qId]: "" }));

    const MAX_SIZE = 10 * 1024 * 1024; // 10MB limit
    if (file.size > MAX_SIZE) {
      setProofErrors(prev => ({
        ...prev,
        [qId]: `File size exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB). Please select a file under 10MB.`
      }));
      return;
    }

    const allowedTypes = [
      "image/jpeg", "image/png", "image/webp", "image/gif",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "video/mp4"
    ];
    const isAllowed = allowedTypes.includes(file.type) || /\.(png|jpe?g|webp|gif|pdf|docx?|mp4)$/i.test(file.name);
    if (!isAllowed) {
      setProofErrors(prev => ({
        ...prev,
        [qId]: "Invalid file type. Allowed formats: Images (PNG, JPG, WEBP), PDF, Word (.doc, .docx), or MP4 Video."
      }));
      return;
    }

    setUploadingProof(prev => ({ ...prev, [qId]: true }));
    setUploadProgress(prev => ({ ...prev, [qId]: 20 }));

    try {
      const result = await uploadSubmissionProof(file, topicId, user.id, (prog) => {
        setUploadProgress(prev => ({ ...prev, [qId]: prog }));
      });

      const updatedProofs = {
        ...proofs,
        [qId]: result
      };
      setProofs(updatedProofs);
      setUploadProgress(prev => ({ ...prev, [qId]: 100 }));
      await autosaveDraft({ proofs: updatedProofs });
    } catch (err) {
      console.error("Proof upload failed:", err);
      setProofErrors(prev => ({
        ...prev,
        [qId]: err.message || "Failed to upload proof. Please try again."
      }));
    } finally {
      setUploadingProof(prev => ({ ...prev, [qId]: false }));
    }
  };

  // Autosave draft to submissions
  const autosaveDraft = async (updates = {}) => {
    let draftSub = DB.submissions.find(s => s.studentId === user.id && String(s.topicId) === String(topicId) && s.status === "draft");
    if (!draftSub) {
      draftSub = {
        id: genId(),
        studentId: user.id,
        topicId,
        phase,
        status: "draft",
        draftData: {},
        updatedAt: new Date().toISOString()
      };
      DB.submissions.push(draftSub);
    }

    draftSub.draftData = {
      selectedAnswers,
      textAnswers,
      inlabDone,
      inlabNotes,
      proofs,
      ...updates,
    };
    draftSub.updatedAt = new Date().toISOString();

    setAutosaveStatus("Draft autosaved");
    setTimeout(() => setAutosaveStatus(""), 2500);

    try {
      await persist();
    } catch (err) {
      console.warn("Autosave draft persist error:", err);
    }
  };

  if (!topic) return <div className="layout"><main className="main"><p>Topic not found.</p></main></div>;

  const currentQ = currentQuestions[stepIndex];

  // Helper: check if a specific question has an answer
  const hasAnswerForQ = (q) => {
    if (!q) return false;
    if (q.phase === "inlab") return !!inlabDone[q.id];
    if (q.type === "multiple_choice") return !!selectedAnswers[q.id];
    if (q.type === "identification") return !!textAnswers[q.id]?.trim();
    return !!textAnswers[q.id]?.trim();
  };

  // Stepper condition: requires BOTH an answer and uploaded proof of work
  const isCurrentItemAnswered = () => {
    if (!currentQ) return false;
    const ansOk = hasAnswerForQ(currentQ);
    const proofOk = !!proofs[currentQ.id];
    return ansOk && proofOk;
  };

  const handleNext = async () => {
    await autosaveDraft();
    if (stepIndex < currentQuestions.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      if (phase === "prelab") {
        setViewMode("section_complete");
      } else if (phase === "inlab") {
        setViewMode("section_complete");
      } else {
        setViewMode("review");
      }
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    }
  };

  const jumpToQuestion = (targetPhase, targetIndex) => {
    setPhase(targetPhase);
    setStepIndex(targetIndex);
    setViewMode("stepper");
  };

  // Submit Activity (Strictly zero auto-grading, manual grading only)
  const submitActivity = async () => {
    setSubmitting(true);
    const questionsToSubmit = currentQuestions;

    // Strict validation: every question in this phase must have an answer AND proof attached
    const missing = questionsToSubmit.filter(q => !hasAnswerForQ(q) || !proofs[q.id]);
    if (missing.length > 0) {
      alert(`Every step/question requires both an answer and uploaded proof of work. Please complete all ${missing.length} missing items before submitting.`);
      setSubmitting(false);
      return;
    }

    const allAnswers = questionsToSubmit.map(q => {
      let answer = "";
      if (q.type === "multiple_choice") answer = selectedAnswers[q.id] || "";
      else if (phase === "inlab") answer = inlabDone[q.id] ? (inlabNotes[q.id] ? `Completed. Observations: ${inlabNotes[q.id]}` : "Completed procedure as directed.") : "";
      else answer = textAnswers[q.id] || "";
      return { q, answer, proof: proofs[q.id] || null };
    });

    const totalPts = questionsToSubmit.reduce((sum, q) => sum + (q.points || 5), 0);

    // ZERO AUTO-GRADING!
    // The system NEVER auto-grades or checks answers. Score is NULL until instructor evaluates.
    let subObj = DB.submissions.find(s => s.studentId === user.id && String(s.topicId) === String(topicId) && s.phase === phase);

    if (subObj) {
      subObj.status = "submitted";
      subObj.score = null;
      subObj.totalPoints = totalPts;
      subObj.maxScore = totalPts;
      subObj.submittedAt = new Date().toISOString();
      subObj.resubmittedAt = new Date().toISOString();
      subObj.feedback = ""; // clear revision feedback on fresh resubmission
      subObj.proofs = Object.entries(proofs).map(([qId, p]) => ({ questionId: qId, ...p }));
    } else {
      subObj = {
        id: genId(),
        studentId: user.id,
        studentName: user.name,
        studentEmail: user.email,
        topicId,
        phase,
        status: "submitted",
        score: null,
        totalPoints: totalPts,
        maxScore: totalPts,
        submittedAt: new Date().toISOString(),
        feedback: "",
        proofs: Object.entries(proofs).map(([qId, p]) => ({ questionId: qId, ...p }))
      };
      DB.submissions.push(subObj);
    }

    // Remove previous answer records for this submission
    DB.answers = DB.answers.filter(a => a.submissionId !== subObj.id);

    // Save student answers and proofs with pointsEarned = null (manual grading only)
    const savedAnswers = allAnswers.map(({ q, answer, proof }) => ({
      id: genId(),
      submissionId: subObj.id,
      questionId: q.id,
      answer,
      proof,
      pointsEarned: null,
      instructorFeedback: ""
    }));
    DB.answers.push(...savedAnswers);

    // Clean up draft submission
    DB.submissions = DB.submissions.filter(s => !(s.studentId === user.id && String(s.topicId) === String(topicId) && s.status === "draft"));

    try {
      await persist();
    } catch (err) {
      console.warn("Firestore persist warning:", err);
    }

    setIsRevising(false);
    setViewMode("stepper");
    setSubmitting(false);
    forceUpdate(n => n + 1);
  };

  const currentAnswers = submission ? DB.answers.filter(a => a.submissionId === submission.id) : [];

  const sidebarItems = sidebar || STUDENT_SIDEBAR_ITEMS;

  if (!topic) {
    return (
      <div className="layout">
        <Sidebar items={sidebarItems} active="dashboard" onNav={setPage} />
        <main className="main fade-in">
          <BackButton
            label="Back to My Labs"
            fallback={ROUTES.STUDENT.DASHBOARD}
            onBack={() => (setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD))}
          />
          <div className="card p24" style={{ textAlign: "center" }}>
            <h3 style={{ margin: "0 0 8px" }}>Laboratory activity not found</h3>
            <p className="txs tm" style={{ margin: "0 0 16px" }}>
              This activity may still be loading or has not been published yet.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => (setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD))}
            >
              Return to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="dashboard" onNav={setPage} />
      <main className="main fade-in">
        <BackButton
          label={subject ? `Back to ${subject.code}` : "Back to My Labs"}
          fallback={ROUTES.STUDENT.DASHBOARD}
          onBack={() => {
            if (topic && topic.subjectId && setPage) {
              setPage("subject:" + topic.subjectId);
            } else if (setPage) {
              setPage("dashboard");
            } else if (router?.navigate) {
              router.navigate(ROUTES.STUDENT.DASHBOARD);
            }
          }}
        />

        {/* Navigation Breadcrumb */}
        <div className="txs tm mb16 fac gap8">
          <span onClick={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} style={{ color: "var(--t2)", cursor: "pointer" }}>My Labs</span>
          <span>›</span>
          <span className="fw7">{topic.title}</span>
        </div>

        {/* Official Lab Sheet Header */}
        <LabSheetHeader
          header={topic.header || topic.syllabusLab?.header}
          labMeta={topic.labMeta || topic.syllabusLab?.labMeta}
          defaultSubject={subject}
          defaultTopic={topic}
        />

        {/* Section Navigation Tabs (Pre-Lab -> In-Lab -> Post-Lab) */}
        <div className="ptabs" style={{ marginBottom: 20 }}>
          {["prelab", "inlab", "postlab"].map(p => {
            const s = phaseStatuses[p];
            const isDone = s === "submitted" || s === "graded" || s === "under_review" || s === "returned";
            const icon = isDone ? "" : "";

            let isLocked = false;
            if (p === "inlab") {
              const pre = phaseStatuses["prelab"];
              if (pre !== "submitted" && pre !== "graded" && pre !== "under_review" && pre !== "returned") isLocked = true;
            }
            if (p === "postlab") {
              const inL = phaseStatuses["inlab"];
              if (inL !== "submitted" && inL !== "graded" && inL !== "under_review" && inL !== "returned") isLocked = true;
            }

            return (
              <button
                key={p}
                className={"ptab" + (phase === p ? " active" : "") + (isLocked ? " locked" : "")}
                onClick={() => {
                  if (!isLocked) {
                    setPhase(p);
                    setStepIndex(0);
                    setViewMode("stepper");
                    setIsRevising(false);
                  }
                }}
                disabled={isLocked}
                style={{ opacity: isLocked ? 0.5 : 1, cursor: isLocked ? "not-allowed" : "pointer", minHeight: 44 }}
              >
                {isLocked ? "" : icon}{phaseName[p]}
                {isDone && <span style={{ fontSize: ".68rem", marginLeft: 4, opacity: 0.8 }}>Done</span>}
              </button>
            );
          })}
        </div>

        {/* Revision Alert Header (if in revision mode) */}
        {isRevising && (
          <div className="alert al-warn mb20" style={{ borderLeft: "4px solid var(--err)" }}>
            <div className="fac gap8 mb4">
              <strong>Revision Mode Active:</strong>
              <span>You are editing your {phaseName[phase]} submission per instructor instructions. Update your answers or replace proofs below, then re-submit for review.</span>
            </div>
            {submission && submission.feedback && (
              <div className="txs mt6" style={{ background: "#fff", padding: "8px 12px", borderRadius: 4, fontStyle: "italic" }}>
                Instructor Feedback: "{submission.feedback}"
              </div>
            )}
          </div>
        )}

        {/* SUBMITTED / GRADED / RETURNED VIEW (Strictly manual evaluation) */}
        {isSubmitted && !isRevising ? (
          <div>
            {/* Status Alert Banner */}
            {submission.status === "graded" ? (
              <div className="alert al-ok mb20" style={{ borderLeft: "4px solid var(--ok)", padding: "16px 20px" }}>
                <div className="fac gap10 mb4">
                  <span style={{ fontSize: "1.3rem" }}></span>
                  <strong style={{ fontSize: "1.05rem" }}>Graded by Instructor</strong>
                </div>
                <p style={{ margin: 0, fontSize: ".9rem" }}>
                  Your {phaseName[phase]} submission has been officially graded by your instructor based on your verified proof of work.
                </p>
              </div>
            ) : submission.status === "returned" ? (
              <div className="alert al-warn mb20" style={{ borderLeft: "4px solid var(--err)", padding: "18px 20px", background: "#FEF2F2" }}>
                <div className="fb gap12" style={{ alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div className="fac gap8 mb4">
                      <span style={{ fontSize: "1.3rem" }}></span>
                      <strong style={{ fontSize: "1.08rem", color: "var(--err)" }}>Revision Requested by Instructor</strong>
                    </div>
                    <p style={{ margin: 0, fontSize: ".9rem", color: "var(--t0)" }}>
                      Your instructor reviewed your work and requested revisions or additional proof before assigning a final grade.
                    </p>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ fontWeight: 700, padding: "10px 22px" }}
                    onClick={() => {
                      setIsRevising(true);
                      setViewMode("stepper");
                    }}
                  >
                    Revise Answers & Update Proof
                  </button>
                </div>
                {submission.feedback && (
                  <div style={{ marginTop: 12, padding: "12px 16px", background: "#fff", border: "1px solid #FECACA", borderRadius: 6 }}>
                    <div className="txs fw7" style={{ color: "var(--err)", textTransform: "uppercase", marginBottom: 4 }}>
                      Instructor Remarks & Required Changes:
                    </div>
                    <div style={{ fontSize: ".92rem", color: "var(--t0)", fontStyle: "italic", whiteSpace: "pre-wrap" }}>
                      "{submission.feedback}"
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="alert al-info mb20" style={{ borderLeft: "4px solid var(--p)", padding: "16px 20px" }}>
                <div className="fac gap10 mb4">
                  <span style={{ fontSize: "1.3rem" }}></span>
                  <strong style={{ fontSize: "1.05rem" }}>Submitted – Waiting for Instructor Review</strong>
                </div>
                <p style={{ margin: 0, fontSize: ".9rem", lineHeight: 1.5 }}>
                  Your answers and required proofs of work have been safely recorded. All grading at SmartLab is conducted manually by instructors based on submitted evidence. No automated scores are assigned.
                </p>
              </div>
            )}

            {/* Evaluation Score Card (Only shown if instructor has graded) */}
            {submission.status === "graded" && submission.score !== null ? (
              <div className="card mb20" style={{ border: "2px solid var(--ok)", background: "#F0FDF4" }}>
                <div className="card-b fac gap20" style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
                  <div>
                    <div className="txs fw7 tm" style={{ textTransform: "uppercase" }}>Official Instructor Grade</div>
                    <div style={{ fontSize: "2rem", fontWeight: 800, color: "var(--ok)", lineHeight: 1.1, marginTop: 4 }}>
                      {submission.score} / {submission.totalPoints} <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>pts ({submission.totalPoints > 0 ? Math.round((submission.score / submission.totalPoints) * 100) : 0}%)</span>
                    </div>
                    {submission.rubricCriteria && (
                      <div className="txs tm mt6">
                        Rubric Scale: <strong>{submission.rubricCriteria}</strong>
                      </div>
                    )}
                  </div>
                  {submission.feedback && (
                    <div style={{ maxWidth: 440, background: "#fff", padding: "12px 18px", borderRadius: 8, border: "1px solid var(--b0)" }}>
                      <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Instructor Remarks:</div>
                      <div style={{ fontSize: ".88rem", fontStyle: "italic", whiteSpace: "pre-wrap" }}>"{submission.feedback}"</div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Pending Notice Card */
              <div className="card mb20" style={{ background: "var(--bgl)", border: "1px solid var(--b0)" }}>
                <div className="card-b fb gap16" style={{ alignItems: "center", flexWrap: "wrap" }}>
                  <div className="fac gap12">
                    <span style={{ fontSize: 32 }}></span>
                    <div>
                      <div className="fw7 ts">Official Grade: <span className="badge b-amber" style={{ fontSize: ".85rem", padding: "4px 10px" }}>Pending Review</span></div>
                      <div className="txs tm mt2">Total Points Possible: {submission.totalPoints || currentQuestions.reduce((s, q) => s + (q.points || 5), 0)} pts</div>
                    </div>
                  </div>
                  <div className="txs tm">
                    Submitted: {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : "Recently"}
                  </div>
                </div>
              </div>
            )}

            {/* Side-by-Side Review of Items and Proofs */}
            <div className="mb24">
              <div className="fb mb12" style={{ alignItems: "center" }}>
                <h3 style={{ margin: 0, fontSize: "1.15rem" }}>
                  Verified Evidence & Responses ({currentQuestions.length} Items)
                </h3>
                <span className="txs tm">
                  {submission.status === "graded" ? "Grades assigned per evidence" : "Locked for grading"}
                </span>
              </div>

              {currentQuestions.map((q, i) => {
                const ans = currentAnswers.find(a => String(a.questionId) === String(q.id));
                const proof = (submission.proofs && submission.proofs.find(p => String(p.questionId) === String(q.id))) || ans?.proof || proofs[q.id];
                const maxPts = q.points || 5;

                return (
                  <div key={q.id} className="card mb16" style={{ border: "1px solid var(--b1)", borderRadius: "var(--r2)", overflow: "hidden" }}>
                    {/* Item Header */}
                    <div style={{ padding: "10px 18px", background: "var(--bgl)", borderBottom: "1px solid var(--b0)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div className="fac gap8">
                        <span className="qnum" style={{ margin: 0, width: 28, height: 28, fontSize: ".82rem" }}>
                          {phase === "inlab" ? `Step ${q.step || i + 1}` : i + 1}
                        </span>
                        <span className="badge b-purple" style={{ fontSize: ".72rem", fontWeight: 700 }}>
                          {q.co ? (q.co.startsWith("CO") ? q.co : `CO${q.co}`) : "CO1"}
                        </span>
                        <span className="badge b-blue" style={{ fontSize: ".72rem" }}>
                          {maxPts} pts
                        </span>
                      </div>
                      <div>
                        {submission.status === "graded" ? (
                          <div className="fac gap6">
                            <span className="txs tm fw7">Assigned Score:</span>
                            <span className="badge b-green" style={{ fontSize: ".85rem", fontWeight: 800 }}>
                              {ans?.pointsEarned ?? "—"} / {maxPts} pts
                            </span>
                          </div>
                        ) : (
                          <span className="badge b-amber" style={{ fontSize: ".75rem" }}>
                            Score Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Side-by-Side Content Grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, padding: "16px 20px" }}>
                      {/* Left: Question & Student Response */}
                      <div>
                        <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Question / Task</div>
                        <div style={{ fontSize: ".95rem", fontWeight: 600, color: "var(--t0)", marginBottom: 12, lineHeight: 1.5 }}>
                          {q.task || q.question}
                        </div>

                        {q.expectedOutput && (
                          <div style={{ padding: "8px 12px", background: "var(--px)", border: "1px solid var(--b1)", borderRadius: 6, fontSize: ".8rem", marginBottom: 12 }}>
                            <strong style={{ color: "var(--p)" }}>Expected Verification Output:</strong> {q.expectedOutput}
                          </div>
                        )}

                        <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Your Submitted Response</div>
                        <div style={{ padding: "12px 14px", background: "var(--bgl)", borderRadius: 6, fontSize: ".875rem", lineHeight: 1.6, border: "1px solid var(--b0)", minHeight: 60 }}>
                          {ans?.answer ? ans.answer : <span style={{ color: "var(--t2)", fontStyle: "italic" }}>— No text response submitted</span>}
                        </div>
                      </div>

                      {/* Right: Uploaded Proof of Work */}
                      <div style={{ borderLeft: "1px solid var(--b0)", paddingLeft: 16 }}>
                        <div className="txs fw7 tm mb6" style={{ textTransform: "uppercase" }}>
                          Uploaded Proof of Work (Evidence)
                        </div>

                        {proof && proof.url ? (
                          <div>
                            {(proof.fileType === "image" || /\.(png|jpe?g|webp|gif)/i.test(proof.fileName || proof.url)) ? (
                              <div>
                                <div
                                  style={{
                                    cursor: "pointer",
                                    border: "1px solid var(--b1)",
                                    borderRadius: 6,
                                    overflow: "hidden",
                                    background: "#000",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    maxHeight: 200,
                                  }}
                                  onClick={() => setActiveProofModal(proof)}
                                  title="Click to enlarge"
                                >
                                  <img
                                    src={proof.url}
                                    alt={proof.fileName || "Student Proof"}
                                    width="400"
                                    height="200"
                                    loading="lazy"
                                    style={{ maxWidth: "100%", maxHeight: 200, objectFit: "contain", display: "block" }}
                                  />
                                </div>
                                <div className="fac gap8 mt6" style={{ justifyContent: "space-between" }}>
                                  <span className="txs tm" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {proof.fileName || "proof_image.png"}
                                  </span>
                                  <button
                                    className="btn btn-ghost btn-sm"
                                    style={{ fontSize: ".75rem", padding: "2px 8px" }}
                                    onClick={() => setActiveProofModal(proof)}
                                  >
                                    Enlarge
                                  </button>
                                </div>
                              </div>
                            ) : (proof.fileType === "video" || /\.mp4$/i.test(proof.fileName || proof.url)) ? (
                              <div>
                                <video
                                  controls
                                  src={proof.url}
                                  style={{ width: "100%", maxHeight: 200, borderRadius: 6, background: "#000" }}
                                >
                                  Your browser does not support video.
                                </video>
                                <div className="txs tm mt6">Video: {proof.fileName || "proof_video.mp4"}</div>
                              </div>
                            ) : (
                              <div style={{ padding: "16px", background: "var(--bgl)", border: "1px solid var(--b1)", borderRadius: 6, textAlign: "center" }}>
                                <div style={{ fontSize: 32, marginBottom: 6 }}>
                                  {proof.fileName?.endsWith(".pdf") ? "" : ""}
                                </div>
                                <div className="fw7 ts mb4" style={{ wordBreak: "break-all" }}>
                                  {proof.fileName || "Submitted_Document"}
                                </div>
                                {proof.size && (
                                  <div className="txs tm mb10">{(proof.size / 1024).toFixed(1)} KB</div>
                                )}
                                <a
                                  href={proof.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn btn-outline btn-sm"
                                >
                                  Open Document
                                </a>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="alert al-warn" style={{ padding: "12px 14px", fontSize: ".82rem" }}>
                            No proof attached for this item.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : currentQuestions.length === 0 ? (
          <div className="empty">
            <div className="ei"></div>
            <h3>Questions not ready yet</h3>
            <p>Your instructor has not generated {phaseName[phase]} questions yet.</p>
          </div>
        ) : viewMode === "section_complete" ? (
          /* SECTION COMPLETE INTERMEDIATE SCREEN */
          <div className="card" style={{ maxWidth: 640, margin: "0 auto", textAlign: "center", padding: "36px 24px" }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}></div>
            <h2 style={{ color: "var(--p)", marginBottom: 8 }}>{phaseName[phase]} Completed!</h2>
            <p className="tl ts mb20">
              You have completed all {currentQuestions.length} {phase === "inlab" ? "procedure steps" : "questions"} with required proof of work.
            </p>

            <div style={{ background: "var(--bgl)", borderRadius: "var(--r2)", padding: "16px 20px", marginBottom: 24, display: "inline-block", textAlign: "left" }}>
              <div className="fac gap12 mb8">
                <span className="badge b-green">All Items Answered</span>
                <span className="badge b-purple">Proof Attached</span>
                <span className="badge b-blue">{currentQuestions.reduce((sum, q) => sum + (q.points || 0), 0)} pts total</span>
              </div>
              <div className="txs tm">Draft responses and verified proof files automatically saved.</div>
            </div>

            <div>
              {phase === "prelab" ? (
                <button
                  className="btn btn-primary btn-lg"
                  style={{ minHeight: 48, fontWeight: 700 }}
                  onClick={() => {
                    setPhase("inlab");
                    setStepIndex(0);
                    setViewMode("stepper");
                  }}
                >
                  Proceed to In-Lab Procedures →
                </button>
              ) : (
                <button
                  className="btn btn-primary btn-lg"
                  style={{ minHeight: 48, fontWeight: 700 }}
                  onClick={() => {
                    setPhase("postlab");
                    setStepIndex(0);
                    setViewMode("stepper");
                  }}
                >
                  Proceed to Post-Lab Evaluation →
                </button>
              )}
            </div>
          </div>
        ) : viewMode === "review" ? (
          /* FINAL REVIEW SCREEN BEFORE SUBMISSION */
          <div className="card mb20">
            <div className="card-h">
              <div>
                <h3 style={{ margin: 0 }}>Final Review & Proof Verification</h3>
                <p className="txs tl mt4">
                  Review your responses and attached evidence across all sections before submitting. Every step requires both an answer and uploaded proof of work.
                </p>
              </div>
            </div>
            <div className="card-b" style={{ padding: 0 }}>
              <div className="tbl-wrap">
                <table className="review-tbl">
                  <thead>
                    <tr>
                      <th>Section</th>
                      <th>Step / Item</th>
                      <th>Question / Task Summary</th>
                      <th>CO</th>
                      <th>Points</th>
                      <th>Answer Status</th>
                      <th>Proof of Work</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviewQuestions.map((q) => {
                      const isInLab = q.phase === "inlab";
                      const answered = hasAnswerForQ(q);
                      const proofAttached = !!proofs[q.id];

                      const phaseQuestions = allTopicQuestions
                        .filter(x => x.phase === q.phase)
                        .sort((a, b) => (a.step || 0) - (b.step || 0));
                      const phaseIdx = phaseQuestions.findIndex(x => x.id === q.id);

                      return (
                        <tr key={q.id}>
                          <td>
                            <span className={"badge " + (q.phase === "prelab" ? "b-blue" : q.phase === "inlab" ? "b-green" : "b-amber")}>
                              {q.phase === "prelab" ? "Pre-Lab" : q.phase === "inlab" ? "In-Lab" : "Post-Lab"}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{isInLab ? `Step ${q.step || phaseIdx + 1}` : phaseIdx + 1}</td>
                          <td style={{ maxWidth: 260, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {q.task || q.question}
                          </td>
                          <td><span className="badge b-purple">{q.co || "CO1"}</span></td>
                          <td>{q.points || 5} pts</td>
                          <td>
                            {answered ? (
                              <span className="badge b-green">Answered</span>
                            ) : (
                              <span className="badge b-red">Missing</span>
                            )}
                          </td>
                          <td>
                            {proofAttached ? (
                              <span className="badge b-green" title={proofs[q.id].fileName}>
                                {proofs[q.id].fileType === "image" ? "Photo" : proofs[q.id].fileType === "video" ? "Video" : "Document"}
                              </span>
                            ) : (
                              <span className="badge b-red">Missing Proof</span>
                            )}
                          </td>
                          <td>
                            <button
                              className="btn btn-ghost btn-sm"
                              style={{ minHeight: 36, padding: "4px 10px", fontSize: ".78rem" }}
                              onClick={() => jumpToQuestion(q.phase, phaseIdx)}
                            >
                              Go to ↗
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Validation Warning & Submit Area */}
              <div style={{ padding: "20px 24px", borderTop: "1px solid var(--b0)", background: "var(--bgl)" }}>
                {(() => {
                  const missingAnswers = currentQuestions.filter(q => !hasAnswerForQ(q));
                  const missingProofs = currentQuestions.filter(q => !proofs[q.id]);
                  const canSubmit = missingAnswers.length === 0 && missingProofs.length === 0;

                  return (
                    <div>
                      {!canSubmit && (
                        <div className="alert al-warn mb16" style={{ fontWeight: 600 }}>
                          Cannot submit yet: {missingAnswers.length > 0 ? `${missingAnswers.length} item(s) missing answers. ` : ""}
                          {missingProofs.length > 0 ? `${missingProofs.length} item(s) missing required proof of work.` : ""}
                          Please attach proofs and answers for all steps before submitting.
                        </div>
                      )}

                      <div className="fb gap16" style={{ flexWrap: "wrap", alignItems: "center" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--p)" }}>
                            Ready to submit your laboratory manual & evidence?
                          </div>
                          <div className="txs tl mt4">
                            All submissions are graded manually by your instructor based on submitted proof.
                          </div>
                        </div>
                        <button
                          className="btn btn-success btn-lg"
                          style={{ minHeight: 48, fontWeight: 700, padding: "12px 28px" }}
                          onClick={submitActivity}
                          disabled={submitting || !canSubmit}
                        >
                          {submitting ? <><Spinner /> Submitting Manual & Proofs...</> : "Submit Laboratory Activity"}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        ) : (
          /* ONE QUESTION AT A TIME STEPPER VIEW WITH ATTACHED PROOF SLOT */
          <div className="stepper-box">
            {/* Header: Section & Progress */}
            <div className="stepper-header">
              <div className="stepper-title">
                {phaseName[phase]} — {phase === "inlab" ? `Step ${stepIndex + 1}` : `Question ${stepIndex + 1}`} of {currentQuestions.length}
              </div>
              <div className="fac gap8">
                {autosaveStatus && <span className="txs tm" style={{ color: "var(--ok)", fontWeight: 600 }}>{autosaveStatus}</span>}
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ minHeight: 36, fontSize: ".78rem" }}
                  onClick={() => setViewMode("review")}
                >
                  Review All Items
                </button>
              </div>
            </div>

            {/* Smooth animated progress bar */}
            <div className="stepper-prog">
              <div
                className="stepper-prog-fill"
                style={{ width: `${((stepIndex + 1) / currentQuestions.length) * 100}%` }}
              />
            </div>

            {/* Current Item Card */}
            {currentQ && (
              <div key={currentQ.id} className="fade-in">
                {/* Meta Badges: CO and Points */}
                <div className="fac gap8 mb12">
                  <span className="badge b-purple" style={{ fontWeight: 800, fontSize: ".76rem", padding: "4px 10px" }}>
                    {currentQ.co ? (currentQ.co.startsWith("CO") ? currentQ.co : `CO${currentQ.co}`) : "CO1"}
                  </span>
                  <span className="badge b-blue" style={{ fontSize: ".76rem", padding: "4px 10px" }}>
                    {currentQ.points || 5} point{(currentQ.points || 5) > 1 ? "s" : ""}
                  </span>
                </div>

                {/* The Question Text */}
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--t0)", marginBottom: 16, lineHeight: 1.5 }}>
                  {currentQ.task || currentQ.question}
                </div>

                {/* In-Lab Expected Output prompt */}
                {phase === "inlab" && currentQ.expectedOutput && (
                  <div style={{ marginBottom: 16, padding: "10px 14px", background: "var(--px)", border: "1px solid var(--b1)", borderRadius: "var(--r1)", fontSize: ".855rem" }}>
                    <strong style={{ color: "var(--p)" }}>Expected Verification Output:</strong>{" "}
                    <span style={{ color: "var(--t0)" }}>{currentQ.expectedOutput}</span>
                  </div>
                )}

                {/* Input Component based on type */}
                {currentQ.type === "multiple_choice" && (currentQ.options || currentQ.choices) ? (
                  /* Multiple Choice: Radio buttons A, B, C, D */
                  (() => {
                    const norm = sortAndNormalizeChoices(currentQ.options || currentQ.choices, currentQ.answer);
                    return (
                      <div style={{ marginTop: 8 }}>
                        {Object.entries(norm.options).map(([k, v]) => {
                          const isSelected = selectedAnswers[currentQ.id] === k;
                          return (
                            <button
                              key={k}
                              type="button"
                              className={"student-choice-btn" + (isSelected ? " selected" : "")}
                              onClick={() => {
                                setSelectedAnswers(prev => ({ ...prev, [currentQ.id]: k }));
                              }}
                            >
                              <div
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: "50%",
                                  border: "2px solid " + (isSelected ? "var(--p)" : "var(--b1)"),
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  background: isSelected ? "var(--p)" : "#fff",
                                  color: "#fff",
                                  fontWeight: 800,
                                  fontSize: ".75rem",
                                  flexShrink: 0,
                                }}
                              >
                                {k.toUpperCase()}
                              </div>
                              <span style={{ color: "var(--t0)" }}>{v}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()
                ) : phase === "inlab" ? (
                  /* In-Lab Step: Checkbox 'Mark as done' + observations */
                  <div style={{ marginTop: 8 }}>
                    <div
                      className={"student-check-btn" + (inlabDone[currentQ.id] ? " checked" : "")}
                      onClick={() => setInlabDone(prev => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))}
                    >
                      <input
                        type="checkbox"
                        checked={!!inlabDone[currentQ.id]}
                        onChange={() => {}}
                        style={{ width: 22, height: 22, cursor: "pointer" }}
                      />
                      <strong style={{ fontSize: "1rem", color: inlabDone[currentQ.id] ? "var(--ok)" : "var(--t0)" }}>
                        {inlabDone[currentQ.id] ? "Step Completed & Verified" : "Mark Step as Completed"}
                      </strong>
                    </div>

                    <div className="fg mt12">
                      <label className="fl">Observations & Terminal / Program Output (Optional)</label>
                      <textarea
                        className="fc"
                        rows={3}
                        placeholder="Document any output, command logs, or observations..."
                        value={inlabNotes[currentQ.id] || ""}
                        onChange={e => setInlabNotes(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                      />
                    </div>
                  </div>
                ) : currentQ.type === "identification" ? (
                  /* Identification: Single-line text input */
                  <div className="fg mt12">
                    <label className="fl">Your Answer</label>
                    <input
                      type="text"
                      className="fc"
                      style={{ minHeight: 48, fontSize: "1rem" }}
                      placeholder="Type your answer here..."
                      value={textAnswers[currentQ.id] || ""}
                      onChange={e => setTextAnswers(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                    />
                  </div>
                ) : (
                  /* Short Answer / Essay */
                  <div className="fg mt12">
                    <label className="fl">Your Response</label>
                    <textarea
                      className="fc"
                      rows={4}
                      placeholder="Write your explanation or reflection here..."
                      value={textAnswers[currentQ.id] || ""}
                      onChange={e => setTextAnswers(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                    />
                  </div>
                )}

                {/* Mandatory Proof Upload Slot Attached to this Item */}
                <div style={{
                  marginTop: 20,
                  padding: "16px 18px",
                  borderRadius: "var(--r2)",
                  border: proofErrors[currentQ.id] ? "2px solid var(--err)" : proofs[currentQ.id] ? "1.5px solid var(--ok)" : "2px dashed var(--p)",
                  background: proofs[currentQ.id] ? "#F0FDF4" : "#F8FAFC",
                  transition: "all 0.2s ease"
                }}>
                  <div className="fb mb8" style={{ alignItems: "center" }}>
                    <div className="fac gap8">
                      <span style={{ fontSize: "1.2rem" }}></span>
                      <span className="fw7" style={{ fontSize: ".9rem", color: "var(--t0)" }}>
                        Required Proof of Work
                      </span>
                      <span className="badge b-red" style={{ fontSize: ".68rem", fontWeight: 800 }}>
                        MANDATORY EVIDENCE
                      </span>
                    </div>
                    {proofs[currentQ.id] && (
                      <span className="badge b-green" style={{ fontSize: ".74rem", fontWeight: 700 }}>
                        Proof Attached
                      </span>
                    )}
                  </div>

                  <div className="txs tm mb12" style={{ lineHeight: 1.5, color: "var(--t1)" }}>
                    <strong>Required Evidence:</strong> {getExpectedProofLabel(currentQ, phase)}
                  </div>

                  {/* Uploaded Proof Preview Card */}
                  {proofs[currentQ.id] ? (
                    <div style={{ background: "#fff", border: "1px solid var(--b0)", borderRadius: 8, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                      <div className="fac gap12" style={{ overflow: "hidden", minWidth: 200 }}>
                        {proofs[currentQ.id].fileType === "image" ? (
                          <img
                            src={proofs[currentQ.id].url}
                            alt="Proof preview thumbnail"
                            width="50"
                            height="50"
                            style={{ width: 50, height: 50, objectFit: "cover", borderRadius: 6, cursor: "pointer", border: "1px solid var(--b1)" }}
                            onClick={() => setActiveProofModal(proofs[currentQ.id])}
                            title="Click to enlarge"
                          />
                        ) : (
                          <div style={{ fontSize: 32, lineHeight: 1 }}>
                            {proofs[currentQ.id].fileType === "video" ? "" : ""}
                          </div>
                        )}
                        <div style={{ overflow: "hidden" }}>
                          <div className="fw7 ts" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 260 }}>
                            {proofs[currentQ.id].fileName}
                          </div>
                          <div className="txs tm">
                            {proofs[currentQ.id].size ? `${(proofs[currentQ.id].size / 1024).toFixed(1)} KB • ` : ""}
                            <span style={{ color: "var(--ok)", fontWeight: 700 }}>Attached</span>
                          </div>
                        </div>
                      </div>

                      <div className="fac gap8">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ fontSize: ".76rem", padding: "4px 10px" }}
                          onClick={() => setActiveProofModal(proofs[currentQ.id])}
                        >
                          View Proof
                        </button>
                        <label
                          className="btn btn-outline btn-sm"
                          style={{ fontSize: ".76rem", padding: "4px 10px", cursor: "pointer", margin: 0 }}
                        >
                          Replace File
                          <input
                            type="file"
                            accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,video/mp4"
                            style={{ display: "none" }}
                            onChange={e => handleProofFileSelected(currentQ.id, e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    /* Drop/Upload Area */
                    <div>
                      <label
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "20px 16px",
                          border: "2px dashed var(--b1)",
                          borderRadius: 8,
                          background: "#fff",
                          cursor: uploadingProof[currentQ.id] ? "wait" : "pointer",
                          textAlign: "center"
                        }}
                      >
                        <input
                          type="file"
                          accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,video/mp4"
                          style={{ display: "none" }}
                          disabled={uploadingProof[currentQ.id]}
                          onChange={e => handleProofFileSelected(currentQ.id, e.target.files?.[0])}
                        />
                        {uploadingProof[currentQ.id] ? (
                          <div>
                            <Spinner />
                            <div className="txs fw7 mt8" style={{ color: "var(--p)" }}>
                              Uploading proof ({uploadProgress[currentQ.id] || 0}%)...
                            </div>
                          </div>
                        ) : (
                          <>
                            <div style={{ fontSize: 28, marginBottom: 4 }}></div>
                            <div style={{ fontSize: ".92rem", fontWeight: 700, color: "var(--p)" }}>
                              Click to choose file or drag & drop proof here
                            </div>
                            <div className="txs tm mt4">
                              Accepted: Photos (PNG/JPG), Screen Recordings (MP4), Documents (PDF/DOCX) • Max 10MB
                            </div>
                          </>
                        )}
                      </label>
                    </div>
                  )}

                  {proofErrors[currentQ.id] && (
                    <div className="txs mt8" style={{ color: "var(--err)", fontWeight: 700 }}>
                      {proofErrors[currentQ.id]}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="nav-btn-bar">
              <button
                className="btn btn-ghost nav-btn"
                onClick={handlePrev}
                disabled={stepIndex === 0}
              >
                ← Previous
              </button>

              <div className="fac gap12" style={{ marginLeft: "auto" }}>
                {!isCurrentItemAnswered() && (
                  <span className="txs fw7" style={{ color: "var(--err)" }}>
                    {!hasAnswerForQ(currentQ)
                      ? (phase === "inlab" ? "Mark step as completed to continue" : "Response required to continue")
                      : !proofs[currentQ.id]
                        ? "Proof upload is required to proceed"
                        : ""}
                  </span>
                )}

                <button
                  className="btn btn-primary nav-btn"
                  onClick={handleNext}
                  disabled={!isCurrentItemAnswered() || uploadingProof[currentQ.id]}
                >
                  {stepIndex === currentQuestions.length - 1
                    ? (phase === "postlab" ? "Finish & Review All →" : "Section Complete →")
                    : "Next →"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Collapsed Grading Rubric Card at the Bottom */}
        <GradingRubricCard
          rubric={topic.rubric || topic.syllabusLab?.rubric}
          isHardware={/robot|hardware|circuit|sensor|arduino/i.test(`${subject?.code || ''} ${subject?.name || ''} ${topic.title}`)}
        />

        {/* Student Proof Inspection Modal (Lightbox) */}
        {activeProofModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.85)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 24,
            }}
            onClick={() => setActiveProofModal(null)}
          >
            <div
              style={{
                maxWidth: "92vw",
                maxHeight: "92vh",
                background: "#fff",
                borderRadius: 8,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ padding: "12px 18px", background: "var(--bgl)", borderBottom: "1px solid var(--b0)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="fw7 ts">
                  {activeProofModal.fileName || "Uploaded Proof of Work"}
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setActiveProofModal(null)}
                  aria-label="Close proof preview dialog"
                  style={{ fontWeight: 800, fontSize: "1.1rem", padding: "0 8px" }}
                >
                  ×
                </button>
              </div>

              <div style={{ padding: 16, background: "#111", display: "flex", alignItems: "center", justifyContent: "center", overflow: "auto" }}>
                {(activeProofModal.fileType === "image" || /\.(png|jpe?g|webp|gif)/i.test(activeProofModal.fileName || activeProofModal.url)) ? (
                  <img
                    src={activeProofModal.url}
                    alt={activeProofModal.fileName || "Enlarged Proof Preview"}
                    width="800"
                    height="600"
                    style={{ maxWidth: "100%", maxHeight: "75vh", objectFit: "contain", borderRadius: 4 }}
                  />
                ) : (activeProofModal.fileType === "video" || /\.mp4$/i.test(activeProofModal.fileName || activeProofModal.url)) ? (
                  <video
                    controls
                    src={activeProofModal.url}
                    style={{ maxWidth: "100%", maxHeight: "75vh", borderRadius: 4 }}
                  >
                    Your browser does not support video.
                  </video>
                ) : (
                  <div style={{ padding: 32, textAlign: "center", color: "#fff" }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}></div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 8 }}>{activeProofModal.fileName}</div>
                    <a
                      href={activeProofModal.url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary"
                    >
                      Download / View Document
                    </a>
                  </div>
                )}
              </div>

              <div style={{ padding: "10px 18px", background: "var(--bgl)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="txs tm">
                  {activeProofModal.size ? `${(activeProofModal.size / 1024).toFixed(1)} KB • ` : ""}
                  Uploaded by student as official evidence
                </span>
                <a
                  href={activeProofModal.url}
                  target="_blank"
                  rel="noreferrer"
                  download={activeProofModal.fileName}
                  className="btn btn-outline btn-sm"
                >
                  ↗ Open in New Window
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
