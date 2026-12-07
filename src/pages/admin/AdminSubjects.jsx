import { useState, useEffect, useMemo } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  flush,
  getActiveSchoolYear,
  getActiveSemester,
  getSubjectSections,
  getSubjectSectionAssignments,
  removeSubjectAssignment,
  updateSubjectCurriculum,
  initializeSchoolYearCurriculum,
  promoteSchoolYearToMasterCurriculum,
  subscribeDB,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import AssignFacultyModal from "../../components/admin/AssignFacultyModal";
import AddSubjectModal from "../../components/admin/AddSubjectModal";
import {
  YEAR_LEVELS,
  SEMESTERS,
  parseYearLevelNum,
  parseSemesterNum,
  extractYearAndSemester,
  parseSubjectUnits,
  getSubjectPrerequisitesList,
  sortCurriculumSubjects,
  computeCurriculumTotals,
  getValidPrerequisiteOptions,
  detectSuggestedPrerequisites,
  validatePrerequisites,
} from "../../utils/curriculumUtils";
import { parseNameParts } from "../../utils/nameFormat";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { ADMIN_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function AdminSubjects({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, forceUpdate] = useState(0);
  const [selectedYearLevel, setSelectedYearLevel] = useState("ALL");
  const [selectedSemester, setSelectedSemester] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [assignSub, setAssignSub] = useState(null);
  const [editSub, setEditSub] = useState(null);
  const [editForm, setEditForm] = useState({
    code: "",
    name: "",
    yearLevel: "1st Year",
    semester: "1st Semester",
    lecUnits: 2,
    labUnits: 1,
    prerequisites: [],
    description: "",
  });
  const [editPrereqPick, setEditPrereqPick] = useState("");
  const [editError, setEditError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [promoteConfirm, setPromoteConfirm] = useState(false);
  const [msg, setMsg] = useState("");

  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();
  const currentSY = activeSY;
  const isAllYears = false;

  useEffect(() => {
    // 2.1 Ensure INTE1043 (IT Practicum 486 hours) is removed from catalog & faculty assignments while keeping student records
    const hasInteSub = (DB.subjects || []).some(
      (x) => String(x.code || x.courseCode || "").toUpperCase() === "INTE1043"
    );
    const hasInteMaster = (DB.masterCurriculum || []).some(
      (x) => String(x.code || x.courseCode || "").toUpperCase() === "INTE1043"
    );
    if (hasInteSub || hasInteMaster) {
      const removedIds = new Set(
        (DB.subjects || [])
          .filter((x) => String(x.code || x.courseCode || "").toUpperCase() === "INTE1043")
          .map((x) => String(x.id))
      );
      DB.subjects = (DB.subjects || []).filter(
        (x) => String(x.code || x.courseCode || "").toUpperCase() !== "INTE1043"
      );
      DB.masterCurriculum = (DB.masterCurriculum || []).filter(
        (x) => String(x.code || x.courseCode || "").toUpperCase() !== "INTE1043"
      );
      DB.subjectAssignments = (DB.subjectAssignments || []).filter(
        (a) =>
          !removedIds.has(String(a.subjectId)) &&
          String(a.subjectCode || "").toUpperCase() !== "INTE1043"
      );
      flush();
    }
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  const allSubjects = useMemo(() => sortCurriculumSubjects(DB.subjects || []), [DB.subjects]);

  // Automatic curriculum loading based on academic year, year level, and semester
  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSubjects.filter((s) => {
      if (!isAllYears && currentSY?.id && s.schoolYearId && String(s.schoolYearId) !== String(currentSY.id)) {
        return false;
      }
      const { yearLevelNum, semesterNum } = extractYearAndSemester(s);
      if (selectedYearLevel !== "ALL" && yearLevelNum !== parseYearLevelNum(selectedYearLevel)) return false;
      if (selectedSemester !== "ALL" && semesterNum !== parseSemesterNum(selectedSemester)) return false;
      if (q) {
        const matchCode = String(s.code || "").toLowerCase().includes(q);
        const matchName = String(s.name || "").toLowerCase().includes(q);
        if (!matchCode && !matchName) return false;
      }
      return true;
    });
  }, [allSubjects, isAllYears, currentSY?.id, selectedYearLevel, selectedSemester, searchQuery]);

  const filteredTotals = useMemo(() => computeCurriculumTotals(filteredSubjects), [filteredSubjects]);
  const sySubjects = useMemo(
    () =>
      allSubjects.filter(
        (s) => isAllYears || !s.schoolYearId || !currentSY?.id || String(s.schoolYearId) === String(currentSY.id)
      ),
    [allSubjects, isAllYears, currentSY?.id]
  );
  const grandTotals = useMemo(() => computeCurriculumTotals(sySubjects), [sySubjects]);

  const editScopeSubjects = useMemo(() => {
    if (!editSub) return sySubjects;
    if (!editSub.schoolYearId) return sySubjects;
    return allSubjects.filter((s) => String(s.schoolYearId) === String(editSub.schoolYearId));
  }, [editSub, allSubjects, sySubjects]);

  const editPrereqOptions = useMemo(() => {
    if (!editSub) return { earlierSubjects: [], validStandings: [] };
    return getValidPrerequisiteOptions(editForm.yearLevel, editForm.semester, editForm.code, editScopeSubjects);
  }, [editSub, editForm.yearLevel, editForm.semester, editForm.code, editScopeSubjects]);

  const editSuggestedPrereqs = useMemo(() => {
    if (!editSub) return [];
    return detectSuggestedPrerequisites(editForm.code, editForm.yearLevel, editForm.semester, editScopeSubjects);
  }, [editSub, editForm.code, editForm.yearLevel, editForm.semester, editScopeSubjects]);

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
    const { yearLevel, semester } = extractYearAndSemester(s);
    const { lecUnits, labUnits } = parseSubjectUnits(s);
    const prereqs = getSubjectPrerequisitesList(s);
    setEditError("");
    setEditPrereqPick("");
    setEditSub(s);
    setEditForm({
      code: s.code || "",
      name: s.name || "",
      yearLevel,
      semester,
      lecUnits,
      labUnits,
      prerequisites: prereqs,
      description: s.description || "",
    });
  };

  const saveEdit = () => {
    setEditError("");
    const prereqErr = validatePrerequisites(
      editForm.code,
      editForm.yearLevel,
      editForm.semester,
      editForm.prerequisites,
      editScopeSubjects
    );
    if (prereqErr) {
      setEditError(prereqErr);
      return;
    }

    try {
      updateSubjectCurriculum(editSub.id, {
        code: editForm.code,
        courseCode: editForm.code,
        name: editForm.name,
        yearLevel: editForm.yearLevel,
        semester: editForm.semester,
        lecUnits: Number(editForm.lecUnits) || 0,
        labUnits: Number(editForm.labUnits) || 0,
        prerequisites: editForm.prerequisites,
        description: editForm.description,
      });
      setMsg(`Updated curriculum mapping for ${editForm.code} (${editForm.name}).`);
      setEditSub(null);
      forceUpdate((n) => n + 1);
    } catch (err) {
      setEditError(err.message || "Failed to update curriculum mapping.");
    }
  };

  const deleteSubject = (s) => {
    // Preserve student records, grades, enrollment history, and faculty records
    DB.subjects = (DB.subjects || []).filter((x) => String(x.id) !== String(s.id));
    DB.subjectAssignments = (DB.subjectAssignments || []).filter((a) => String(a.subjectId) !== String(s.id));
    flush();
    setMsg(`Removed "${s.code} — ${s.name}" from the active curriculum catalog.`);
    setDeleteConfirm(null);
    forceUpdate((n) => n + 1);
  };

  const handleQuickUnassignSection = (s, assignment) => {
    if (!assignment) return;
    if (!window.confirm(`Unassign ${assignment.facultyName} from ${s.code} (${assignment.section || "Default"})?`)) {
      return;
    }
    removeSubjectAssignment(assignment.id);
    setMsg(`Unassigned ${assignment.facultyName} from ${s.code} (${assignment.section || "Default"}).`);
    forceUpdate((n) => n + 1);
  };

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="subjects" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.ADMIN.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Curriculum Mapping &amp; Faculty Assignments</h1>
            <p>Manage official curriculum subjects, year/semester mapping, unit totals, prerequisites, and faculty assignments.</p>
          </div>

          <SchoolYearFilter />
        </div>

        {msg && <div className="alert al-ok" style={{ marginBottom: 16 }}><AppIcon name="checkCircle" size={16} /> {msg}</div>}

        {/* Automatic Curriculum Filters & Totals Bar */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-b" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", padding: "14px 18px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>

              <select
                className="fc"
                style={{ width: 165 }}
                value={selectedYearLevel}
                onChange={(e) => setSelectedYearLevel(e.target.value)}
                aria-label="Filter by Year Level"
              >
                <option value="ALL">All Year Levels</option>
                <option value="1st Year">First Year</option>
                <option value="2nd Year">Second Year</option>
                <option value="3rd Year">Third Year</option>
                <option value="4th Year">Fourth Year</option>
              </select>

              <select
                className="fc"
                style={{ width: 170 }}
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                aria-label="Filter by Semester"
              >
                <option value="ALL">All Semesters</option>
                <option value="1st Semester">First Semester</option>
                <option value="2nd Semester">Second Semester</option>
              </select>

              <input
                className="fc"
                style={{ width: 210 }}
                placeholder="Search code or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              {(selectedYearLevel !== "ALL" ||
                selectedSemester !== "ALL" ||
                searchQuery.trim() !== "") && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSelectedYearLevel("ALL");
                    setSelectedSemester("ALL");
                    setSearchQuery("");
                  }}
                >
                  Reset Filters
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", fontSize: "0.84rem" }}>
              <span className="badge b-blue" style={{ padding: "5px 10px" }}>
                Showing: {filteredTotals.count} subjects | LEC: {filteredTotals.lec} | LAB: {filteredTotals.lab} | TOTAL: {filteredTotals.total}
              </span>
              <span className="badge" style={{ background: "#10213F", color: "#fff", padding: "5px 10px" }}>
                Grand Total: {grandTotals.count} subjects | {grandTotals.lec} LEC / {grandTotals.lab} LAB / {grandTotals.total} Units
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#10213F" }}>
                Curriculum for School Year: <strong>{isAllYears ? "All School Years" : (currentSY?.schoolYearName || "All Years")}</strong>
                {!isAllYears && currentSY?.isActive && <span className="badge b-blue" style={{ marginLeft: 8, fontSize: "0.72rem" }}>Active Academic Year</span>}
              </h3>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              {!isAllYears && sySubjects.length === 0 && (DB.masterCurriculum || []).length > 0 && (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    try {
                      const count = initializeSchoolYearCurriculum(currentSY.id, currentSY.schoolYearName);
                      setMsg(`Initialized ${count} subjects for ${currentSY.schoolYearName} from the Master Curriculum.`);
                      forceUpdate((n) => n + 1);
                    } catch (err) {
                      setMsg(`Error: ${err.message}`);
                    }
                  }}
                  style={{ fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  <AppIcon name="download" size={14} /> Initialize from Master
                </button>
              )}
              {!isAllYears && sySubjects.length > 0 && (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setPromoteConfirm(true)}
                  style={{ fontWeight: 700, borderColor: "#10213F", color: "#10213F", display: "inline-flex", alignItems: "center", gap: 5 }}
                  title="Explicitly save this school year's approved curriculum as the Master Curriculum template for future school years"
                >
                  <AppIcon name="star" size={14} /> Update Master Curriculum
                </button>
              )}
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddSubject(true)}
                style={{ background: "#2D5F9F", borderColor: "#2D5F9F", fontWeight: 700, padding: "7px 14px", display: "inline-flex", alignItems: "center", gap: 5 }}
              >
                <AppIcon name="plus" size={14} strokeWidth={2.2} /> Add Subject
              </button>
              <span style={{ fontSize: "0.82rem", color: "#5B6B82" }}>
                {filteredSubjects.length} subject(s)
              </span>
            </div>
          </div>

          <div className="card-b" style={{ padding: 0 }}>
            {filteredSubjects.length === 0 ? (
              <div className="empty">
                <div className="ei"><AppIcon name="subjects" size={40} strokeWidth={1.6} /></div>
                <h3>No curriculum subjects match the selected filters</h3>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Descriptive Title</th>
                      <th>Year &amp; Sem</th>
                      <th style={{ textAlign: "center" }}>LEC</th>
                      <th style={{ textAlign: "center" }}>LAB</th>
                      <th style={{ textAlign: "center" }}>TOTAL</th>
                      <th>Pre-requisites</th>
                      <th>Assigned Faculty</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubjects.map((s) => {
                      const rowSyId = s.schoolYearId || currentSY?.id || activeSY?.id;
                      const sections = getSubjectSections(s, rowSyId, activeSemester);
                      const secAssignments = getSubjectSectionAssignments(s.id, rowSyId, activeSemester);
                      const { yearLevel, semester } = extractYearAndSemester(s);
                      const { lecUnits, labUnits, totalUnits } = parseSubjectUnits(s);
                      const prereqs = getSubjectPrerequisitesList(s);

                      return (
                        <tr key={s.id}>
                          <td style={{ verticalAlign: "middle" }}>
                            <span className="badge b-blue" style={{ fontWeight: 800 }}>{s.code}</span>
                          </td>
                          <td className="fw7" style={{ color: "#0f172a", verticalAlign: "middle" }}>{s.name}</td>
                          <td style={{ fontSize: "0.82rem", color: "#475569", whiteSpace: "nowrap", verticalAlign: "middle" }}>
                            {yearLevel} — {semester}
                          </td>
                          <td style={{ textAlign: "center", fontWeight: 600, verticalAlign: "middle" }}>{lecUnits || "—"}</td>
                          <td style={{ textAlign: "center", fontWeight: 600, verticalAlign: "middle" }}>{labUnits || "—"}</td>
                          <td style={{ textAlign: "center", fontWeight: 800, color: "#10213F", verticalAlign: "middle" }}>{totalUnits}</td>
                          <td style={{ fontSize: "0.8rem", color: "#334155", verticalAlign: "middle" }}>
                            {prereqs.length > 0 ? prereqs.join("; ") : <span style={{ color: "#94a3b8" }}>None</span>}
                          </td>
                          <td style={{ verticalAlign: "middle" }}>
                            <div className="section-chips-scroll">
                              <div style={{ display: "flex", flexWrap: "nowrap", gap: 8, whiteSpace: "nowrap", alignItems: "center" }}>
                                {sections.length === 0 ? (
                                  secAssignments.length > 0 ? (
                                    secAssignments.map((a) => {
                                      const lastNm = parseNameParts(a.facultyName).lastName || a.facultyName || "Faculty";
                                      return (
                                        <span
                                          key={a.id}
                                          className="badge b-green"
                                          style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 5 }}
                                          title={`${a.section || "Default"} — ${a.facultyName}`}
                                        >
                                          {a.section || "Default"} · {lastNm}
                                        </span>
                                      );
                                    })
                                  ) : (
                                    <span className="badge b-amber" style={{ flexShrink: 0 }}>
                                      No Sections · Unassigned
                                    </span>
                                  )
                                ) : (
                                  sections.map((sec) => {
                                    const asgn = secAssignments.find(
                                      (a) => String(a.section || "Default").trim().toLowerCase() === sec.toLowerCase()
                                    );
                                    const lastNm = asgn ? (parseNameParts(asgn.facultyName).lastName || asgn.facultyName) : "";
                                    return asgn ? (
                                      <span
                                        key={sec}
                                        className="badge b-green"
                                        style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 5 }}
                                        title={`${sec} — ${asgn.facultyName}`}
                                      >
                                        {sec} · {lastNm}
                                        <button
                                          type="button"
                                          onClick={() => handleQuickUnassignSection(s, asgn)}
                                          style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "inherit", fontWeight: 800, lineHeight: 1 }}
                                          title={`Unassign ${asgn.facultyName} from ${sec}`}
                                          aria-label={`Unassign ${sec}`}
                                        >
                                          ×
                                        </button>
                                      </span>
                                    ) : (
                                      <span
                                        key={sec}
                                        className="badge b-amber"
                                        style={{ flexShrink: 0 }}
                                        title={`${sec} — Unassigned`}
                                      >
                                        {sec} · Unassigned
                                      </span>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          </td>
                          <td style={{ textAlign: "right", verticalAlign: "middle" }}>
                            <div className="fac gap7" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                              <button
                                className="btn btn-primary btn-sm"
                                style={{ whiteSpace: "nowrap" }}
                                onClick={() => setAssignSub(s)}
                                title="Manage sections and assign faculty per section"
                              >
                                Sections &amp; Assign
                              </button>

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
                  <tfoot>
                    <tr style={{ background: "#f8fafc", fontWeight: 800, borderTop: "2px solid #cbd5e1" }}>
                      <td colSpan={3} style={{ textAlign: "right", color: "#10213F" }}>
                        TOTAL UNITS ({filteredTotals.count} subjects)
                      </td>
                      <td style={{ textAlign: "center", color: "#10213F" }}>{filteredTotals.lec}</td>
                      <td style={{ textAlign: "center", color: "#10213F" }}>{filteredTotals.lab}</td>
                      <td style={{ textAlign: "center", color: "#2D5F9F" }}>{filteredTotals.total}</td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Assign Faculty Modal */}
        <AssignFacultyModal
          open={!!assignSub}
          subject={assignSub}
          user={user}
          onClose={() => setAssignSub(null)}
          onAssigned={() => {
            setMsg("Sections & faculty assignment updated successfully.");
            forceUpdate((n) => n + 1);
          }}
        />

        {/* Add Subject & Assign Faculty Modal */}
        <AddSubjectModal
          open={showAddSubject}
          user={user}
          defaultSchoolYearId={activeSY?.id}
          onClose={() => setShowAddSubject(false)}
          onAdded={({ subject, assignment }) => {
            setMsg(
              assignment
                ? `Subject "${subject.name}" (${subject.code}) added and assigned successfully!`
                : `Subject "${subject.name}" (${subject.code}) added to curriculum!`
            );
            forceUpdate((n) => n + 1);
            setTimeout(() => setMsg(""), 6000);
          }}
        />

        {/* Curriculum Mapping & Edit Modal */}
        {editSub && (
          <div className="modal-bg" onClick={() => setEditSub(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600, width: "95%" }}>
              <div className="modal-h">
                <h3 style={{ margin: 0 }}>Edit Curriculum Mapping — {editSub.code}</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditSub(null)} aria-label="Close edit subject modal"><AppIcon name="close" size={16} /></button>
              </div>
              <div className="modal-b">
                {editError && <div className="alert al-err" style={{ marginBottom: 14 }}><AppIcon name="alert" size={16} /> {editError}</div>}

                <div style={{ display: "grid", gridTemplateColumns: "0.7fr 1.3fr", gap: 12 }}>
                  <div className="fg">
                    <label className="fl">Course Code</label>
                    <input
                      className="fc"
                      value={editForm.code}
                      onChange={(e) => setEditForm((f) => ({ ...f, code: e.target.value }))}
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">Descriptive Title</label>
                    <input
                      className="fc"
                      value={editForm.name}
                      onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="fg">
                    <label className="fl">Year Level</label>
                    <select
                      className="fc"
                      value={editForm.yearLevel}
                      onChange={(e) => setEditForm((f) => ({ ...f, yearLevel: e.target.value }))}
                    >
                      {YEAR_LEVELS.map((yl) => (
                        <option key={yl} value={yl}>{yl}</option>
                      ))}
                    </select>
                  </div>
                  <div className="fg">
                    <label className="fl">Semester</label>
                    <select
                      className="fc"
                      value={editForm.semester}
                      onChange={(e) => setEditForm((f) => ({ ...f, semester: e.target.value }))}
                    >
                      {SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>{sem}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div className="fg">
                    <label className="fl">LEC Units</label>
                    <input
                      type="number"
                      min={0}
                      max={12}
                      className="fc"
                      value={editForm.lecUnits}
                      onChange={(e) => setEditForm((f) => ({ ...f, lecUnits: Math.max(0, Number(e.target.value)) }))}
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">LAB Units</label>
                    <input
                      type="number"
                      min={0}
                      max={12}
                      className="fc"
                      value={editForm.labUnits}
                      onChange={(e) => setEditForm((f) => ({ ...f, labUnits: Math.max(0, Number(e.target.value)) }))}
                    />
                  </div>
                  <div className="fg">
                    <label className="fl">TOTAL Units</label>
                    <input
                      className="fc"
                      readOnly
                      value={(Number(editForm.lecUnits) || 0) + (Number(editForm.labUnits) || 0)}
                      style={{ background: "#f1f5f9", fontWeight: 800 }}
                    />
                  </div>
                </div>

                <div className="fg">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <label className="fl" style={{ margin: 0 }}>Prerequisites (Validated)</label>
                    {editSuggestedPrereqs.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          setEditForm((f) => ({
                            ...f,
                            prerequisites: Array.from(new Set([...f.prerequisites, ...editSuggestedPrereqs])),
                          }))
                        }
                        style={{ fontSize: "0.75rem", color: "#2D5F9F", fontWeight: 700, padding: "2px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                      >
                        <AppIcon name="sparkles" size={13} /> Auto-Detect: {editSuggestedPrereqs.join(", ")}
                      </button>
                    )}
                  </div>
                  <select
                    className="fc"
                    value={editPrereqPick}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val && !editForm.prerequisites.includes(val)) {
                        setEditForm((f) => ({ ...f, prerequisites: [...f.prerequisites, val] }));
                      }
                      setEditPrereqPick("");
                    }}
                  >
                    <option value="">-- Add Prerequisite Subject or Standing --</option>
                    <optgroup label="Earlier Term Subjects">
                      {editPrereqOptions.earlierSubjects.map((s) => (
                        <option key={s.id} value={s.code}>
                          {s.code} — {s.name} ({s.yearLevel}, {s.semester})
                        </option>
                      ))}
                    </optgroup>
                    {editPrereqOptions.validStandings.length > 0 && (
                      <optgroup label="Academic Standing">
                        {editPrereqOptions.validStandings.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </optgroup>
                    )}
                  </select>

                  {editForm.prerequisites.length > 0 ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                      {editForm.prerequisites.map((p) => (
                        <span key={p} className="badge b-blue" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          {p}
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm((f) => ({
                                ...f,
                                prerequisites: f.prerequisites.filter((x) => x !== p),
                              }))
                            }
                            style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontWeight: 800, padding: 0 }}
                          >
                            <AppIcon name="close" size={12} strokeWidth={2.5} />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="fhint">None</div>
                  )}
                </div>

                <div className="fg">
                  <label className="fl">Description</label>
                  <textarea
                    className="fc"
                    rows={2}
                    value={editForm.description}
                    onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>

                <div className="fac gap8">
                  <button className="btn btn-primary" onClick={saveEdit}>Save Mapping</button>
                  <button className="btn btn-ghost" onClick={() => setEditSub(null)}>Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          open={promoteConfirm}
          onClose={() => setPromoteConfirm(false)}
          onConfirm={() => {
            try {
              const count = promoteSchoolYearToMasterCurriculum(currentSY.id, user?.name || user?.id || "Admin");
              setMsg(`Master Curriculum updated with ${count} approved subjects from ${currentSY.schoolYearName}. Existing/past school years remain unchanged.`);
            } catch (err) {
              setMsg(`Failed to update Master Curriculum: ${err.message}`);
            } finally {
              setPromoteConfirm(false);
              forceUpdate((n) => n + 1);
            }
          }}
          title="Update Master Curriculum?"
          message={`This explicitly updates the Master Curriculum template in Firestore using the ${sySubjects.length} subjects from ${currentSY?.schoolYearName}. Future newly created school years will inherit this template, while existing/past school years remain untouched.`}
          confirmLabel="Update Master Curriculum"
        />

        <ConfirmModal
          open={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={() => deleteSubject(deleteConfirm)}
          title="Remove Subject from Curriculum?"
          message={
            'This removes "' +
            (deleteConfirm && deleteConfirm.name) +
            '" and its faculty assignments from the active curriculum catalog. Existing student records, grades, and enrollment history are preserved.'
          }
          requireTextMatch={deleteConfirm ? deleteConfirm.code : ""}
          confirmLabel="Remove Subject"
          danger
        />
      </main>
    </div>
  );
}
