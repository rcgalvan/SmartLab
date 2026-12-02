import { useState } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { STUDENT_SIDEBAR_ITEMS } from "./StudentDashboard";
import { phaseName, phaseBadge } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function StudentResults({ user, setPage, sidebar }) {
  const router = useRouter();
  const sidebarItems = sidebar || STUDENT_SIDEBAR_ITEMS;

  const enrolled = DB.enrollments.filter(e => String(e.studentId) === String(user.id));
  const mySubjects = DB.subjects.filter(s => enrolled.some(e => String(e.subjectId) === String(s.id)));
  const subs = DB.submissions.filter(s => String(s.studentId) === String(user.id) && (s.status === "submitted" || s.status === "graded" || s.status === "under_review" || s.status === "returned"));

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="results" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.STUDENT.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} />

        <div className="ph">
          <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>My Results <AppIcon name="results" size={24} style={{ color: "#2D5F9F" }} /></h1>
          <p>Review official instructor evaluations, grading, and feedback for all your submitted lab manuals.</p>
        </div>

        {subs.length === 0 ? (
          <div className="empty">
            <div className="ei"><AppIcon name="results" size={40} strokeWidth={1.6} /></div>
            <h3>No results yet</h3>
            <p>Complete and submit a laboratory manual to see your evaluation records.</p>
            <button
              className="btn btn-primary mt16"
              onClick={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)}
            >
              Go to My Labs
            </button>
          </div>
        ) : (
          <div className="card">
            <div className="card-b" style={{ padding: 0 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Lab Topic</th>
                      <th>Subject</th>
                      <th>Phase</th>
                      <th>Status</th>
                      <th>Official Grade</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subs.map(sub => {
                      const topic = DB.topics.find(t => String(t.id) === String(sub.topicId) || String(t.id) === String(sub.labId));
                      const subj = mySubjects.find(s => String(s.id) === String(topic && topic.subjectId));
                      const isGraded = sub.status === "graded" && sub.score !== null;
                      const maxPts = sub.maxScore || sub.totalPoints || 100;
                      const pct = isGraded && maxPts > 0 ? Math.round((sub.score / maxPts) * 100) : null;
                      const pctColor = pct === null ? "var(--t2)" : pct >= 75 ? "var(--ok)" : pct >= 50 ? "var(--warn)" : "var(--err)";

                      return (
                        <tr key={sub.id}>
                          <td className="fw7 ts">{topic ? topic.title : `Lab ${sub.topicId}`}</td>
                          <td><span className="badge b-blue">{subj ? subj.code : "BSIT"}</span></td>
                          <td><span className={"badge " + (phaseBadge[sub.phase] || "b-gray")}>{phaseName[sub.phase] || sub.phase}</span></td>
                          <td>
                            {sub.status === "graded" ? (
                              <span className="badge b-green" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><AppIcon name="checkCircle" size={12} /> Graded</span>
                            ) : sub.status === "returned" ? (
                              <span className="badge b-red" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><AppIcon name="alert" size={12} /> Returned</span>
                            ) : sub.status === "under_review" ? (
                              <span className="badge b-amber" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><AppIcon name="eye" size={12} /> In Review</span>
                            ) : (
                              <span className="badge b-blue" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><AppIcon name="pending" size={12} /> Submitted</span>
                            )}
                          </td>
                          <td>
                            {isGraded ? (
                              <span style={{ fontWeight: 800, color: pctColor }}>
                                {sub.score} / {maxPts} ({pct}%)
                              </span>
                            ) : (
                              <span className="txs tm">—</span>
                            )}
                          </td>
                          <td className="txs tm">{new Date(sub.submittedAt || sub.createdAt).toLocaleDateString()}</td>
                          <td>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                const tId = sub.topicId || sub.labId;
                                if (setPage) setPage("lab:" + tId + ":" + sub.phase);
                                else router?.navigate(ROUTES.STUDENT.ACTIVITY_PHASE.replace(":topicId", tId).replace(":phase", sub.phase));
                              }}
                            >
                              View Submission →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
