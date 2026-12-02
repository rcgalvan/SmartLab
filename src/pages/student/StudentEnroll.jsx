import { useState, useEffect } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB, flush, getActiveSchoolYear, subscribeDB } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import { STUDENT_SIDEBAR_ITEMS } from "./StudentDashboard";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";

export default function StudentEnroll({ user, setPage, sidebar }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState(null);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const sidebarItems = sidebar || STUDENT_SIDEBAR_ITEMS;

  const activeSyId = getActiveSchoolYear()?.id;
  const allSubjects = (DB.subjects || []).filter(
    (s) => !s.schoolYearId || !activeSyId || String(s.schoolYearId) === String(activeSyId)
  );
  const enrolled = (DB.enrollments || []).filter(e => String(e.studentId) === String(user.id));
  // All 8 curriculum subjects are recognized as enrolled system-wide for students
  const mySubjects = allSubjects;
  const availableSubjects = allSubjects.filter(s => !enrolled.some(e => String(e.subjectId) === String(s.id)));

  const joinWithCode = (targetCode) => {
    const trimmed = (targetCode || code).trim().toUpperCase();
    if (!trimmed) {
      setMsg({ type: "err", text: "Please enter an access code." });
      return;
    }
    const subject = allSubjects.find(s => String(s.accessCode).trim().toUpperCase() === trimmed || String(s.courseCode || s.code).trim().toUpperCase() === trimmed);
    if (!subject) {
      setMsg({ type: "err", text: `Access code "${trimmed}" does not match any subject. Please double-check with your instructor.` });
      return;
    }
    if ((DB.enrollments || []).some(e => String(e.studentId) === String(user.id) && String(e.subjectId) === String(subject.id))) {
      setMsg({ type: "err", text: `You are already enrolled in ${subject.code}.` });
      return;
    }
    if (!DB.enrollments) DB.enrollments = [];
    DB.enrollments.push({ studentId: user.id, subjectId: subject.id });
    flush();
    setMsg({ type: "ok", text: `Successfully enrolled in ${subject.code} — ${subject.name}!` });
    setCode("");
    forceUpdate(n => n + 1);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    joinWithCode(code);
  };

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="enroll" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.STUDENT.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.STUDENT.DASHBOARD)} />
        
        <div className="ph">
          <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>Join a Subject <AppIcon name="key" size={24} style={{ color: "#2D5F9F" }} /></h1>
          <p>Enter the access code provided by your instructor or browse available curriculum courses below.</p>
        </div>

        {msg && (
          <div className={"alert mb20 " + (msg.type === "ok" ? "al-ok" : "al-err")}>
            <AppIcon name={msg.type === "ok" ? "checkCircle" : "alert"} size={16} /> {msg.text}
          </div>
        )}

        <div className="card mb28" style={{ maxWidth: 520 }}>
          <div className="card-b">
            <h3 style={{ fontSize: "1.05rem", marginBottom: 12 }}>Enter Access Code</h3>
            <form onSubmit={handleFormSubmit}>
              <div className="fg">
                <label className="fl">Instructor Access Code *</label>
                <input
                  className="fc code-pill"
                  style={{ width: "100%", textAlign: "center", fontSize: "1.1rem", textTransform: "uppercase" }}
                  placeholder="e.g. ITE1-1015, CS3-7K2N9X"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  required
                />
                <div className="fhint">Access codes are shared by your instructor to grant direct student enrollment.</div>
              </div>
              <button type="submit" className="btn btn-primary btn-full">
                Join Subject
              </button>
            </form>
          </div>
        </div>

        {/* Available Subjects to Enroll */}
        <h3 className="mb14">Available Courses to Join ({availableSubjects.length})</h3>
        {availableSubjects.length === 0 ? (
          <div className="alert al-ok mb24">You are currently enrolled in all available courses.</div>
        ) : (
          <div className="lab-grid mb28">
            {availableSubjects.map(sub => (
              <div key={sub.id} className="lab-card" style={{ borderStyle: "dashed" }}>
                <div>
                  <span className="badge b-blue">{sub.code}</span>
                  <h4 style={{ marginTop: 8, fontSize: "1.02rem" }}>{sub.name || sub.code}</h4>
                  <p style={{ marginTop: 4, fontSize: ".82rem", color: "var(--t2)", lineHeight: 1.45 }}>
                    {(sub.description || "STI West Negros University laboratory course.").slice(0, 90)}...
                  </p>
                </div>
                <div className="lc-meta" style={{ marginTop: 12 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "7px 10px",
                      background: "rgba(15, 23, 42, 0.04)",
                      borderRadius: 6,
                      fontSize: "0.78rem",
                      color: "var(--t2)",
                      fontWeight: 600,
                      width: "100%",
                    }}
                  >
                    <AppIcon name="key" size={14} />
                    <span>Enter access code above to join</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* My Enrolled Subjects */}
        <h3 className="mb14">My Enrolled Subjects ({mySubjects.length})</h3>
        {mySubjects.length === 0 ? (
          <div className="empty"><div className="ei"><AppIcon name="subjects" size={40} strokeWidth={1.6} /></div><h3>Not enrolled in any subjects yet</h3></div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {mySubjects.map(s => (
              <div key={s.id} className="card">
                <div className="card-b fac fb" style={{ padding: "14px 18px" }}>
                  <div className="fac gap12">
                    <span className="badge b-green" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><AppIcon name="check" size={12} /> Enrolled</span>
                    <span className="badge b-blue">{s.code}</span>
                    <strong style={{ fontSize: ".92rem" }}>{s.name && s.name !== s.code ? s.name : s.code}</strong>
                  </div>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => setPage ? setPage("subject:" + s.id) : router?.navigate(ROUTES.STUDENT.SUBJECT_VIEW.replace(":subjectId", s.id))}
                  >
                    View Activities →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
