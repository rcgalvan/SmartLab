import { useState, useEffect } from "react";
import {
  DB,
  flush,
  getActiveSchoolYear,
  getSchoolYears,
  getAssignedFaculty,
  removeSubjectAssignment,
  subscribeDB,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import SchoolYearManagerModal from "../../components/admin/SchoolYearManagerModal";
import AssignFacultyModal from "../../components/admin/AssignFacultyModal";
import AddSubjectModal from "../../components/admin/AddSubjectModal";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function AdminSubjects({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [selectedSyId, setSelectedSyId] = useState(() => getActiveSchoolYear().id);
  const [showSyModal, setShowSyModal] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [assignSub, setAssignSub] = useState(null);
  const [editSub, setEditSub] = useState(null);
  const [editForm, setEditForm] = useState({ code: "", name: "", description: "" });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [msg, setMsg] = useState("");

  const activeSY = getActiveSchoolYear();
  const schoolYears = getSchoolYears();
  const currentSY = schoolYears.find((sy) => String(sy.id) === String(selectedSyId)) || activeSY;

  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const subjectsList = (DB.subjects && DB.subjects.length > 0) ? DB.subjects : CENTRAL_SUBJECTS;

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

  const openEdit = (s) => {
    setEditSub(s);
    setEditForm({ code: s.code, name: s.name, description: s.description || "" });
  };

  const saveEdit = () => {
    DB.subjects = DB.subjects.map(s => s.id === editSub.id ? { ...s, ...editForm } : s);
    flush();
    setMsg("Subject updated successfully.");
    setEditSub(null);
    forceUpdate(n => n + 1);
  };

  const deleteSubject = (s) => {
    DB.subjects = DB.subjects.filter(x => x.id !== s.id);
    DB.topics = DB.topics.filter(t => t.subjectId !== s.id);
    DB.questions = DB.questions.filter(q => !DB.topics.some(t => t.id === q.topicId));
    DB.enrollments = DB.enrollments.filter(e => e.subjectId !== s.id);
    // Also clean assignments for this subject
    DB.subjectAssignments = (DB.subjectAssignments || []).filter(a => String(a.subjectId) !== String(s.id));
    flush();
    setMsg("Subject and its assignments were deleted.");
    setDeleteConfirm(null);
    forceUpdate(n => n + 1);
  };

  const handleQuickUnassign = (s) => {
    const faculty = getAssignedFaculty(s.id, currentSY.id);
    if (!faculty) return;
    if (!window.confirm(`Unassign ${faculty.name} from ${s.code} for School Year ${currentSY.schoolYearName}?`)) {
      return;
    }
    const asgn = (DB.subjectAssignments || []).find(
      a => String(a.subjectId) === String(s.id) && String(a.schoolYearId) === String(currentSY.id)
    );
    if (asgn) {
      removeSubjectAssignment(asgn.id);
    } else {
      DB.subjects = DB.subjects.map(sub => String(sub.id) === String(s.id) ? { ...sub, instructorId: null } : sub);
      flush();
    }
    setMsg(`Unassigned faculty from ${s.code} for ${currentSY.schoolYearName}.`);
    forceUpdate(n => n + 1);
  };

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="subjects" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>All Subjects &amp; Faculty Assignments</h1>
            <p>Admin control over subject catalogs, faculty assignments, and school year academic cycles.</p>
          </div>

          {/* School Year Filter & Manage Button */}
          <SchoolYearFilter
            selectedYearId={selectedSyId}
            onChange={(sy) => {
              setSelectedSyId(sy.id);
              forceUpdate(n => n + 1);
            }}
            showManageButton={true}
            onManage={() => setShowSyModal(true)}
          />
        </div>

        {msg && <div className="alert al-ok" style={{ marginBottom: 16 }}>✅ {msg}</div>}

        <div className="card">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#10213F" }}>
                Subjects for School Year: <strong>{currentSY?.schoolYearName || "All Years"}</strong>
                {currentSY?.isActive && <span className="badge b-blue" style={{ marginLeft: 8, fontSize: "0.72rem" }}>Active Academic Year</span>}
              </h3>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddSubject(true)}
                style={{ background: "#2D5F9F", borderColor: "#2D5F9F", fontWeight: 700, padding: "7px 14px" }}
              >
                ➕ Add Subject
              </button>
              <span style={{ fontSize: "0.82rem", color: "#5B6B82" }}>
                Total: {subjectsList.length} subject(s)
              </span>
            </div>
          </div>

          <div className="card-b" style={{ padding: 0 }}>
            {subjectsList.length === 0 ? (
              <div className="empty">
                <div className="ei">📚</div>
                <h3>No subjects yet</h3>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject Name</th>
                      <th>Assigned Faculty</th>
                      <th>School Year</th>
                      <th>Students</th>
                      <th>Topics</th>
                      <th>Access Code</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectsList.map(s => {
                      const faculty = getAssignedFaculty(s.id, currentSY.id);
                      const tCount = DB.topics.filter(t => String(t.subjectId) === String(s.id)).length;
                      const eCount = DB.enrollments.filter(e => String(e.subjectId) === String(s.id)).length;

                      return (
                        <tr key={s.id}>
                          <td><span className="badge b-blue" style={{ fontWeight: 800 }}>{s.code}</span></td>
                          <td className="fw7" style={{ color: "#0f172a" }}>
                            {s.name}
                          </td>
                          <td>
                            {faculty ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span style={{ fontWeight: 700, color: "#1e3a8a" }}>
                                  👨‍🏫 {faculty.name || faculty.fullName}
                                </span>
                              </div>
                            ) : (
                              <span className="badge b-amber" style={{ fontWeight: 700 }}>
                                Unassigned
                              </span>
                            )}
                          </td>
                          <td>
                            <span style={{ fontSize: "0.82rem", color: "#475569", fontWeight: 600 }}>
                              {currentSY?.schoolYearName}
                            </span>
                          </td>
                          <td>{eCount}</td>
                          <td>{tCount}</td>
                          <td>
                            <span className="code-pill" style={{ fontSize: ".75rem", padding: "4px 9px" }}>
                              {s.accessCode || "—"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div className="fac gap7" style={{ justifyContent: "flex-end" }}>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setAssignSub(s)}
                                style={{
                                  background: faculty ? "#2D5F9F" : "#1C335C",
                                  fontSize: "0.78rem",
                                  padding: "5px 11px",
                                }}
                                title="Assign or reassign faculty for this school year"
                              >
                                {faculty ? "Reassign" : "Assign Faculty"}
                              </button>

                              {faculty && (
                                <button
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => handleQuickUnassign(s)}
                                  style={{ fontSize: "0.78rem", padding: "5px 9px", color: "#b91c1c" }}
                                  title="Remove faculty assignment"
                                >
                                  Unassign
                                </button>
                              )}

                              <button className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>
                                Edit
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(s)}>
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

        {/* Assign Faculty Modal */}
        <AssignFacultyModal
          open={!!assignSub}
          subject={assignSub}
          defaultSchoolYearId={selectedSyId}
          user={user}
          onClose={() => setAssignSub(null)}
          onAssigned={() => {
            setMsg("Faculty assignment updated successfully.");
            forceUpdate(n => n + 1);
          }}
        />

        {/* Add Subject & Assign Faculty Modal */}
        <AddSubjectModal
          open={showAddSubject}
          user={user}
          defaultSchoolYearId={selectedSyId}
          onClose={() => setShowAddSubject(false)}
          onAdded={({ subject, assignment }) => {
            setMsg(
              assignment
                ? `Subject "${subject.name}" (${subject.code}) created and assigned successfully!`
                : `Subject "${subject.name}" (${subject.code}) created successfully!`
            );
            forceUpdate((n) => n + 1);
            setTimeout(() => setMsg(""), 6000);
          }}
        />

        {/* School Year Manager Modal */}
        <SchoolYearManagerModal
          open={showSyModal}
          user={user}
          onClose={() => setShowSyModal(false)}
          onUpdated={() => {
            forceUpdate(n => n + 1);
          }}
        />

        {/* Edit Subject Details Modal */}
        {editSub && (
          <div className="modal-bg" onClick={() => setEditSub(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Edit Subject</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditSub(null)} aria-label="Close edit subject modal">✕</button>
              </div>
              <div className="modal-b">
                <div className="fg">
                  <label className="fl">Code</label>
                  <input className="fc" value={editForm.code} onChange={e => setEditForm(f => ({ ...f, code: e.target.value }))} />
                </div>
                <div className="fg">
                  <label className="fl">Name</label>
                  <input className="fc" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="fg">
                  <label className="fl">Description</label>
                  <textarea className="fc" rows={3} value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="fac gap8">
                  <button className="btn btn-primary" onClick={saveEdit}>Save Changes</button>
                  <button className="btn btn-ghost" onClick={() => setEditSub(null)}>Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          open={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={() => deleteSubject(deleteConfirm)}
          title="Delete Subject?"
          message={
            'This permanently deletes "' +
            (deleteConfirm && deleteConfirm.name) +
            '" — including ' +
            (deleteConfirm ? DB.topics.filter(t => t.subjectId === deleteConfirm.id).length : 0) +
            " lab topic(s), all their questions, and " +
            (deleteConfirm ? DB.enrollments.filter(e => e.subjectId === deleteConfirm.id).length : 0) +
            " student enrollment(s). This cannot be undone."
          }
          requireTextMatch={deleteConfirm ? deleteConfirm.code : ""}
          confirmLabel="Delete Subject"
          danger
        />
      </main>
    </div>
  );
}
