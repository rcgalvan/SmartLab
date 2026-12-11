import { useState } from "react";
import AppIcon from "../../components/common/AppIcon";
import { DB, flush } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";
import { getAdminProgramScope, matchesProgramScope } from "../../utils/programScope";

export default function AdminTopics({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [msg, setMsg] = useState("");
  const [filterSub, setFilterSub] = useState("");

  const defaultSidebar = sidebar || ADMIN_SIDEBAR_ITEMS;

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.ADMIN.DASHBOARD);
      else if (target === "instructors") router.navigate(ROUTES.ADMIN.INSTRUCTORS);
      else if (target === "subjects") router.navigate(ROUTES.ADMIN.SUBJECTS);
      else if (target === "students") router.navigate(ROUTES.ADMIN.STUDENTS);
      else if (target === "imports") router.navigate(ROUTES.ADMIN.IMPORTS);
      else if (target === "topics") router.navigate(ROUTES.ADMIN.TOPICS);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const toggleStatus = (t) => {
    DB.topics = DB.topics.map(x => (x.id === t.id ? { ...x, status: x.status === "published" ? "draft" : "published" } : x));
    flush();
    forceUpdate(n => n + 1);
  };

  const deleteTopic = (t) => {
    DB.topics = DB.topics.filter(x => x.id !== t.id);
    DB.questions = DB.questions.filter(q => q.topicId !== t.id);
    flush();
    setMsg("Topic deleted.");
    setDeleteConfirm(null);
    forceUpdate(n => n + 1);
  };

  const programScope = getAdminProgramScope(user);
  const scopedSubjects = (DB.subjects || []).filter((s) => matchesProgramScope(s, programScope));
  const scopedSubjectIds = new Set(scopedSubjects.map((s) => String(s.id)));
  const topics = DB.topics.filter(
    (t) => (!programScope || scopedSubjectIds.has(String(t.subjectId))) && (!filterSub || String(t.subjectId) === String(filterSub))
  );

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="topics" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />
        <div className="ph">
          <h1>All Lab Topics</h1>
          <p>Oversight across every subject and instructor.</p>
        </div>
        {msg && <div className="alert al-ok"><AppIcon name="checkCircle" size={16} /> {msg}</div>}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "14px 18px" }}>
            <div className="fg" style={{ margin: 0, maxWidth: 320 }}>
              <label className="fl">Filter by Subject</label>
              <select className="fc" value={filterSub} onChange={e => setFilterSub(e.target.value)}>
                <option value="">All Subjects</option>
                {DB.subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-b" style={{ padding: 0 }}>
            {topics.length === 0 ? (
              <div className="empty">
                <div className="ei"></div>
                <h3>No topics found</h3>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Topic</th>
                      <th>Subject</th>
                      <th>Questions</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {topics.map(t => {
                      const sub = DB.subjects.find(s => s.id === t.subjectId);
                      const qCount = DB.questions.filter(q => q.topicId === t.id).length;
                      return (
                        <tr key={t.id}>
                          <td>
                            <div className="fw7">{t.title}</div>
                            <div className="txs tm">{t.createdAt}</div>
                          </td>
                          <td>
                            <span className="badge b-blue">{sub && sub.code}</span>
                          </td>
                          <td>{qCount}</td>
                          <td>
                            <span className={"badge " + (t.status === "published" ? "b-green" : "b-gray")}>
                              {t.status === "published" ? "● Published" : "○ Draft"}
                            </span>
                          </td>
                          <td>
                            <div className="fac gap7">
                              <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(t)}>
                                {t.status === "published" ? "Unpublish" : "Publish"}
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(t)}>
                                Delete
                              </button>
                            </div>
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
        <ConfirmModal
          open={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={() => deleteTopic(deleteConfirm)}
          title="Delete Lab Topic?"
          message={'This permanently deletes "' + (deleteConfirm && deleteConfirm.title) + '" and all its questions. This cannot be undone.'}
          requireTextMatch={deleteConfirm ? deleteConfirm.title : ""}
          confirmLabel="Delete Topic"
          danger
        />
      </main>
    </div>
  );
}

