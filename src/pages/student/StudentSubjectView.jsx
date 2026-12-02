import AppIcon from "../../components/common/AppIcon";
import { DB, getActiveSchoolYear } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { STUDENT_SIDEBAR_ITEMS } from "./StudentDashboard";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { getPhaseStatus } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function StudentSubjectView({ user, subjectId, setPage, sidebar }) {
  const router = useRouter();
  const sidebarItems = sidebar || STUDENT_SIDEBAR_ITEMS;

  const activeSyId = getActiveSchoolYear()?.id;
  const allSubjects = (DB.subjects || []).filter(
    (s) => !s.schoolYearId || !activeSyId || String(s.schoolYearId) === String(activeSyId)
  );
  const subject = allSubjects.find(s => String(s.id) === String(subjectId));
  const myTopics = (DB.topics || []).filter(t => String(t.subjectId) === String(subjectId) && t.status === "published");
  
  if (!subject) {
    return (
      <div className="layout">
        <Sidebar items={sidebarItems} active="subjects" onNav={setPage} />
        <main className="main">
          <BackButton label="Back to Subjects" fallback={ROUTES.STUDENT.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} />
          <div className="alert al-err">Subject not found.</div>
        </main>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="subjects" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Subjects" fallback={ROUTES.STUDENT.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} />

        <div className="txs tm mb12 fac gap8">
          <span onClick={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} style={{ color: "var(--t2)", cursor: "pointer" }}>Dashboard</span>
          <span>›</span>
          <span className="fw7">{subject.code}</span>
        </div>

        <div className="ph">
          <h1>{subject.code === subject.name || !subject.name ? subject.code : `${subject.code} — ${subject.name}`}</h1>
          {subject.description && <p>{subject.description}</p>}
        </div>
        
        {myTopics.length === 0 ? (
          <div className="empty">
            <div className="ei"><AppIcon name="topics" size={40} strokeWidth={1.6} /></div>
            <h3>No laboratory activities published yet</h3>
            <p>Your instructor has not published any laboratory topics for this subject yet. Please check back soon.</p>
          </div>
        ) : (
          <div className="lab-grid">
            {myTopics.map((topic, i) => {
              const phases = ["prelab", "inlab", "postlab"];
              const done = phases.filter(p => {
                const s = getPhaseStatus(user.id, topic.id, p);
                return s === "submitted" || s === "graded";
              }).length;

              return (
                <div
                  key={topic.id}
                  className="lab-card"
                  onClick={() => setPage ? setPage("lab:" + topic.id + ":prelab") : router?.navigate(ROUTES.STUDENT.ACTIVITY.replace(":topicId", topic.id))}
                >
                  <div>
                    <div className="lc-sub">LABORATORY ACTIVITY {(i + 1).toString().padStart(2, '0')}</div>
                    <h3 style={{ marginTop: 5, fontSize: "1.05rem" }}>{topic.title}</h3>
                    <p style={{ marginTop: 5, fontSize: ".82rem", color: "var(--t2)", lineHeight: 1.5 }}>
                      {(topic.description || "").slice(0, 95)}...
                    </p>
                  </div>
                  <div>
                    <div className="fb mb6">
                      <span className="txs tl fw6">Progress</span>
                      <span className="txs fw7 tp">{done}/3 phases completed</span>
                    </div>
                    <div className="prog">
                      <div className={"prog-f" + (done === 3 ? " g" : "")} style={{ width: (done / 3 * 100) + "%" }} />
                    </div>
                  </div>
                  <div className="phases">
                    {phases.map(p => {
                      const s = getPhaseStatus(user.id, topic.id, p);
                      const iconName = s === "submitted" || s === "graded" ? "check" : s === "in_progress" ? "play" : "circle";
                      const bc = s === "submitted" || s === "graded" ? "b-green" : s === "in_progress" ? "b-amber" : "b-gray";
                      return (
                        <span key={p} className={"badge " + bc} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <AppIcon name={iconName} size={11} /> {p === "prelab" ? "Pre-Lab" : p === "inlab" ? "In-Lab" : "Post-Lab"}
                        </span>
                      );
                    })}
                  </div>
                  <div className="lc-meta" style={{ marginTop: "auto" }}>
                    <button
                      className="btn btn-outline btn-sm btn-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (setPage) setPage("lab:" + topic.id + ":prelab");
                        else router?.navigate(ROUTES.STUDENT.ACTIVITY.replace(":topicId", topic.id));
                      }}
                    >
                      {done === 3 ? "Review Activity →" : "Continue Activity →"}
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
