import { useState } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB, getActiveSchoolYear } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { STUDENT_SIDEBAR_ITEMS } from "./StudentDashboard";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { getPhaseStatus } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function StudentActivities({ user, setPage, sidebar, myTopics }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("upcoming");

  const sidebarItems = sidebar || STUDENT_SIDEBAR_ITEMS;

  // Robust matching for subjects and topics
  const activeSyId = getActiveSchoolYear()?.id;
  const allSubjects = (DB.subjects || []).filter(
    (s) => !s.schoolYearId || !activeSyId || String(s.schoolYearId) === String(activeSyId)
  );
  const enrolled = (DB.enrollments || []).filter(e => String(e.studentId) === String(user.id));
  const mySubjects = allSubjects.filter(s => enrolled.some(e => String(e.subjectId) === String(s.id)));

  const topicsList = (myTopics && myTopics.length)
    ? myTopics
    : DB.topics.filter(t => mySubjects.some(s => String(s.id) === String(t.subjectId)) && t.status === "published");

  const categorize = (topic) => {
    const phases = ["prelab", "inlab", "postlab"];
    const statuses = phases.map(p => getPhaseStatus(user.id, topic.id, p));
    const allDone = statuses.every(s => s === "submitted" || s === "graded");
    const anyDone = statuses.some(s => s === "submitted" || s === "graded");
    if (allDone) return "completed";
    if (anyDone) return "upcoming";
    return "upcoming";
  };

  const upcoming = topicsList.filter(t => categorize(t) === "upcoming");
  const completed = topicsList.filter(t => categorize(t) === "completed");
  const pastDue = [];

  const displayed = activeTab === "upcoming" ? upcoming : activeTab === "pastdue" ? pastDue : completed;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="activities" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.STUDENT.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} />

        <div className="ph">
          <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>Laboratory Activities <AppIcon name="activities" size={24} style={{ color: "#2D5F9F" }} /></h1>
          <p>Track your upcoming, in-progress, and completed laboratory manual activities.</p>
        </div>

        <div className="act-tabs">
          {[
            ["upcoming", "pending", "Upcoming & In-Progress", "b-blue", upcoming.length],
            ["pastdue", "alert", "Past Due", "b-red", pastDue.length],
            ["completed", "checkCircle", "Completed", "b-green", completed.length]
          ].map(([key, iconName, label, badge, count]) => (
            <button
              key={key}
              className={"act-tab" + (activeTab === key ? " active" : "")}
              onClick={() => setActiveTab(key)}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <AppIcon name={iconName} size={14} /> {label} <span className={"badge " + badge} style={{ marginLeft: 4 }}>{count}</span>
            </button>
          ))}
        </div>

        {displayed.length === 0 ? (
          <div className="empty">
            <div className="ei"><AppIcon name={activeTab === "completed" ? "checkCircle" : activeTab === "pastdue" ? "alert" : "activities"} size={40} strokeWidth={1.6} /></div>
            <h3>{activeTab === "completed" ? "No completed activities yet" : activeTab === "pastdue" ? "No past due activities" : "No upcoming activities"}</h3>
            <p>{activeTab === "upcoming" ? "All caught up! Check back when your instructor posts new topics or enroll in more subjects." : ""}</p>
          </div>
        ) : (
          <div className="lab-grid">
            {displayed.map(topic => {
              const phases = ["prelab", "inlab", "postlab"];
              const done = phases.filter(p => {
                const s = getPhaseStatus(user.id, topic.id, p);
                return s === "submitted" || s === "graded";
              }).length;
              const subj = DB.subjects.find(s => String(s.id) === String(topic.subjectId));

              return (
                <div
                  key={topic.id}
                  className="lab-card"
                  onClick={() => setPage ? setPage("lab:" + topic.id + ":prelab") : router?.navigate(ROUTES.STUDENT.ACTIVITY.replace(":topicId", topic.id))}
                >
                  <div>
                    <div className="lc-sub">{subj ? subj.code : "BSIT LAB"}</div>
                    <h3 style={{ marginTop: 5, fontSize: "1.05rem" }}>{topic.title}</h3>
                    <p style={{ marginTop: 5, fontSize: ".82rem", color: "var(--t2)", lineHeight: 1.5 }}>
                      {(topic.description || "").slice(0, 95)}...
                    </p>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <div className="fb mb6">
                      <span className="txs tl fw6">Progress</span>
                      <span className="txs fw7 tp">{done}/3 phases completed</span>
                    </div>
                    <div className="prog">
                      <div className={"prog-f" + (done === 3 ? " g" : "")} style={{ width: (done / 3 * 100) + "%" }} />
                    </div>
                  </div>
                  <div className="phases" style={{ marginTop: 10 }}>
                    {phases.map(p => {
                      const s = getPhaseStatus(user.id, topic.id, p);
                      const icon = s === "submitted" || s === "graded" ? "" : s === "in_progress" ? "▷ " : "○ ";
                      const bc = s === "submitted" || s === "graded" ? "b-green" : s === "in_progress" ? "b-amber" : "b-gray";
                      return (
                        <span key={p} className={"badge " + bc}>
                          {icon}{p === "prelab" ? "Pre-Lab" : p === "inlab" ? "In-Lab" : "Post-Lab"}
                        </span>
                      );
                    })}
                  </div>
                  <div className="lc-meta" style={{ marginTop: 12 }}>
                    <button
                      className="btn btn-outline btn-sm btn-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (setPage) setPage("lab:" + topic.id + ":prelab");
                        else router?.navigate(ROUTES.STUDENT.ACTIVITY.replace(":topicId", topic.id));
                      }}
                    >
                      {done === 3 ? "Review Submission →" : "Start / Continue →"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
