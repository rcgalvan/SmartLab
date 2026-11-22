import { useState, useMemo } from "react";
import { DB, persist, flush } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import Spinner from "../../components/common/Spinner";
import { phaseName, phaseBadge } from "../../utils/constants";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function ViewSubmission({ user, subId, setPage, sidebar }) {
  const router = useRouter();
  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;
  const sub = DB.submissions.find(s => String(s.id) === String(subId));
  if (!sub) {
    return (
      <div className="layout">
        <Sidebar items={sidebarItems} active="submissions" onNav={setPage} />
        <main className="main fade-in">
          <BackButton label="Back to Submissions" fallback={ROUTES.INSTRUCTOR.SUBMISSIONS} onBack={() => setPage ? setPage("submissions") : router?.navigate(ROUTES.INSTRUCTOR.SUBMISSIONS)} />
          <div className="card p24 text-center">
            <h3>Submission not found</h3>
            <button className="btn btn-ghost mt16" onClick={() => setPage ? setPage("submissions") : router?.navigate(ROUTES.INSTRUCTOR.SUBMISSIONS)}>← Back to Submissions</button>
          </div>
        </main>
      </div>
    );
  }

  const student = DB.users.find(u => String(u.id) === String(sub.studentId)) || { name: sub.studentName || "Student", studentId: sub.studentId };
  const topic = DB.topics.find(t => String(t.id) === String(sub.topicId) || String(t.id) === String(sub.labId));
  const subject = topic ? DB.subjects.find(s => String(s.id) === String(topic.subjectId)) : null;

  // Retrieve questions for this submission
  let questions = DB.questions.filter(q => (String(q.topicId) === String(sub.topicId) || String(q.topicId) === String(sub.labId)) && q.phase === sub.phase).sort((a, b) => (a.step || 0) - (b.step || 0));
  if (questions.length === 0 && sub.answers && sub.answers.length > 0) {
    questions = sub.answers.map((a, i) => ({
      id: a.questionId || i + 1,
      question: a.question || `Task / Step ${i + 1}`,
      points: a.points || 10,
      co: a.co || "CO1",
      phase: sub.phase,
    }));
  }

  const answers = (sub.answers && sub.answers.length > 0) ? sub.answers : DB.answers.filter(a => String(a.submissionId) === String(sub.id));
  const proofs = sub.proofs || [];

  // Manual grading state initialized from existing record
  const [itemScores, setItemScores] = useState(() => {
    const map = {};
    questions.forEach(q => {
      const matchAns = answers.find(a => String(a.questionId) === String(q.id));
      if (matchAns && matchAns.pointsEarned !== null && matchAns.pointsEarned !== undefined) {
        map[q.id] = Number(matchAns.pointsEarned);
      } else if (sub.status === "graded" && sub.score !== null) {
        map[q.id] = q.points || 5;
      } else {
        map[q.id] = "";
      }
    });
    return map;
  });

  const [feedback, setFeedback] = useState(sub.feedback || "");
  const [rubricCriteria, setRubricCriteria] = useState(sub.rubricCriteria || "3 - Proficient");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [lightboxProof, setLightboxProof] = useState(null);

  const totalMaxPoints = questions.reduce((sum, q) => sum + (q.points || 5), 0) || sub.maxScore || sub.totalPoints || 100;
  const currentTotalEarned = Object.values(itemScores).reduce((sum, val) => sum + (Number(val) || 0), 0);

  const handleScoreChange = (qId, val, maxPts) => {
    if (val === "") {
      setItemScores(prev => ({ ...prev, [qId]: "" }));
      return;
    }
    const num = Math.max(0, Math.min(maxPts, Number(val)));
    setItemScores(prev => ({ ...prev, [qId]: num }));
  };

  const saveGrading = async (newStatus = "graded") => {
    if (newStatus === "returned" && !feedback.trim()) {
      alert("Please provide specific feedback or remarks explaining what the student needs to revise or replace.");
      return;
    }

    setSaving(true);
    setSaveMessage("");

    // Calculate final score
    const finalScore = newStatus === "graded" ? Math.round(currentTotalEarned * 10) / 10 : null;

    // Update submission record
    sub.status = newStatus;
    sub.score = finalScore;
    sub.maxScore = totalMaxPoints;
    sub.totalPoints = totalMaxPoints;
    sub.feedback = feedback.trim();
    sub.rubricCriteria = rubricCriteria;
    sub.gradedBy = user.name || "Instructor";
    sub.gradedAt = new Date().toISOString();

    // Update answers pointsEarned
    if (sub.answers && sub.answers.length > 0) {
      sub.answers = sub.answers.map(ans => ({
        ...ans,
        pointsEarned: itemScores[ans.questionId] !== "" ? Number(itemScores[ans.questionId]) : 0,
      }));
    }

    // Sync with DB.answers
    DB.answers.forEach(a => {
      if (String(a.submissionId) === String(sub.id)) {
        if (itemScores[a.questionId] !== undefined && itemScores[a.questionId] !== "") {
          a.pointsEarned = Number(itemScores[a.questionId]);
        }
      }
    });

    try {
      await persist();
      setSaveMessage(newStatus === "graded" ? "✅ Grade saved and submission marked as Graded!" : newStatus === "returned" ? "⚠️ Submission returned to student for revision." : "👀 Submission marked as Under Review.");
      setTimeout(() => setSaveMessage(""), 3500);
    } catch (err) {
      console.warn("Failed to persist grading:", err);
      alert("Error saving grade: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="submissions" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Submissions" fallback={ROUTES.INSTRUCTOR.SUBMISSIONS} onBack={() => setPage ? setPage("submissions") : router?.navigate(ROUTES.INSTRUCTOR.SUBMISSIONS)} />
        {/* Navigation Breadcrumb */}
        <div className="txs tm mb16 fac gap8">
          <span onClick={() => setPage ? setPage("submissions") : router?.navigate(ROUTES.INSTRUCTOR.SUBMISSIONS)} style={{ color: "var(--t2)", cursor: "pointer" }}>Submissions</span>
          <span>›</span>
          <span className="fw7">{student.name} — {phaseName[sub.phase] || sub.phase}</span>
        </div>

        {/* Top Header Card */}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "18px 24px" }}>
            <div className="fb gap16" style={{ flexWrap: "wrap", alignItems: "center" }}>
              <div>
                <div className="fac gap12 mb8">
                  <div className="avatar" style={{ width: 48, height: 48, background: "var(--pl)", color: "var(--p)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{student.name}</div>
                    <div className="txs tm">{student.studentId || student.email} {sub.section ? `• Section: ${sub.section}` : ""}</div>
                  </div>
                </div>
                <div className="fac gap16 txs tm" style={{ flexWrap: "wrap" }}>
                  <span>📚 <strong>{subject ? (subject.code === subject.name || !subject.name ? subject.code : `${subject.code} — ${subject.name}`) : "BSIT Laboratory"}</strong></span>
                  <span>🔬 <strong>{topic ? topic.title : "Lab Exercise"}</strong></span>
                  <span>📅 Submitted: <strong>{sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : "—"}</strong></span>
                </div>
              </div>

              {/* Status & Quick Score Badge */}
              <div style={{ textAlign: "right" }}>
                <div className="mb6">
                  <span className={"badge " + (sub.status === "graded" ? "b-green" : sub.status === "returned" ? "b-red" : sub.status === "under_review" ? "b-purple" : "b-amber")} style={{ fontSize: ".82rem", padding: "6px 12px" }}>
                    {sub.status === "graded" ? "✅ Graded" : sub.status === "returned" ? "⚠️ Returned for Revision" : sub.status === "under_review" ? "👀 Under Review" : "⏳ Submitted (Waiting Review)"}
                  </span>
                </div>
                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "var(--p)", lineHeight: 1.1 }}>
                  {currentTotalEarned} / {totalMaxPoints} <span style={{ fontSize: ".9rem", fontWeight: 600, color: "var(--t2)" }}>pts</span>
                </div>
                <div className="txs tm mt2">
                  {totalMaxPoints > 0 ? `${Math.round((currentTotalEarned / totalMaxPoints) * 100)}% Current Grade` : ""}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback / Save Toast */}
        {saveMessage && (
          <div className="alert al-ok mb20" style={{ fontWeight: 600 }}>
            {saveMessage}
          </div>
        )}

        {/* Main Review Section: Side-by-Side Student Answers & Uploaded Proofs */}
        <div className="mb24">
          <div className="fb mb12" style={{ alignItems: "center" }}>
            <h2 style={{ fontSize: "1.2rem", margin: 0 }}>
              🔬 Evidence-Based Grading ({questions.length} Items)
            </h2>
            <span className="txs tm">
              Assign scores strictly according to the verified proof of work uploaded by the student.
            </span>
          </div>

          {questions.map((q, i) => {
            const ans = answers.find(a => String(a.questionId) === String(q.id));
            const proof = proofs.find(p => String(p.questionId) === String(q.id)) || (proofs.length === 1 ? proofs[0] : null);
            const maxPts = q.points || 5;

            return (
              <div key={q.id} className="card mb20" style={{ border: "1px solid var(--b1)", borderRadius: "var(--r2)", overflow: "hidden" }}>
                {/* Item Card Header */}
                <div style={{ padding: "10px 18px", background: "var(--bgl)", borderBottom: "1px solid var(--b0)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div className="fac gap8">
                    <span className="qnum" style={{ margin: 0, width: 28, height: 28, fontSize: ".82rem" }}>
                      {sub.phase === "inlab" ? `Step ${q.step || i + 1}` : i + 1}
                    </span>
                    <span className="badge b-purple" style={{ fontSize: ".72rem", fontWeight: 700 }}>
                      {q.co ? (q.co.startsWith("CO") ? q.co : `CO${q.co}`) : "CO1"}
                    </span>
                    <span className="badge b-blue" style={{ fontSize: ".72rem" }}>
                      Max {maxPts} pts
                    </span>
                  </div>
                  <div className="fac gap8">
                    <label className="txs fw7 tm" style={{ textTransform: "uppercase" }}>Score Assigned:</label>
                    <input
                      type="number"
                      className="fc"
                      style={{ width: 75, padding: "4px 8px", fontSize: ".95rem", fontWeight: 700, textAlign: "center", minHeight: 32 }}
                      min={0}
                      max={maxPts}
                      step="0.5"
                      placeholder="0"
                      value={itemScores[q.id] ?? ""}
                      onChange={e => handleScoreChange(q.id, e.target.value, maxPts)}
                    />
                    <span className="txs fw7 tm">/ {maxPts}</span>
                  </div>
                </div>

                {/* Side-by-Side Content Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, padding: "16px 20px" }}>
                  {/* Left Column: Question & Student Response */}
                  <div>
                    <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Question / Task</div>
                    <div style={{ fontSize: ".95rem", fontWeight: 600, color: "var(--t0)", marginBottom: 12, lineHeight: 1.5 }}>
                      {q.task || q.question}
                    </div>

                    {q.expectedOutput && (
                      <div style={{ padding: "8px 12px", background: "var(--px)", border: "1px solid var(--b1)", borderRadius: 6, fontSize: ".8rem", marginBottom: 12 }}>
                        <strong style={{ color: "var(--p)" }}>🎯 Expected Verification Output:</strong> {q.expectedOutput}
                      </div>
                    )}

                    <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Student Response</div>
                    <div style={{ padding: "12px 14px", background: "var(--bgl)", borderRadius: 6, fontSize: ".875rem", lineHeight: 1.6, border: "1px solid var(--b0)", minHeight: 70 }}>
                      {ans?.answer ? ans.answer : <span style={{ color: "var(--t2)", fontStyle: "italic" }}>— No text response submitted</span>}
                    </div>

                    {q.type === "multiple_choice" && q.options && (
                      <div className="mt8 txs tm">
                        {Object.entries(q.options).map(([k, v]) => (
                          <div key={k} style={{ padding: "2px 0", color: ans?.answer === k ? "var(--p)" : "inherit", fontWeight: ans?.answer === k ? 700 : 400 }}>
                            {ans?.answer === k ? "● " : "○ "}<strong>{k.toUpperCase()}.</strong> {v}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Uploaded Proof of Work (Evidence) */}
                  <div style={{ borderLeft: "1px solid var(--b0)", paddingLeft: 16 }}>
                    <div className="fb mb6" style={{ alignItems: "center" }}>
                      <span className="txs fw7 tm" style={{ textTransform: "uppercase" }}>
                        📸 Uploaded Proof of Work
                      </span>
                      {proof?.uploadedAt && (
                        <span className="txs tm" style={{ fontSize: ".72rem" }}>
                          {new Date(proof.uploadedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>

                    {proof && proof.url ? (
                      <div>
                        {/* Image Proof */}
                        {(proof.type === "image" || proof.mimeType?.startsWith("image/") || /\.(png|jpe?g|webp|gif)/i.test(proof.fileName || proof.url)) ? (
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
                                maxHeight: 220,
                              }}
                              onClick={() => setLightboxProof(proof)}
                              title="Click to view full image"
                            >
                              <img
                                src={proof.url}
                                alt={proof.fileName || "Student Proof"}
                                width="400"
                                height="220"
                                loading="lazy"
                                style={{ maxWidth: "100%", maxHeight: 220, objectFit: "contain", display: "block" }}
                              />
                            </div>
                            <div className="fac gap8 mt6" style={{ justifyContent: "space-between" }}>
                              <span className="txs tm" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                📎 {proof.fileName || "proof_image.png"}
                              </span>
                              <button
                                className="btn btn-ghost btn-sm"
                                style={{ fontSize: ".75rem", padding: "2px 8px", minHeight: 28 }}
                                onClick={() => setLightboxProof(proof)}
                              >
                                🔍 Click to Enlarge
                              </button>
                            </div>
                          </div>
                        ) : (proof.type === "video" || proof.mimeType?.startsWith("video/") || /\.mp4$/i.test(proof.fileName || proof.url)) ? (
                          /* Video Proof */
                          <div>
                            <video
                              controls
                              src={proof.url}
                              style={{ width: "100%", maxHeight: 220, borderRadius: 6, background: "#000" }}
                            >
                              Your browser does not support the video tag.
                            </video>
                            <div className="txs tm mt6">
                              🎬 <strong>Video Evidence:</strong> {proof.fileName || "student_video.mp4"}
                            </div>
                          </div>
                        ) : (
                          /* Document or PDF Proof */
                          <div style={{ padding: "16px", background: "var(--bgl)", border: "1px solid var(--b1)", borderRadius: 6, textAlign: "center" }}>
                            <div style={{ fontSize: 36, marginBottom: 8 }}>
                              {proof.fileName?.endsWith(".pdf") ? "📄" : "📝"}
                            </div>
                            <div className="fw7 ts" style={{ marginBottom: 4, wordBreak: "break-all" }}>
                              {proof.fileName || "Submitted_Document"}
                            </div>
                            {proof.fileSize && (
                              <div className="txs tm mb12">
                                {(proof.fileSize / 1024).toFixed(1)} KB
                              </div>
                            )}
                            <a
                              href={proof.url}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-outline btn-sm"
                              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                            >
                              📥 Open / Download File
                            </a>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="alert al-warn" style={{ padding: "14px 16px", fontSize: ".85rem", marginTop: 8 }}>
                        ⚠️ <strong>No proof uploaded.</strong> The student did not attach any photo, screenshot, video, or file for this item.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Evaluation Summary & Manual Grading Actions Card */}
        <div className="card mb24" style={{ border: "2px solid var(--p)", borderRadius: "var(--r2)" }}>
          <div className="card-h" style={{ background: "var(--px)", padding: "14px 20px" }}>
            <h3 style={{ margin: 0, color: "var(--p)" }}>
              🎓 Official Instructor Evaluation & Rubric Grading
            </h3>
          </div>
          <div className="card-b" style={{ padding: "20px 24px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20, marginBottom: 20 }}>
              {/* Rubric Criteria Selector */}
              <div>
                <label className="fl" style={{ fontWeight: 700 }}>STI WNU CICT Grading Rubric Level</label>
                <select
                  className="fc"
                  value={rubricCriteria}
                  onChange={e => setRubricCriteria(e.target.value)}
                  style={{ fontWeight: 600 }}
                >
                  <option value="4 - Exemplary">4 - Exemplary (100% complete; comprehensive proof & accurate verification)</option>
                  <option value="3 - Proficient">3 - Proficient (75% complete; working solution verified with minor observations)</option>
                  <option value="2 - Developing">2 - Developing (50% complete; partial evidence or notable execution gaps)</option>
                  <option value="1 - Beginning">1 - Beginning (&lt; 50% complete; minimal proof or critical procedure flaws)</option>
                  <option value="0 - Incomplete">0 - Incomplete (No functional progress or missing required evidence)</option>
                </select>
              </div>

              {/* Total Final Score Display */}
              <div>
                <label className="fl" style={{ fontWeight: 700 }}>Total Final Score (Sum of Items)</label>
                <div className="fac gap12">
                  <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--p)", lineHeight: 1 }}>
                    {currentTotalEarned} / {totalMaxPoints}
                  </div>
                  <span className="badge b-green" style={{ fontSize: ".85rem", padding: "4px 10px" }}>
                    {totalMaxPoints > 0 ? `${Math.round((currentTotalEarned / totalMaxPoints) * 100)}%` : "0%"}
                  </span>
                </div>
                <div className="txs tm mt4">Score is based exclusively on the instructor's assessment of student proof.</div>
              </div>
            </div>

            {/* Remarks / Feedback */}
            <div className="fg mb20">
              <label className="fl" style={{ fontWeight: 700 }}>
                Instructor Feedback & Remarks for Student
                <span className="txs tm" style={{ fontWeight: 400, marginLeft: 8 }}>(Required if returning for revision)</span>
              </label>
              <textarea
                className="fc"
                rows={3}
                placeholder="Enter academic feedback, assessment notes on submitted proof, or instructions for required revisions..."
                value={feedback}
                onChange={e => setFeedback(e.target.value)}
              />
            </div>

            {/* Action Buttons */}
            <div className="fb gap16" style={{ flexWrap: "wrap", alignItems: "center", borderTop: "1px solid var(--b0)", paddingTop: 16 }}>
              <button className="btn btn-ghost" onClick={() => setPage("submissions")}>
                ← Back to Submissions
              </button>

              <div className="fac gap12" style={{ marginLeft: "auto", flexWrap: "wrap" }}>
                <button
                  className="btn btn-outline"
                  onClick={() => saveGrading("under_review")}
                  disabled={saving}
                  style={{ minHeight: 44 }}
                >
                  👀 Mark as Under Review
                </button>

                <button
                  className="btn btn-outline"
                  style={{ minHeight: 44, color: "var(--err)", borderColor: "var(--err)" }}
                  onClick={() => saveGrading("returned")}
                  disabled={saving}
                >
                  🔄 Return for Revision
                </button>

                <button
                  className="btn btn-success btn-lg"
                  onClick={() => saveGrading("graded")}
                  disabled={saving}
                  style={{ minHeight: 44, fontWeight: 700, padding: "10px 24px" }}
                >
                  {saving ? "Saving..." : "💾 Save Grade & Mark as Graded"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full Image Lightbox Modal */}
        {lightboxProof && (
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
            onClick={() => setLightboxProof(null)}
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
                  📸 {lightboxProof.fileName || "Student Proof of Work"}
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLightboxProof(null)}
                  aria-label="Close proof preview"
                  style={{ fontWeight: 800, fontSize: "1.1rem", padding: "0 8px" }}
                >
                  ✕
                </button>
              </div>
              <div style={{ padding: 12, background: "#111", display: "flex", alignItems: "center", justifyContent: "center", overflow: "auto" }}>
                <img
                  src={lightboxProof.url}
                  alt={lightboxProof.fileName || "Enlarged Student Proof"}
                  width="800"
                  height="600"
                  style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain", borderRadius: 4 }}
                />
              </div>
              <div style={{ padding: "8px 16px", background: "var(--bgl)", textAlign: "right" }}>
                <a
                  href={lightboxProof.url}
                  target="_blank"
                  rel="noreferrer"
                  download={lightboxProof.fileName}
                  className="btn btn-primary btn-sm"
                >
                  📥 Open in New Tab
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
