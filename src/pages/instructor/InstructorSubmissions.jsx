import { useState, useMemo } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { phaseName, phaseBadge } from "../../utils/constants";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function InstructorSubmissions({ user, setPage, sidebar }) {
  const router = useRouter();
  const mySubjects = (DB.subjects || []).filter(s => s.instructorId === user.id);
  const myTopics = DB.topics.filter(t => mySubjects.some(s => s.id === t.subjectId));
  const [filter, setFilter] = useState({ topicId: "", phase: "", status: "" });

  const statusLabel = {
    submitted: "Submitted",
    under_review: "Under Review",
    graded: "Graded",
    returned: "Returned for Revision",
  };

  const statusBadge = {
    submitted: "b-amber",
    under_review: "b-purple",
    graded: "b-green",
    returned: "b-red",
  };

  const subs = DB.submissions.filter(s => {
    const topic = myTopics.find(t => t.id === s.topicId || t.id === s.labId);
    if (!topic && s.topicId) return false;
    if (filter.topicId && String(s.topicId) !== String(filter.topicId) && String(s.labId) !== String(filter.topicId)) return false;
    if (filter.phase && s.phase !== filter.phase) return false;
    if (filter.status && s.status !== filter.status) return false;
    return s.status === "submitted" || s.status === "under_review" || s.status === "graded" || s.status === "returned";
  });

  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="submissions" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.INSTRUCTOR.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.INSTRUCTOR.DASHBOARD)} />
        <div className="ph">
          <h1>Student Submissions</h1>
          <p>Review student responses alongside their uploaded proof of work. All grading is manual based on submitted evidence.</p>
        </div>
        <div className="card mb20">
          <div className="card-b" style={{ padding: "14px 18px" }}>
            <div className="fac gap12" style={{ flexWrap: "wrap" }}>
              <div className="fg" style={{ margin: 0, flex: 1, minWidth: 200 }}>
                <label className="fl">Filter by Topic</label>
                <select className="fc" value={filter.topicId} onChange={e => setFilter(f => ({ ...f, topicId: e.target.value }))}>
                  <option value="">All Topics</option>
                  {myTopics.map(t => { const s = mySubjects.find(s => s.id === t.subjectId); return <option key={t.id} value={t.id}>[{s && s.code}] {t.title}</option>; })}
                </select>
              </div>
              <div className="fg" style={{ margin: 0, minWidth: 140 }}>
                <label className="fl">Filter by Phase</label>
                <select className="fc" value={filter.phase} onChange={e => setFilter(f => ({ ...f, phase: e.target.value }))}>
                  <option value="">All Phases</option>
                  <option value="prelab">Pre-Lab</option>
                  <option value="inlab">In-Lab</option>
                  <option value="postlab">Post-Lab</option>
                </select>
              </div>
              <div className="fg" style={{ margin: 0, minWidth: 170 }}>
                <label className="fl">Filter by Status</label>
                <select className="fc" value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
                  <option value="">All Statuses</option>
                  <option value="submitted">Submitted (Waiting Review)</option>
                  <option value="under_review">Under Review</option>
                  <option value="graded">Graded</option>
                  <option value="returned">Returned for Revision</option>
                </select>
              </div>
              <button className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-end", marginBottom: 1 }} onClick={() => setFilter({ topicId: "", phase: "", status: "" })}>Clear</button>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-h"><h3 style={{ margin: 0 }}>All Submissions</h3><span className="txs tm">{subs.length} records</span></div>
          <div className="card-b" style={{ padding: 0 }}>
            {subs.length === 0 ? (
              <div className="empty">
                <div className="ei"><AppIcon name="submissions" size={40} strokeWidth={1.6} /></div>
                <h3>No submissions found</h3>
                <p className="txs tm">When students submit their laboratory manual and proofs of work, they will appear here.</p>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Topic</th>
                      <th>Phase</th>
                      <th>Proof Files</th>
                      <th>Status</th>
                      <th>Manual Score</th>
                      <th>Submitted Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subs.map(sub => {
                      const student = DB.users.find(u => String(u.id) === String(sub.studentId)) || { name: sub.studentName || "Student", studentId: sub.studentId };
                      const topic = myTopics.find(t => String(t.id) === String(sub.topicId) || String(t.id) === String(sub.labId));
                      const subj = mySubjects.find(s => String(s.id) === String(topic && topic.subjectId));
                      const proofCount = (sub.proofs || []).filter(p => p && p.url).length;
                      const hasScore = sub.status === "graded" && sub.score !== null && sub.score !== undefined;
                      const maxPts = sub.maxScore || sub.totalPoints || 100;
                      const pct = hasScore && maxPts > 0 ? Math.round((sub.score / maxPts) * 100) : null;
                      const pctColor = pct === null ? "var(--t2)" : pct >= 75 ? "var(--ok)" : pct >= 50 ? "var(--warn)" : "var(--err)";
                      return (
                        <tr key={sub.id}>
                          <td>
                            <div className="fac gap9">
                              <div className="avatar" style={{ background: "var(--pl)", color: "var(--p)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                  <circle cx="12" cy="7" r="4" />
                                </svg>
                              </div>
                              <div>
                                <div className="fw7 ts">{student.name}</div>
                                <div className="txs tm">{student.studentId || student.email}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="ts fw6">{topic ? topic.title : `Lab ${sub.topicId || sub.labId}`}</div>
                            <span className="badge b-blue mt4">{subj ? subj.code : "BSIT"}</span>
                          </td>
                          <td>
                            <span className={"badge " + (phaseBadge[sub.phase] || "b-blue")}>
                              {phaseName[sub.phase] || sub.phase}
                            </span>
                          </td>
                          <td>
                            <span className="badge b-purple" style={{ fontSize: ".76rem" }}>
                              {proofCount} proof item{proofCount !== 1 ? "s" : ""}
                            </span>
                          </td>
                          <td>
                            <span className={"badge " + (statusBadge[sub.status] || "b-gray")}>
                              {statusLabel[sub.status] || sub.status}
                            </span>
                          </td>
                          <td>
                            {hasScore ? (
                              <>
                                <span style={{ fontWeight: 700, color: pctColor, fontSize: ".95rem" }}>{pct}%</span>
                                <div className="txs tm">{sub.score} / {maxPts} pts</div>
                              </>
                            ) : (
                              <span className="txs tm" style={{ fontStyle: "italic", color: "var(--t2)" }}>
                                {sub.status === "returned" ? "Needs Revision" : "Pending Review"}
                              </span>
                            )}
                          </td>
                          <td className="txs tl">{sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString() : "—"}</td>
                          <td>
                            <button className="btn btn-primary btn-sm" onClick={() => setPage("view_sub:" + sub.id)}>
                              Review & Grade →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
