import { useState, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import AppIcon from "../../components/common/AppIcon";
import { DB, getActiveSchoolYear, getActiveSemester } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { STUDENT_SIDEBAR_ITEMS } from "./StudentDashboard";
import { phaseName, phaseBadge } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function StudentResults({ user, setPage, sidebar }) {
  const router = useRouter();
  const sidebarItems = sidebar || STUDENT_SIDEBAR_ITEMS;

  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();

  const [activeTab, setActiveTab] = useState("summary");
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const enrolled = useMemo(
    () => (DB.enrollments || []).filter((e) => String(e.studentId) === String(user.id)),
    [user.id]
  );

  const mySubjects = useMemo(
    () =>
      (DB.subjects || []).filter((s) =>
        enrolled.some((e) => String(e.subjectId) === String(s.id))
      ),
    [enrolled]
  );

  const mySubjectIds = useMemo(() => new Set(mySubjects.map((s) => String(s.id))), [mySubjects]);

  const subs = useMemo(
    () =>
      (DB.submissions || []).filter(
        (s) =>
          String(s.studentId) === String(user.id) &&
          (s.status === "submitted" ||
            s.status === "graded" ||
            s.status === "under_review" ||
            s.status === "returned")
      ),
    [user.id]
  );

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subs.filter((sub) => {
      const topic = (DB.topics || []).find(
        (t) => String(t.id) === String(sub.topicId) || String(t.id) === String(sub.labId)
      );
      const subj = mySubjects.find(
        (s) => String(s.id) === String(topic?.subjectId || sub.subjectId)
      );
      if (filterSubjectId && String(subj?.id || "") !== String(filterSubjectId)) return false;
      if (filterStatus && sub.status !== filterStatus) return false;
      if (q) {
        const hay = `${topic?.title || ""} ${subj?.code || ""} ${sub.phase || ""} ${sub.status || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subs, mySubjects, filterSubjectId, filterStatus, search]);

  const gradedSubs = useMemo(
    () => filteredSubs.filter((s) => s.status === "graded" && s.score !== null && typeof s.score === "number"),
    [filteredSubs]
  );

  const averagePct = useMemo(() => {
    if (gradedSubs.length === 0) return null;
    const sum = gradedSubs.reduce((acc, s) => {
      const maxPts = Number(s.maxScore || s.totalPoints || 100);
      return acc + (maxPts > 0 ? (Number(s.score) / maxPts) * 100 : 0);
    }, 0);
    return Math.round(sum / gradedSubs.length);
  }, [gradedSubs]);

  const pendingRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const publishedManuals = (DB.manuals || []).filter(
      (m) => m.published && mySubjectIds.has(String(m.subjectId))
    );
    const rows = [];
    publishedManuals.forEach((m) => {
      if (filterSubjectId && String(m.subjectId) !== String(filterSubjectId)) return;
      const subj = mySubjects.find((s) => String(s.id) === String(m.subjectId));
      const matchedSubs = subs.filter(
        (s) => String(s.topicId) === String(m.topicId || m.id) || String(s.labId) === String(m.id)
      );
      const phasesDone = new Set(matchedSubs.map((s) => s.phase));
      const remaining = ["prelab", "inlab", "postlab"].filter((ph) => !phasesDone.has(ph));
      if (remaining.length === 0) return;
      const title = m.title || m.labFocus || "Laboratory Activity";
      if (q && !`${title} ${subj?.code || ""}`.toLowerCase().includes(q)) return;
      rows.push({
        id: m.id,
        subjectCode: subj?.code || m.courseCode || "BSIT",
        title,
        weekLabel: m.weekLabel || (m.weekNumber ? `Week ${m.weekNumber}` : "—"),
        remainingPhases: remaining,
      });
    });
    return rows;
  }, [mySubjectIds, mySubjects, subs, filterSubjectId, search]);

  const progressRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mySubjects
      .filter((s) => !filterSubjectId || String(s.id) === String(filterSubjectId))
      .filter(
        (s) =>
          !q ||
          (s.code || "").toLowerCase().includes(q) ||
          (s.title || s.name || "").toLowerCase().includes(q)
      )
      .map((subj) => {
        const sid = String(subj.id);
        const published = (DB.manuals || []).filter(
          (m) => m.published && String(m.subjectId) === sid
        ).length;
        const subjSubs = subs.filter((sub) => {
          const t = (DB.topics || []).find((tp) => String(tp.id) === String(sub.topicId));
          return String(sub.subjectId || t?.subjectId || "") === sid;
        });
        const graded = subjSubs.filter((s) => s.status === "graded" && typeof s.score === "number");
        const avg =
          graded.length > 0
            ? Math.round(
                graded.reduce((acc, s) => {
                  const maxPts = Number(s.maxScore || s.totalPoints || 100);
                  return acc + (maxPts > 0 ? (Number(s.score) / maxPts) * 100 : 0);
                }, 0) / graded.length
              )
            : null;
        return {
          id: subj.id,
          code: subj.code,
          title: subj.title || subj.name,
          published,
          submittedCount: subjSubs.length,
          gradedCount: graded.length,
          avg,
        };
      });
  }, [mySubjects, subs, filterSubjectId, search]);

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const title =
      activeTab === "summary"
        ? "Student Activity Score Summary"
        : activeTab === "pending"
        ? "Pending & Upcoming Lab Activities"
        : "Personal Progress by Subject";

    doc.setFontSize(14);
    doc.text(`SMARTLAB — ${title}`, 40, 40);
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(
      `Student: ${user?.name || "Student"} | Term: SY ${activeSY?.schoolYearName || "2026–2027"}, ${activeSemester} | Generated: ${new Date().toLocaleString()}`,
      40,
      58
    );

    let headers = [];
    let rows = [];
    if (activeTab === "summary") {
      headers = ["Lab Topic", "Subject", "Phase", "Status", "Official Grade", "Date"];
      rows = filteredSubs.map((sub) => {
        const topic = (DB.topics || []).find(
          (t) => String(t.id) === String(sub.topicId) || String(t.id) === String(sub.labId)
        );
        const subj = mySubjects.find((s) => String(s.id) === String(topic?.subjectId));
        const isGraded = sub.status === "graded" && sub.score !== null;
        const maxPts = sub.maxScore || sub.totalPoints || 100;
        const pct = isGraded && maxPts > 0 ? Math.round((sub.score / maxPts) * 100) : null;
        return [
          topic ? topic.title : `Lab ${sub.topicId}`,
          subj ? subj.code : "BSIT",
          phaseName[sub.phase] || sub.phase,
          sub.status,
          isGraded ? `${sub.score} / ${maxPts} (${pct}%)` : "—",
          new Date(sub.submittedAt || sub.createdAt).toLocaleDateString(),
        ];
      });
    } else if (activeTab === "pending") {
      headers = ["Subject", "Week", "Lab Activity", "Remaining Phases"];
      rows = pendingRows.map((r) => [
        r.subjectCode,
        r.weekLabel,
        r.title,
        r.remainingPhases.map((p) => phaseName[p] || p).join(", "),
      ]);
    } else {
      headers = ["Subject Code", "Subject Title", "Published Labs", "Submissions", "Graded", "Average (%)"];
      rows = progressRows.map((r) => [
        r.code,
        r.title,
        r.published,
        r.submittedCount,
        r.gradedCount,
        r.avg != null ? `${r.avg}%` : "—",
      ]);
    }

    autoTable(doc, {
      startY: 74,
      head: [headers],
      body: rows.length > 0 ? rows : [["No matching records found."]],
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [30, 58, 138] },
    });

    doc.save(`smartlab-student-${activeTab}.pdf`);
  };

  const resetFilters = () => {
    setFilterSubjectId("");
    setFilterStatus("");
    setSearch("");
  };

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="results" onNav={setPage} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={ROUTES.STUDENT.DASHBOARD}
          onBack={() =>
            setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)
          }
        />

        <div className="fac jb mb20" style={{ flexWrap: "wrap", gap: 16 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              My Results <AppIcon name="results" size={24} style={{ color: "#2D5F9F" }} />
            </h1>
            <p>
              Review official instructor evaluations, pending activities, and personal progress across your enrolled subjects.
            </p>
          </div>
          <div className="fac gap7" style={{ flexWrap: "wrap" }}>
            <SchoolYearFilter />
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPdf}>
              <AppIcon name="fileText" size={15} /> Export PDF
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="stat-grid mb20">
          <div className="stat-card">
            <div className="stat-icon si-blue">
              <AppIcon name="book" size={22} />
            </div>
            <div>
              <div className="sv">{mySubjects.length}</div>
              <div className="sl">Enrolled Subjects</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-green">
              <AppIcon name="checkCircle" size={22} />
            </div>
            <div>
              <div className="sv">{filteredSubs.length}</div>
              <div className="sl">Submitted Activities</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-amber">
              <AppIcon name="pending" size={22} />
            </div>
            <div>
              <div className="sv">{pendingRows.length}</div>
              <div className="sl">Pending Labs</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-sky">
              <AppIcon name="eye" size={22} />
            </div>
            <div>
              <div className="sv">
                {filteredSubs.filter((s) => s.status === "under_review" || s.status === "graded").length}
              </div>
              <div className="sl">Reviewed by Instructor</div>
            </div>
          </div>
        </div>

        {/* Filter Card */}
        <div className="card mb20">
          <div className="card-h">
            <h3>
              <AppIcon name="filter" size={16} /> Filter My Records
            </h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={resetFilters}>
              <AppIcon name="refresh" size={13} /> Reset
            </button>
          </div>
          <div className="card-b">
            <div className="g3">
              <div className="fg">
                <label className="fl">Subject</label>
                <select
                  className="fc"
                  value={filterSubjectId}
                  onChange={(e) => setFilterSubjectId(e.target.value)}
                >
                  <option value="">All Enrolled Subjects</option>
                  {mySubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.title || s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fg">
                <label className="fl">Status</label>
                <select
                  className="fc"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">In Review</option>
                  <option value="returned">Returned</option>
                  <option value="graded">Reviewed</option>
                </select>
              </div>
              <div className="fg">
                <label className="fl">Search</label>
                <input
                  type="text"
                  className="fc"
                  placeholder="Search topic, code, phase..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Pill Tabs (clean look-alike inspired by modern LMS list) */}
        <div className="fac gap7 mb16" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "summary" ? "btn-primary" : "btn-outline"}`}
            style={{ borderRadius: 999, paddingLeft: 14, paddingRight: 14 }}
            onClick={() => setActiveTab("summary")}
          >
            All Submissions{" "}
            <span
              style={{
                marginLeft: 6,
                padding: "1px 7px",
                borderRadius: 999,
                fontSize: "0.72rem",
                fontWeight: 700,
                background: activeTab === "summary" ? "rgba(255,255,255,0.22)" : "#e2e8f0",
                color: activeTab === "summary" ? "#fff" : "#334155",
              }}
            >
              {filteredSubs.length}
            </span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "progress" ? "btn-primary" : "btn-outline"}`}
            style={{ borderRadius: 999, paddingLeft: 14, paddingRight: 14 }}
            onClick={() => setActiveTab("progress")}
          >
            Subject Analytics
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "pending" ? "btn-primary" : "btn-outline"}`}
            style={{ borderRadius: 999, paddingLeft: 14, paddingRight: 14 }}
            onClick={() => setActiveTab("pending")}
          >
            Pending Labs ({pendingRows.length})
          </button>
        </div>

        <div className="card">
          <div className="card-b" style={{ padding: 0 }}>
            {activeTab === "summary" && (
              filteredSubs.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="results" size={40} strokeWidth={1.6} /></div>
                  <h3>No submissions yet</h3>
                  <p>Complete and submit a laboratory manual to see your submitted work here.</p>
                  <button
                    className="btn btn-primary mt16"
                    onClick={() =>
                      setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)
                    }
                  >
                    Go to My Labs
                  </button>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Activity / Lab Topic</th>
                        <th>Submitted On</th>
                        <th style={{ textAlign: "center" }}>Submitted</th>
                        <th>Review Status</th>
                        <th style={{ textAlign: "right" }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubs.map((sub) => {
                        const topic = (DB.topics || []).find(
                          (t) =>
                            String(t.id) === String(sub.topicId) ||
                            String(t.id) === String(sub.labId)
                        );
                        const subj = mySubjects.find(
                          (s) => String(s.id) === String((topic && topic.subjectId) || sub.subjectId)
                        );
                        const tId = sub.topicId || sub.labId;
                        const dt = sub.submittedAt || sub.createdAt;
                        const dtObj = dt ? new Date(dt) : null;

                        return (
                          <tr key={sub.id}>
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                <div
                                  style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: 6,
                                    background: "#eff6ff",
                                    border: "1px solid #bfdbfe",
                                    color: "#2563eb",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    flexShrink: 0,
                                  }}
                                >
                                  <AppIcon name="fileText" size={15} />
                                </div>
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (setPage) setPage("lab:" + tId + ":" + sub.phase);
                                      else
                                        router?.navigate(
                                          ROUTES.STUDENT.ACTIVITY_PHASE.replace(":topicId", tId).replace(
                                            ":phase",
                                            sub.phase
                                          )
                                        );
                                    }}
                                    style={{
                                      background: "none",
                                      border: "none",
                                      padding: 0,
                                      textAlign: "left",
                                      fontWeight: 600,
                                      fontSize: "0.9rem",
                                      color: "#1d4ed8",
                                      cursor: "pointer",
                                    }}
                                  >
                                    {topic ? topic.title : `Lab ${sub.topicId}`}
                                  </button>
                                  <div className="txs tm" style={{ marginTop: 2 }}>
                                    {subj ? subj.code : sub.courseCode || "BSIT"}
                                    {sub.weekLabel ? ` • ${sub.weekLabel}` : ""}
                                    {" • "}
                                    {phaseName[sub.phase] || sub.phase}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="txs tm">
                              {dtObj ? (
                                <>
                                  <div>{dtObj.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</div>
                                  <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                                    {dtObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                  </div>
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td style={{ textAlign: "center" }}>
                              <span
                                title="Submitted"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 24,
                                  height: 24,
                                  borderRadius: "50%",
                                  background: "#ecfdf5",
                                  color: "#059669",
                                  fontWeight: 700,
                                }}
                              >
                                ✓
                              </span>
                            </td>
                            <td>
                              {sub.status === "graded" ? (
                                <span className="badge b-green">Reviewed</span>
                              ) : sub.status === "returned" ? (
                                <span className="badge b-red">Returned</span>
                              ) : sub.status === "under_review" ? (
                                <span className="badge b-amber">Under Review</span>
                              ) : (
                                <span className="badge b-blue">Submitted</span>
                              )}
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => {
                                  if (setPage) setPage("lab:" + tId + ":" + sub.phase);
                                  else
                                    router?.navigate(
                                      ROUTES.STUDENT.ACTIVITY_PHASE.replace(":topicId", tId).replace(
                                        ":phase",
                                        sub.phase
                                      )
                                    );
                                }}
                              >
                                View →
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      <tr style={{ background: "#f8fafc", borderTop: "2px solid #e2e8f0" }}>
                        <td colSpan={2} style={{ fontWeight: 700, color: "#0f172a" }}>
                          Submission Summary
                        </td>
                        <td style={{ textAlign: "center", fontWeight: 700, color: "#059669" }}>
                          {filteredSubs.length} Submitted
                        </td>
                        <td colSpan={2} style={{ textAlign: "right", fontSize: "0.82rem", color: "#475569", fontWeight: 600 }}>
                          No grading required • Recorded in instructor queue
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "pending" && (
              pendingRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="checkCircle" size={40} strokeWidth={1.6} /></div>
                  <h3>You're all caught up</h3>
                  <p>No pending published lab activities remain for your enrolled subjects.</p>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Week</th>
                        <th>Lab Activity</th>
                        <th>Remaining Phases</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingRows.map((r) => (
                        <tr key={r.id}>
                          <td><span className="badge b-blue">{r.subjectCode}</span></td>
                          <td className="fw7">{r.weekLabel}</td>
                          <td>{r.title}</td>
                          <td>
                            {r.remainingPhases.map((p) => (
                              <span key={p} className="badge b-amber" style={{ marginRight: 4 }}>
                                {phaseName[p] || p}
                              </span>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "progress" && (
              progressRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="book" size={40} strokeWidth={1.6} /></div>
                  <h3>No enrolled subjects found</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject Title</th>
                        <th>Published Labs</th>
                        <th>Submissions</th>
                        <th>Graded</th>
                        <th>Current Average</th>
                      </tr>
                    </thead>
                    <tbody>
                      {progressRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td>{r.published}</td>
                          <td>{r.submittedCount}</td>
                          <td>{r.gradedCount}</td>
                          <td>
                            {r.avg != null ? (
                              <span
                                className={`badge ${
                                  r.avg >= 75 ? "b-green" : r.avg >= 60 ? "b-amber" : "b-red"
                                }`}
                              >
                                {r.avg}%
                              </span>
                            ) : (
                              <span className="badge b-gray">No grades yet</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
