import { useState, useEffect, useRef } from "react";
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
          alert(`⚠️ Scanned PDF Detected!\n\n${res.error || "The uploaded PDF does not contain selectable text. Please upload an official digital PDF or DOCX file."}`);
        } else {
          alert(`❌ Failed to parse syllabus: ${res.error || "Unknown error"}`);
        }
        return;
      }

      setReviewSubject(targetUploadSubject);
      setParsedSyllabusData(res.syllabus);
    } catch (err) {
      console.error("Upload error:", err);
      alert(`❌ Syllabus upload error: ${err.message}`);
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
    setMsg(`✅ Enrolled ${st?.name || "Student"} into ${enrollModalSubject?.code || "subject"}!`);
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
              📥 Import Class List
            </button>
            <SchoolYearFilter
              selectedYearId={selectedSyId}
              onChange={handleSchoolYearChange}
              showManageButton={false}
            />
          </div>
        </div>

        {msg && <div className="alert al-ok" style={{ marginBottom: 16 }}>✅ {msg}</div>}

        {mySubjects.length === 0 ? (
          <div className="card">
            <div className="card-b" style={{ padding: "48px 24px", textAlign: "center" }}>
              <div style={{ fontSize: "3rem", marginBottom: 12 }}>📚</div>
              <h3 style={{ color: "#003366", marginBottom: 8, fontSize: "1.25rem" }}>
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
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {mySubjects.map((sub) => {
              const enrolled = DB.enrollments.filter((e) => String(e.subjectId) === String(sub.id));
              const topicCount = DB.topics.filter((t) => String(t.subjectId) === String(sub.id)).length;
              return (
                <div key={sub.id} className="card">
                  <div className="card-b">
                    <div className="fb gap16" style={{ flexWrap: "wrap" }}>
                      <div>
                        <div className="fac gap8 mb8">
                          <span className="badge b-blue" style={{ fontSize: "0.85rem", fontWeight: 800 }}>
                            {sub.code}
                          </span>
                          {sub.name && sub.name !== sub.code && (
                            <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#0f172a" }}>
                              {sub.name}
                            </h3>
                          )}
                          <span className="badge b-purple" style={{ fontSize: "0.72rem" }}>
                            {currentSY.schoolYearName}
                          </span>
                        </div>
                        {sub.description && <p className="ts tl mb12">{sub.description}</p>}
                        <div className="fac gap16 txs tm mb10">
                          <span>🎓 <strong>{enrolled.length}</strong> student(s)</span>
                          <span>🔬 <strong>{topicCount}</strong> lab topic(s)</span>
                          <span>📄 <strong>{sub.credit || "3 Units"}</strong></span>
                        </div>

                        {sub.learningOutcomes && sub.learningOutcomes.length > 0 && (
                          <div
                            style={{
                              padding: "8px 12px",
                              background: "rgba(30, 58, 138, 0.03)",
                              borderRadius: 6,
                              border: "1px solid rgba(30, 58, 138, 0.08)",
                            }}
                          >
                            <div className="fac gap8 mb4">
                              <span className="badge b-purple" style={{ fontSize: ".7rem" }}>
                                🎯 {sub.learningOutcomes.length} Course Outcomes (COs)
                              </span>
                              <span className="badge b-blue" style={{ fontSize: ".7rem" }}>
                                🔬 {sub.learningObjectives.length} Learning Objectives (LOs)
                              </span>
                            </div>
                            <div style={{ fontSize: ".76rem", color: "var(--t2)", lineHeight: 1.4 }}>
                              {sub.learningOutcomes.slice(0, 2).map((co, i) => (
                                <div key={i} style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                                  • {co}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Syllabus Status Section */}
                        <div
                          style={{
                            marginTop: 12,
                            padding: "10px 14px",
                            background: sub.confirmedSyllabus ? "rgba(16, 185, 129, 0.05)" : "rgba(245, 158, 11, 0.07)",
                            borderRadius: 8,
                            border: sub.confirmedSyllabus ? "1px solid rgba(16, 185, 129, 0.2)" : "1px solid rgba(245, 158, 11, 0.25)",
                          }}
                        >
                          <div className="fb gap12" style={{ alignItems: "center", flexWrap: "wrap" }}>
                            <div>
                              <div className="fac gap8">
                                {sub.confirmedSyllabus ? (
                                  <span className="badge b-green" style={{ fontWeight: 700 }}>
                                    ✅ Confirmed Syllabus v{sub.confirmedSyllabus.version || 1}
                                  </span>
                                ) : (
                                  <span className="badge b-amber" style={{ fontWeight: 700, color: "#B45309", background: "#FEF3C7" }}>
                                    ⚠️ Needs syllabus review / import
                                  </span>
                                )}
                                {sub.confirmedSyllabus?.weekBlocks && (
                                  <span className="txs tm">
                                    {sub.confirmedSyllabus.weekBlocks.length} Week Blocks • {sub.confirmedSyllabus.courseOutcomes?.length || 0} Course Outcomes
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="fac gap8">
                              {sub.confirmedSyllabus ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => handleReviewExisting(sub)}
                                  >
                                    🔍 Review Syllabus
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => handleUploadClick(sub)}
                                    disabled={uploading && targetUploadSubject?.id === sub.id}
                                  >
                                    {uploading && targetUploadSubject?.id === sub.id ? "⏳ Parsing..." : "🔄 Re-upload"}
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleUploadClick(sub)}
                                  disabled={uploading && targetUploadSubject?.id === sub.id}
                                >
                                  {uploading && targetUploadSubject?.id === sub.id ? "⏳ Parsing..." : "📄 Upload Syllabus (PDF/DOCX)"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Fast navigation buttons */}
                      <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => setPage ? setPage("topics") : router?.navigate(ROUTES.INSTRUCTOR.TOPICS)}
                        >
                          Manage Lab Topics →
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => setPage ? setPage("manuals") : router?.navigate(ROUTES.INSTRUCTOR.MANUALS)}
                        >
                          Lab Manuals
                        </button>
                      </div>
                    </div>

                    <div className="sep" style={{ margin: "14px 0" }} />

                    {/* Access code bar */}
                    <div className="fb gap16" style={{ flexWrap: "wrap", alignItems: "center" }}>
                      <div>
                        <div className="txs fw7 tm mb6" style={{ textTransform: "uppercase", letterSpacing: ".05em" }}>
                          Student Enrollment Access Code
                        </div>
                        <div className="fac gap8">
                          <span className="code-pill">{sub.accessCode}</span>
                          <button className="copy-ic" onClick={() => copyCode(sub)}>
                            {copiedId === sub.id ? "✓ Copied" : "Copy Code"}
                          </button>
                        </div>
                        <div className="fhint">
                          Students enter this access code in their portal to self-enroll into this subject for {currentSY.schoolYearName}.
                        </div>
                      </div>
                      <button className="btn btn-outline btn-sm" onClick={() => setRegenConfirm(sub)}>
                        🔄 Regenerate Code
                      </button>
                    </div>

                    {/* Enrolled Students section */}
                    <div style={{ marginTop: 14 }}>
                      <div className="fb" style={{ alignItems: "center", marginBottom: 8 }}>
                        <div className="txs" style={{ fontWeight: 700, color: "var(--t3)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                          Enrolled Students ({enrolled.length})
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ fontSize: "0.76rem", padding: "3px 10px" }}
                          onClick={() => {
                            setEnrollModalSubject(sub);
                            setStudentSearch("");
                            setSelectedStudentId("");
                          }}
                        >
                          + Add / Enroll Student
                        </button>
                      </div>

                      {enrolled.length === 0 ? (
                        <div className="txs tm" style={{ fontStyle: "italic", padding: "4px 0" }}>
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
                                  👤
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
                                  onClick={() => handleRemoveStudent(sub, en.studentId)}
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
            })}
          </div>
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
                  ✕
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
