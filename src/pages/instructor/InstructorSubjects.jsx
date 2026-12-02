import { useState, useEffect, useRef } from "react";
import AppIcon from "../../components/common/AppIcon";
import {
  DB,
  flush,
  getActiveSchoolYear,
  getSchoolYears,
  getSelectedSchoolYear,
  setSelectedSchoolYear,
  getFacultySubjects,
  subscribeDB,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import SyllabusReviewModal from "../../components/SyllabusReviewModal";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { genCode } from "../../utils/constants";
import { uploadAndParseSyllabus, confirmSubjectSyllabus, auditSubjects } from "../../services/syllabusIngestionService";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

/* ── Colour palette icons for courses matching Lab Manuals ── */
const COVER_PALETTES = [
  { bg: "linear-gradient(135deg,#1E3A8A,#2563EB)", icon: "cpu" },
  { bg: "linear-gradient(135deg,#7C3AED,#A855F7)", icon: "lock" },
  { bg: "linear-gradient(135deg,#0891B2,#22D3EE)", icon: "globe" },
  { bg: "linear-gradient(135deg,#059669,#34D399)", icon: "shield" },
  { bg: "linear-gradient(135deg,#B45309,#F59E0B)", icon: "settings" },
  { bg: "linear-gradient(135deg,#DC2626,#F87171)", icon: "radio" },
  { bg: "linear-gradient(135deg,#4338CA,#818CF8)", icon: "brain" },
];

function getSubjectCover(sub, idx = 0) {
  const code = ((sub?.code || sub?.courseCode || "") + " " + (sub?.name || sub?.title || "")).toUpperCase();
  if (code.includes("INTE1015") || code.includes("ELECTIVE 1")) return COVER_PALETTES[0];
  if (code.includes("INTE1019") || code.includes("ELECTIVE 2") || code.includes("ENTERPRISE")) return COVER_PALETTES[1];
  if (code.includes("INTE1051") || code.includes("ELECTIVE 3") || code.includes("ROBOT ASSEMBLY")) return COVER_PALETTES[2];
  if (code.includes("ENGR1037") || code.includes("ELECTIVE 4") || code.includes("AUTOMATION")) return COVER_PALETTES[3];
  if (code.includes("IT1919") || code.includes("DYNAMICS")) return COVER_PALETTES[4];
  if (code.includes("INTE1027") || code.includes("PROGRAMMING LANGUAGES")) return COVER_PALETTES[5];
  if (code.includes("INTE1049") || code.includes("ROBOTICS FOUNDATIONS")) return COVER_PALETTES[6];
  return COVER_PALETTES[idx % COVER_PALETTES.length];
}

/* ── CSS injected once to match Lab Manuals course cards ── */
const SUBJECTS_CARD_STYLE = `
.sl-cards-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}
@media (max-width: 1100px) { .sl-cards-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 768px)  { .sl-cards-grid { grid-template-columns: 1fr; } }

.sl-course-card {
  font-family: var(--sl-font, 'Poppins', sans-serif);
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0,0,0,.07);
  overflow: hidden;
  cursor: pointer;
  transition: transform .2s, box-shadow .2s;
  display: flex;
  flex-direction: column;
  border: 2px solid transparent;
}
.sl-course-card:hover { transform: translateY(-4px); box-shadow: 0 8px 28px rgba(0,0,0,.12); }
.sl-course-card.selected { border-color: #2563EB; }

.sl-course-cover {
  position: relative;
  height: 0;
  padding-bottom: 56%;
  overflow: hidden;
}
.sl-course-cover img {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
}
.sl-course-cover-placeholder {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 3rem;
}
.sl-cover-code {
  position: absolute; top: 10px; left: 10px;
  background: rgba(255,255,255,.92); color: #0f172a;
  font-size: .72rem; font-weight: 700; padding: 3px 10px;
  border-radius: 99px; backdrop-filter: blur(4px);
  letter-spacing: .03em;
}
.sl-course-body {
  padding: 14px 16px 10px; flex: 1; display: flex; flex-direction: column;
}
.sl-course-title {
  font-weight: 700; font-size: .95rem; line-height: 1.35;
  color: #0f172a; margin: 0 0 10px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.sl-progress-btn {
  display: flex; align-items: center; gap: 8px;
  width: 100%; padding: 8px 12px;
  border-radius: 99px; border: none; cursor: pointer;
  font-size: .8rem; font-weight: 600;
  background: #F1F5F9; color: #0f172a;
  transition: background .15s;
}
.sl-progress-btn:hover { background: #E2E8F0; }
.sl-progress-label { flex: 1; text-align: left; }
.sl-play-icon { font-size: .85rem; color: #2563EB; }

.sl-card-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 16px 12px; font-size: .76rem; color: #64748B;
  border-top: 1px solid #E2E8F0;
}
.sl-avatar-sm {
  width: 24px; height: 24px; border-radius: 50%; background: #2563EB;
  color: #fff; font-size: .65rem; display: flex; align-items: center; justify-content: center;
  font-weight: 700;
}
`;

export default function InstructorSubjects({ user, setPage, sidebar, selectedSchoolYear, onSchoolYearChange }) {
  const router = useRouter();
  const [selectedSyId, setSelectedSyId] = useState(
    () => selectedSchoolYear?.id || getSelectedSchoolYear().id
  );
  const [msg, setMsg] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [regenConfirm, setRegenConfirm] = useState(null);
  const [enrollModalSubject, setEnrollModalSubject] = useState(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [, forceUpdate] = useState(0);

  // Syllabus Ingestion & Audit state
  const fileInputRef = useRef(null);
  const [targetUploadSubject, setTargetUploadSubject] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [reviewSubject, setReviewSubject] = useState(null);
  const [parsedSyllabusData, setParsedSyllabusData] = useState(null);
  const [auditMap, setAuditMap] = useState({});

  const schoolYears = getSchoolYears();
  const currentSY = schoolYears.find((sy) => String(sy.id) === String(selectedSyId)) || selectedSchoolYear || getSelectedSchoolYear();
  const activeSY = getActiveSchoolYear();

  useEffect(() => {
    if (selectedSchoolYear?.id && String(selectedSchoolYear.id) !== String(selectedSyId)) {
      setSelectedSyId(selectedSchoolYear.id);
    }
  }, [selectedSchoolYear?.id]);

  const handleSchoolYearChange = (newSY) => {
    setSelectedSyId(newSY.id);
    setSelectedSchoolYear(newSY.id);
    if (onSchoolYearChange) onSchoolYearChange(newSY);
    forceUpdate((n) => n + 1);
  };

  useEffect(() => {
    return subscribeDB(() => {
      forceUpdate((n) => n + 1);
    });
  }, []);

  // Retrieve only subjects assigned by Admin to this faculty member for the selected school year
  const rawAssigned = getFacultySubjects(user.id, currentSY.id);
  const mySubjects = rawAssigned.map((s) => {
    const cs = CENTRAL_SUBJECTS.find((c) => String(c.id) === String(s.id) || c.code === s.code);
    return {
      ...s,
      learningOutcomes: s.learningOutcomes && s.learningOutcomes.length ? s.learningOutcomes : cs?.learningOutcomes || [],
      learningObjectives: s.learningObjectives && s.learningObjectives.length ? s.learningObjectives : cs?.learningObjectives || [],
    };
  });

  useEffect(() => {
    const results = auditSubjects(mySubjects);
    const map = {};
    results.forEach((r) => {
      map[r.id] = r;
    });
    setAuditMap(map);
  }, [mySubjects.length, msg, selectedSyId]);

  const handleUploadClick = (sub) => {
    setTargetUploadSubject(sub);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !targetUploadSubject) return;

    setUploading(true);
    try {
      const res = await uploadAndParseSyllabus(file);
      if (!res.success) {
        if (res.isScanned) {
          alert(`Scanned PDF Detected!\n\n${res.error || "The uploaded PDF does not contain selectable text. Please upload an official digital PDF or DOCX file."}`);
        } else {
          alert(`Failed to parse syllabus: ${res.error || "Unknown error"}`);
        }
        return;
      }

      setReviewSubject(targetUploadSubject);
      setParsedSyllabusData(res.syllabus);
    } catch (err) {
      console.error("Upload error:", err);
      alert(`Syllabus upload error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmSyllabus = async (confirmedData) => {
    if (!reviewSubject) return;
    try {
      const updated = await confirmSubjectSyllabus(reviewSubject.id, confirmedData);
      setMsg(`Syllabus confirmed for ${updated.code} as Version v${updated.confirmedSyllabus?.version || 1}!`);
      setReviewSubject(null);
      setParsedSyllabusData(null);
      forceUpdate((n) => n + 1);
    } catch (err) {
      console.error("Confirm syllabus error:", err);
      alert(`Failed to save confirmed syllabus: ${err.message}`);
    }
  };

  const handleReviewExisting = (sub) => {
    if (!sub.confirmedSyllabus) return;
    setReviewSubject(sub);
    setParsedSyllabusData(sub.confirmedSyllabus);
  };

  const copyCode = (sub) => {
    navigator.clipboard?.writeText(sub.accessCode).catch(() => {});
    setCopiedId(sub.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const regenerate = (sub) => {
    DB.subjects = DB.subjects.map((s) =>
      s.id === sub.id ? { ...s, accessCode: genCode(s.code.slice(0, 3)) } : s
    );
    flush();
    setMsg("New access code generated for " + sub.code + ". The old code no longer works.");
    setRegenConfirm(null);
    forceUpdate((n) => n + 1);
  };

  const handleEnrollStudent = async (subjectId, studentId) => {
    if (!subjectId || !studentId) return;
    if (!DB.enrollments) DB.enrollments = [];
    if (DB.enrollments.some((e) => String(e.subjectId) === String(subjectId) && String(e.studentId) === String(studentId))) {
      setMsg("Student is already enrolled in this subject.");
      return;
    }
    DB.enrollments.push({ studentId, subjectId });
    await flush();
    const st = DB.users.find((u) => u.id === studentId);
    setMsg(`Enrolled ${st?.name || "Student"} into ${enrollModalSubject?.code || "subject"}!`);
    setSelectedStudentId("");
    setEnrollModalSubject(null);
    forceUpdate((n) => n + 1);
  };

  const handleRemoveStudent = async (sub, studentId) => {
    const st = DB.users.find((u) => u.id === studentId);
    if (!window.confirm(`Are you sure you want to remove ${st?.name || "this student"} from ${sub.code}?`)) {
      return;
    }
    DB.enrollments = (DB.enrollments || []).filter(
      (e) => !(String(e.subjectId) === String(sub.id) && String(e.studentId) === String(studentId))
    );
    await flush();
    setMsg(`Removed student from ${sub.code}.`);
    forceUpdate((n) => n + 1);
  };

  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="subjects" onNav={setPage} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={ROUTES.INSTRUCTOR.DASHBOARD}
          onBack={() => (setPage ? setPage("dashboard") : router?.navigate(ROUTES.INSTRUCTOR.DASHBOARD))}
        />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Assigned Subjects</h1>
            <p>
              Subjects assigned to you by the Academic Administrator for <strong>{currentSY.schoolYearName}</strong>.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              className="btn btn-primary btn-pill"
              onClick={() => (setPage ? setPage("import-classlist") : router?.navigate(ROUTES.INSTRUCTOR.IMPORT_CLASS_LIST))}
              style={{ fontWeight: 700, padding: "8px 18px" }}
            >
              Import Class List
            </button>
            <SchoolYearFilter
              selectedYearId={selectedSyId}
              onChange={handleSchoolYearChange}
              showManageButton={false}
            />
          </div>
        </div>

        {msg && <div className="alert al-ok" style={{ marginBottom: 16 }}>{msg}</div>}

        {mySubjects.length === 0 ? (
          <div className="card">
            <div className="card-b" style={{ padding: "48px 24px", textAlign: "center" }}>
              <div style={{ fontSize: "3rem", marginBottom: 12 }}></div>
              <h3 style={{ color: "#10213F", marginBottom: 8, fontSize: "1.25rem" }}>
                No subjects assigned for {currentSY.schoolYearName}
              </h3>
              <p style={{ maxWidth: 520, margin: "0 auto 16px auto", color: "#64748b", lineHeight: 1.6 }}>
                Under SmartLab policy, the Administrator is the authoritative role for assigning subjects to faculty members. If you are teaching a course this semester, please contact your Academic Administrator to have it assigned to your account.
              </p>
              <div style={{ display: "inline-flex", gap: 10, alignItems: "center", background: "#f8fafc", padding: "8px 16px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "0.85rem", color: "#475569" }}>
                  Active School Year: <strong>{activeSY.schoolYearName}</strong>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ── EXPANDED SUBJECT DETAIL PANEL (When Card is Clicked) ── */}
            {(() => {
              const activeDetailSub = mySubjects.find((s) => String(s.id) === String(selectedSubjectId));
              if (!activeDetailSub) return null;
              const enrolled = DB.enrollments.filter((e) => String(e.subjectId) === String(activeDetailSub.id));
              const topicCount = DB.topics.filter((t) => String(t.subjectId) === String(activeDetailSub.id)).length;

              return (
                <div className="card mb24" style={{ border: "2px solid #2563EB", background: "#fff", borderRadius: 16, overflow: "hidden" }}>
                  <div style={{ background: "linear-gradient(135deg, #1E3A8A, #2563EB)", color: "#fff", padding: "16px 20px" }}>
                    <div className="fb fac" style={{ flexWrap: "wrap", gap: 12 }}>
                      <div className="fac gap10">
                        <AppIcon name={getSubjectCover(activeDetailSub).icon} size={28} color="#ffffff" />
                        <div>
                          <div className="fac gap8">
                            <span className="badge" style={{ background: "rgba(255,255,255,.2)", color: "#fff", fontWeight: 800 }}>
                              {activeDetailSub.code}
                            </span>
                            <span className="badge" style={{ background: "rgba(255,255,255,.15)", color: "#fff" }}>
                              {currentSY.schoolYearName}
                            </span>
                            <span className="badge" style={{ background: "#10B981", color: "#fff" }}>
                              {activeDetailSub.credit || activeDetailSub.units || "2 units lec, 1 unit lab"}
                            </span>
                          </div>
                          <h2 style={{ margin: "4px 0 0", color: "#fff", fontSize: "1.3rem" }}>
                            {activeDetailSub.name || activeDetailSub.code}
                          </h2>
                        </div>
                      </div>

                      <div className="fac gap8">
                        <button
                          className="btn btn-sm"
                          style={{ background: "#fff", color: "#1E3A8A", fontWeight: 700 }}
                          onClick={() => (setPage ? setPage("topics") : router?.navigate(ROUTES.INSTRUCTOR.TOPICS))}
                        >
                          Manage Lab Topics →
                        </button>
                        <button
                          className="btn btn-sm"
                          style={{ background: "rgba(255,255,255,.2)", color: "#fff", border: "1px solid rgba(255,255,255,.4)" }}
                          onClick={() => (setPage ? setPage("manuals") : router?.navigate(ROUTES.INSTRUCTOR.MANUALS))}
                        >
                          Open in Lab Manuals
                        </button>
                        <button
                          className="btn btn-sm btn-ghost"
                          style={{ color: "#fff", fontSize: "1rem" }}
                          onClick={() => setSelectedSubjectId(null)}
                          title="Close Details"
                        >
                          × Close
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="card-b" style={{ padding: "20px" }}>
                    {activeDetailSub.description && (
                      <p className="ts tl mb16" style={{ color: "#475569" }}>{activeDetailSub.description}</p>
                    )}

                    {/* Syllabus Status Block */}
                    <div
                      style={{
                        padding: "12px 16px",
                        background: activeDetailSub.confirmedSyllabus ? "rgba(16, 185, 129, 0.05)" : "rgba(245, 158, 11, 0.07)",
                        borderRadius: 10,
                        border: activeDetailSub.confirmedSyllabus ? "1px solid rgba(16, 185, 129, 0.2)" : "1px solid rgba(245, 158, 11, 0.25)",
                        marginBottom: 18,
                      }}
                    >
                      <div className="fb gap12" style={{ alignItems: "center", flexWrap: "wrap" }}>
                        <div>
                          <div className="fac gap8 mb4">
                            {activeDetailSub.confirmedSyllabus ? (
                              <span className="badge b-green" style={{ fontWeight: 700 }}>
                                Confirmed Syllabus v{activeDetailSub.confirmedSyllabus.version || 1}
                              </span>
                            ) : (
                              <span className="badge b-amber" style={{ fontWeight: 700, color: "#B45309", background: "#FEF3C7" }}>
                                Needs syllabus review / import
                              </span>
                            )}
                            {activeDetailSub.confirmedSyllabus?.weekBlocks && (
                              <span className="txs tm">
                                {activeDetailSub.confirmedSyllabus.weekBlocks.length} Week Blocks • {activeDetailSub.confirmedSyllabus.courseOutcomes?.length || 0} Course Outcomes
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="fac gap8">
                          {activeDetailSub.confirmedSyllabus ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleReviewExisting(activeDetailSub)}
                              >
                                Review Syllabus
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleUploadClick(activeDetailSub)}
                                disabled={uploading && targetUploadSubject?.id === activeDetailSub.id}
                              >
                                {uploading && targetUploadSubject?.id === activeDetailSub.id ? "Parsing..." : "Re-upload"}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleUploadClick(activeDetailSub)}
                              disabled={uploading && targetUploadSubject?.id === activeDetailSub.id}
                            >
                              {uploading && targetUploadSubject?.id === activeDetailSub.id ? "Parsing..." : "Upload Syllabus (PDF/DOCX)"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Course Outcomes & Learning Objectives Summary */}
                    {activeDetailSub.learningOutcomes && activeDetailSub.learningOutcomes.length > 0 && (
                      <div
                        style={{
                          padding: "12px 16px",
                          background: "rgba(30, 58, 138, 0.03)",
                          borderRadius: 10,
                          border: "1px solid rgba(30, 58, 138, 0.08)",
                          marginBottom: 18,
                        }}
                      >
                        <div className="fac gap8 mb6">
                          <span className="badge b-purple" style={{ fontSize: ".72rem" }}>
                            {activeDetailSub.learningOutcomes.length} Course Outcomes (COs)
                          </span>
                          <span className="badge b-blue" style={{ fontSize: ".72rem" }}>
                            {activeDetailSub.learningObjectives.length} Learning Objectives (LOs)
                          </span>
                        </div>
                        <div style={{ fontSize: ".78rem", color: "var(--t2)", lineHeight: 1.5 }}>
                          {activeDetailSub.learningOutcomes.map((co, i) => (
                            <div key={i} style={{ marginBottom: 2 }}>• {co}</div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Access Code Section */}
                    <div className="fb gap16 mb18" style={{ flexWrap: "wrap", alignItems: "center", background: "#F8FAFC", padding: "12px 16px", borderRadius: 10, border: "1px solid #E2E8F0" }}>
                      <div>
                        <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase", letterSpacing: ".05em" }}>
                          Student Enrollment Access Code
                        </div>
                        <div className="fac gap8">
                          <span className="code-pill">{activeDetailSub.accessCode}</span>
                          <button className="copy-ic" onClick={() => copyCode(activeDetailSub)}>
                            {copiedId === activeDetailSub.id ? "Copied" : "Copy Code"}
                          </button>
                        </div>
                        <div className="fhint mt4">
                          Students enter this access code in their portal to self-enroll into {activeDetailSub.code} for {currentSY.schoolYearName}.
                        </div>
                      </div>
                      <button className="btn btn-outline btn-sm" onClick={() => setRegenConfirm(activeDetailSub)}>
                        Regenerate Code
                      </button>
                    </div>

                    {/* Enrolled Students Section */}
                    <div>
                      <div className="fb fac mb8">
                        <div className="txs fw7" style={{ color: "var(--t3)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                          Enrolled Students ({enrolled.length})
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ fontSize: "0.76rem", padding: "4px 12px" }}
                          onClick={() => {
                            setEnrollModalSubject(activeDetailSub);
                            setStudentSearch("");
                            setSelectedStudentId("");
                          }}
                        >
                          + Add / Enroll Student
                        </button>
                      </div>

                      {enrolled.length === 0 ? (
                        <div className="txs tm italic" style={{ padding: "8px 0" }}>
                          No students enrolled yet. Students can join using the access code above, or you can add them directly.
                        </div>
                      ) : (
                        <div className="fac gap8" style={{ flexWrap: "wrap" }}>
                          {enrolled.map((en) => {
                            const st = DB.users.find((u) => u.id === en.studentId);
                            return st ? (
                              <div
                                key={en.studentId}
                                className="fac gap7"
                                style={{
                                  padding: "4px 10px",
                                  background: "#f8fafc",
                                  border: "1px solid var(--b0)",
                                  borderRadius: 99,
                                  fontSize: ".78rem",
                                }}
                              >
                                <div className="avatar" style={{ width: 20, height: 20, fontSize: "0.7rem" }}>
                                  </div>
                                <span>{st.name || st.fullName}</span>
                                <button
                                  type="button"
                                  title="Remove student from subject"
                                  style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    padding: "0 2px",
                                    marginLeft: 2,
                                    color: "#94a3b8",
                                    fontSize: "0.95rem",
                                    lineHeight: 1,
                                    fontWeight: 700,
                                  }}
                                  onClick={() => handleRemoveStudent(activeDetailSub, en.studentId)}
                                >
                                  ×
                                </button>
                              </div>
                            ) : null;
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ── COURSE CARDS GRID (Matching Lab Manuals 4-col responsive layout) ── */}
            <div className="sl-cards-grid">
              {mySubjects.map((sub, idx) => {
                const palette = getSubjectCover(sub, idx);
                const enrolled = DB.enrollments.filter((e) => String(e.subjectId) === String(sub.id));
                const topicCount = DB.topics.filter((t) => String(t.subjectId) === String(sub.id)).length;
                const isSelected = String(selectedSubjectId) === String(sub.id);

                return (
                  <div
                    key={sub.id}
                    className={`sl-course-card ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedSubjectId(isSelected ? null : sub.id)}
                    title={`Click to view details and syllabus for ${sub.code}`}
                  >
                    {/* Cover Banner */}
                    <div className="sl-course-cover" style={{ background: sub.coverUrl ? undefined : palette.bg }}>
                      {sub.coverUrl ? (
                        <img src={sub.coverUrl} alt={`Cover for ${sub.code}`} width="300" height="140" loading="lazy" />
                      ) : (
                        <div className="sl-course-cover-placeholder"><AppIcon name={palette.icon} size={34} color="#ffffff" /></div>
                      )}
                      <span className="sl-cover-code">{sub.code}</span>
                    </div>

                    {/* Body */}
                    <div className="sl-course-body" style={{ display: "flex", flexDirection: "column", flex: 1, padding: "16px 16px 12px 16px" }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                        <span className="badge b-purple" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                          {currentSY.schoolYearName}
                        </span>
                        <span className="badge b-blue" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                          {sub.semester || "1st Semester"}
                        </span>
                        <span className="badge b-green" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                          {sub.credit || sub.units || "2 units lec, 1 unit lab"}
                        </span>
                      </div>

                      <h3 className="sl-course-title" style={{ fontSize: "1.02rem", fontWeight: 700, margin: "0 0 6px 0", color: "#0f172a" }}>
                        {sub.name && sub.name !== sub.code ? `${sub.code} — ${sub.name}` : sub.code}
                      </h3>

                      {sub.description && (
                        <p style={{
                          fontSize: "0.78rem",
                          color: "#64748B",
                          margin: "0 0 12px 0",
                          lineHeight: 1.45,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}>
                          {sub.description}
                        </p>
                      )}

                      {/* Status Pill Button */}
                      <div className="sl-progress-btn" style={{ marginTop: "auto" }}>
                        <span style={{ fontSize: "0.95rem" }}>
                          {sub.confirmedSyllabus ? "" : ""}
                        </span>
                        <span className="sl-progress-label" style={{ fontSize: "0.78rem" }}>
                          {sub.confirmedSyllabus ? "Syllabus Confirmed" : "Review Syllabus"}
                        </span>
                        <span className="sl-play-icon">{isSelected ? "▲" : "▼"}</span>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="sl-card-footer">
                      <div className="fac gap6">
                        <div className="sl-avatar-sm">
                          {(sub.instructorName || user?.name || "I").charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{sub.instructorName || user?.name || "Instructor"}</span>
                      </div>
                      <span style={{ fontSize: "0.72rem" }}>
                        {enrolled.length} students • {topicCount} topics
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <ConfirmModal
          open={!!regenConfirm}
          onClose={() => setRegenConfirm(null)}
          onConfirm={() => regenerate(regenConfirm)}
          title="Regenerate Access Code?"
          message={
            'The current code "' +
            (regenConfirm && regenConfirm.accessCode) +
            '" will stop working immediately. Any students who haven\'t enrolled yet will need the new code.'
          }
          confirmLabel="Regenerate Code"
        />

        {/* Hidden file input for uploading syllabus PDF/DOCX */}
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: "none" }}
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileSelected}
        />

        {/* Mandatory Review Modal */}
        {reviewSubject && parsedSyllabusData && (
          <SyllabusReviewModal
            isOpen={true}
            onClose={() => {
              setReviewSubject(null);
              setParsedSyllabusData(null);
            }}
            parsedSyllabus={parsedSyllabusData}
            subjectCode={reviewSubject.code}
            onConfirm={handleConfirmSyllabus}
          />
        )}

        {/* Instructor Student Enrollment Modal */}
        {enrollModalSubject && (
          <div className="modal-backdrop" onClick={() => setEnrollModalSubject(null)}>
            <div
              className="modal"
              style={{ maxWidth: 540 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-h">
                <div>
                  <div className="fac gap8">
                    <span className="badge b-blue">{enrollModalSubject.code}</span>
                    <span className="badge b-purple">{currentSY.schoolYearName}</span>
                  </div>
                  <h3 style={{ margin: "4px 0 0" }}>
                    Enroll Student in {enrollModalSubject.code}
                  </h3>
                  <div className="txs tm">{enrollModalSubject.name}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEnrollModalSubject(null)}
                  aria-label="Close student enrollment dialog"
                >
                  ×
                </button>
              </div>

              <div className="modal-b">
                <div className="fg mb14">
                  <label className="fl">Search Registered Students</label>
                  <input
                    type="text"
                    className="fc"
                    placeholder="Search by student name, email, or student ID..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="fg mb10">
                  <label className="fl">Available Students to Enroll</label>
                  {(() => {
                    const alreadyEnrolled = new Set(
                      (DB.enrollments || [])
                        .filter((e) => String(e.subjectId) === String(enrollModalSubject.id))
                        .map((e) => String(e.studentId))
                    );
                    const q = studentSearch.trim().toLowerCase();
                    const availableStudents = (DB.users || [])
                      .filter((u) => u.role === "student" && !alreadyEnrolled.has(String(u.id)))
                      .filter((u) => {
                        if (!q) return true;
                        const n = (u.name || u.fullName || "").toLowerCase();
                        const em = (u.email || "").toLowerCase();
                        const sid = (u.studentId || "").toLowerCase();
                        const un = (u.username || "").toLowerCase();
                        return n.includes(q) || em.includes(q) || sid.includes(q) || un.includes(q);
                      });

                    if (availableStudents.length === 0) {
                      return (
                        <div
                          className="alert al-warn"
                          style={{ fontSize: "0.82rem", margin: "4px 0" }}
                        >
                          {q
                            ? `No students matching "${studentSearch}" found.`
                            : "All registered students are already enrolled in this subject."}
                        </div>
                      );
                    }

                    return (
                      <div
                        style={{
                          maxHeight: 220,
                          overflowY: "auto",
                          border: "1px solid var(--b0)",
                          borderRadius: 8,
                          padding: 6,
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        {availableStudents.map((st) => {
                          const isSelected = selectedStudentId === st.id;
                          return (
                            <div
                              key={st.id}
                              onClick={() => setSelectedStudentId(st.id)}
                              style={{
                                padding: "8px 12px",
                                borderRadius: 6,
                                cursor: "pointer",
                                background: isSelected ? "rgba(30, 58, 138, 0.08)" : "transparent",
                                border: isSelected ? "1px solid #3b82f6" : "1px solid transparent",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                                  {st.name || st.fullName}
                                </div>
                                <div className="txs tm">
                                  {st.email} {st.studentId ? `• ID: ${st.studentId}` : ""}
                                </div>
                              </div>
                              <input
                                type="radio"
                                name="selectedStudent"
                                checked={isSelected}
                                onChange={() => setSelectedStudentId(st.id)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="modal-f fb" style={{ alignItems: "center" }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEnrollModalSubject(null)}
                  aria-label="Close student enrollment dialog"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!selectedStudentId}
                  onClick={() => handleEnrollStudent(enrollModalSubject.id, selectedStudentId)}
                >
                  Enroll Student in Subject
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
