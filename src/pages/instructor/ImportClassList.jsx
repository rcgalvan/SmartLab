import { useState, useRef, useEffect } from "react";
import {
  DB,
  getActiveSchoolYear,
  getActiveSemester,
  getFacultyAssignments,
  getFacultySubjects,
  createStudentBatch,
  recordFailedClassListImport,
} from "../../dataLayer";
import AppIcon from "../../components/common/AppIcon";
import { extractYearAndSemester } from "../../utils/curriculumUtils";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import Spinner from "../../components/common/Spinner";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import {
  downloadClassListTemplate,
  parseClassListFile,
  validateClassListRecords,
  exportCredentialsSheet,
  getSchoolYearPrefix,
} from "../../utils/classListHelper";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function ImportClassList({ user, setPage, sidebar }) {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const currentSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();

  // Build faculty assignment options strictly from Admin's assignments for the active term
  const rawAssignments = getFacultyAssignments(user?.id || user?.uid, currentSY.id, activeSemester);
  const mySubjects = getFacultySubjects(user?.id || user?.uid, currentSY.id);
  const assignmentOptions =
    rawAssignments.length > 0
      ? rawAssignments.map((a) => {
          const sub = (DB.subjects || []).find((s) => String(s.id) === String(a.subjectId)) || {};
          return {
            key: a.id || `${a.subjectId}_${a.section || "Default"}`,
            subjectId: a.subjectId,
            subjectCode: a.subjectCode || sub.code || "",
            subjectName: a.subjectName || sub.name || sub.title || "",
            section: a.section || "Default",
            semester: activeSemester,
            schoolYearId: currentSY.id,
            subject: sub,
          };
        })
      : mySubjects.map((s) => ({
          key: `legacy_${s.id}`,
          subjectId: s.id,
          subjectCode: s.code,
          subjectName: s.name || s.title,
          section: (Array.isArray(s.sections) && s.sections[0]) || "Default",
          semester: activeSemester,
          schoolYearId: currentSY.id,
          subject: s,
        }));

  // Form State — locked to chosen Admin assignment and Super Admin active term
  const [selectedAssignmentKey, setSelectedAssignmentKey] = useState(
    () => assignmentOptions[0]?.key || ""
  );
  const chosenAssignment =
    assignmentOptions.find((a) => a.key === selectedAssignmentKey) || assignmentOptions[0] || null;

  const selectedSubjectId = chosenAssignment?.subjectId || "";
  const selectedSubject = chosenAssignment?.subject || {
    id: chosenAssignment?.subjectId,
    code: chosenAssignment?.subjectCode,
    name: chosenAssignment?.subjectName,
  };
  const semester = activeSemester;
  const section = chosenAssignment?.section || "";

  // File & Parsing State
  const [selectedFile, setSelectedFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parsedRows, setParsedRows] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [parseError, setParseError] = useState("");

  // Processing & Results State
  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState(null);
  const [revealedPasswords, setRevealedPasswords] = useState({});

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
    } else if (router?.navigate) {
      if (target === "dashboard") router.navigate(ROUTES.INSTRUCTOR.DASHBOARD);
      else if (target === "subjects") router.navigate(ROUTES.INSTRUCTOR.SUBJECTS);
      else if (target === "topics") router.navigate(ROUTES.INSTRUCTOR.TOPICS);
      else if (target === "manuals" || (target && target.startsWith("manual:"))) router.navigate(ROUTES.INSTRUCTOR.MANUALS);
      else if (target === "import-classlist") router.navigate(ROUTES.INSTRUCTOR.IMPORT_CLASS_LIST);
      else if (target === "import-history") router.navigate(ROUTES.INSTRUCTOR.IMPORT_HISTORY);
      else if (target === "students") router.navigate(ROUTES.INSTRUCTOR.STUDENTS);
      else if (target === "submissions") router.navigate(ROUTES.INSTRUCTOR.SUBMISSIONS);
      else if (target === "logout") router.navigate(ROUTES.LOGIN);
    }
  };

  const handleFileChange = async (file) => {
    if (!file) return;
    setParseError("");
    setSelectedFile(file);
    setParsing(true);
    setParsedRows(null);
    setValidationResult(null);
    setImportResults(null);

    try {
      const records = await parseClassListFile(file);
      setParsedRows(records);

      // Validate against current DB users with school year constraint
      const validation = validateClassListRecords(records, DB.users || [], selectedSubject, currentSY);
      setValidationResult(validation);
    } catch (err) {
      const errMsg = err.message || "Failed to process the uploaded file.";
      setParseError(errMsg);
      const { yearLevel } = extractYearAndSemester(selectedSubject || {});
      await recordFailedClassListImport(
        {
          subjectId: selectedSubject?.id || selectedSubjectId,
          subjectCode: selectedSubject?.code || "N/A",
          subjectName: selectedSubject?.name || selectedSubject?.title || "Subject",
          yearLevel,
          instructorId: user?.id || user?.uid,
          instructorName: user?.name || user?.fullName || "Instructor",
          schoolYearId: currentSY?.id,
          schoolYearName: currentSY?.schoolYearName,
          semester,
          section,
          fileName: file?.name || "class_list.xlsx",
          totalRecords: 0,
        },
        errMsg
      );
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleConfirmImport = async () => {
    if (!selectedSubject?.id) {
      setParseError("You can only import class lists for subjects assigned to you.");
      return;
    }
    if (!validationResult || !validationResult.previewRows) return;
    const validRecords = validationResult.previewRows.filter(
      (r) => r.status === "valid_new" || r.status === "valid_existing"
    );

    const { yearLevel } = extractYearAndSemester(selectedSubject || {});
    const meta = {
      subjectId: selectedSubject.id || selectedSubjectId,
      subjectCode: selectedSubject.code || "IT Elective",
      subjectName: selectedSubject.name || selectedSubject.title || "Subject",
      yearLevel,
      instructorId: user.id || user.uid,
      instructorName: user.name || user.fullName,
      schoolYearId: currentSY.id,
      schoolYearName: currentSY.schoolYearName,
      semester,
      section,
      fileName: selectedFile?.name || "class_list.xlsx",
      department: selectedSubject.department || "CICT",
      totalRecords: validationResult.previewRows.length,
    };

    if (validRecords.length === 0) {
      const errMsg = "No valid student records found to import.";
      setParseError(errMsg);
      await recordFailedClassListImport(meta, errMsg);
      return;
    }

    setImporting(true);
    try {
      const res = await createStudentBatch(validRecords, meta);
      setImportResults(res);
    } catch (err) {
      const errMsg = "Import failed: " + (err.message || "Unknown error");
      setParseError(errMsg);
      await recordFailedClassListImport(meta, errMsg);
    } finally {
      setImporting(false);
    }
  };

  const togglePasswordVisibility = (studentId) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  };

  const handleDownloadCredentials = () => {
    if (!importResults || !importResults.results) return;
    exportCredentialsSheet(importResults.results, {
      subjectCode: selectedSubject.code,
      section,
    });
  };

  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="import-classlist" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.INSTRUCTOR.DASHBOARD} onBack={() => handleNav("dashboard")} />

        <div className="ph" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1>Import Class List </h1>
              <p>Upload your official student class list (.xlsx or .csv) for <strong>{currentSY.schoolYearName}</strong> to automatically generate accounts and enroll students.</p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <SchoolYearFilter />
              <button
                className="btn btn-outline btn-sm"
                onClick={() => downloadClassListTemplate("xlsx")}
                style={{ background: "#ffffff", borderColor: "#0066cc", color: "#0066cc", fontWeight: 700 }}
              >
                Download Excel Template (.xlsx)
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => downloadClassListTemplate("csv")}
                style={{ color: "#475569" }}
              >
                CSV Template
              </button>
            </div>
          </div>
        </div>

        {/* Empty State if Faculty has no Admin assignment */}
        {!importResults && assignmentOptions.length === 0 ? (
          <div className="card">
            <div className="card-b">
              <div className="empty">
                <div className="ei"><AppIcon name="subjects" size={40} strokeWidth={1.6} /></div>
                <h3>No Subject &amp; Section Assigned</h3>
                <p>
                  You currently have no subject or section assignments for <strong>SY {currentSY.schoolYearName}, {activeSemester}</strong>. Please ask your Admin / Program Chair to assign your subject and section before importing a class list.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 1: IMPORT CONFIGURATION */}
        {!importResults && assignmentOptions.length > 0 && (
          <div className="card mb24">
            <div className="card-h">
              <h3>1. Assigned Subject &amp; Class Details</h3>
              <span className="badge b-blue">Locked to Admin Assignment</span>
            </div>
            <div className="card-b">
              <div className="fg mb16">
                <label className="fl">Select Your Assigned Subject &amp; Section *</label>
                <select
                  className="fc"
                  value={chosenAssignment?.key || ""}
                  onChange={(e) => setSelectedAssignmentKey(e.target.value)}
                >
                  {assignmentOptions.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.subjectCode} — {a.subjectName} (Section: {a.section})
                    </option>
                  ))}
                </select>
              </div>

              <div className="g2">
                <div className="fg">
                  <label className="fl">Subject (Locked)</label>
                  <input
                    className="fc"
                    value={`${chosenAssignment?.subjectCode || ""} — ${chosenAssignment?.subjectName || ""}`}
                    readOnly
                    disabled
                  />
                </div>

                <div className="fg">
                  <label className="fl">Class Section (Locked)</label>
                  <input
                    className="fc"
                    value={section}
                    readOnly
                    disabled
                  />
                </div>

                <div className="fg">
                  <label className="fl">Academic Year (Locked)</label>
                  <input
                    className="fc"
                    value={`SY ${currentSY.schoolYearName}`}
                    readOnly
                    disabled
                  />
                </div>

                <div className="fg">
                  <label className="fl">Semester (Locked)</label>
                  <input
                    className="fc"
                    value={semester}
                    readOnly
                    disabled
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: FILE UPLOAD ZONE */}
        {!importResults && assignmentOptions.length > 0 && (
          <div className="card mb24">
            <div className="card-h">
              <h3 style={{ margin: 0 }}>2. Select Class List File (.xlsx or .csv)</h3>
            </div>
            <div className="card-b">
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: "2px dashed #94a3b8",
                  borderRadius: 12,
                  padding: "36px 20px",
                  textAlign: "center",
                  cursor: "pointer",
                  background: selectedFile ? "#f0fdf4" : "#f8fafc",
                  transition: "all 0.2s ease",
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  style={{ display: "none" }}
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
                <div style={{ fontSize: 40, marginBottom: 12 }}>
                  {selectedFile ? "" : ""}
                </div>
                <div style={{ fontSize: "1.05rem", fontWeight: 700, color: "#1e293b", marginBottom: 6 }}>
                  {selectedFile ? selectedFile.name : "Drag & drop your class list here, or click to browse"}
                </div>
                <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748b" }}>
                  Supports Microsoft Excel (.xlsx, .xls) and Comma-Separated Values (.csv).
                </p>
                {selectedFile && (
                  <div style={{ marginTop: 12 }}>
                    <span className="badge b-green">
                      File loaded ({(selectedFile.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                )}
              </div>

              {parseError && (
                <div className="alert al-err mt16" style={{ fontSize: "0.86rem" }}>
                  {parseError}
                </div>
              )}

              {parsing && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "center", padding: 20 }}>
                  <Spinner size={20} />
                  <span style={{ fontSize: "0.88rem", fontWeight: 600, color: "#475569" }}>
                    Reading and validating class list records...
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PREVIEW & VALIDATION TABLE */}
        {!importResults && validationResult && (
          <div className="card mb24">
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h3 style={{ margin: 0 }}>3. Records Validation Preview</h3>
                <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "#64748b" }}>
                  Review parsed students below before generating accounts.
                </p>
              </div>

              {/* Summary Stats Badges */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="badge b-gray" style={{ fontSize: "0.78rem" }}>
                  Total: {validationResult.stats.total}
                </span>
                <span className="badge b-green" style={{ fontSize: "0.78rem" }}>
                  New Accounts: {validationResult.stats.validNew}
                </span>
                <span className="badge b-blue" style={{ fontSize: "0.78rem" }}>
                  ℹ️ Existing to Enroll: {validationResult.stats.validExisting}
                </span>
                {validationResult.stats.invalid > 0 && (
                  <span className="badge b-red" style={{ fontSize: "0.78rem" }}>
                    Invalid: {validationResult.stats.invalid}
                  </span>
                )}
              </div>
            </div>

            <div className="card-b" style={{ padding: 0 }}>
              {validationResult.stats.invalid > 0 && (
                <div className="alert al-err" style={{ margin: "16px 20px 10px", fontSize: "0.85rem", lineHeight: 1.5 }}>
                  <strong>{validationResult.stats.invalid} record(s) flagged with invalid or duplicate Student IDs.</strong><br />
                  Student IDs must follow format <code>YY-XXXX-XXX</code> (e.g. <code>{getSchoolYearPrefix(currentSY)}-1435-708</code> for {currentSY.schoolYearName}), be provided in the import file, and be globally unique. Invalid records are rejected and will not be imported.
                </div>
              )}
              <div className="tbl-wrap" style={{ maxHeight: 420 }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 50 }}>#</th>
                      <th>Student ID</th>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Course</th>
                      <th>Year</th>
                      <th>Section</th>
                      <th>Validation Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validationResult.previewRows.map((r, i) => (
                      <tr key={i} style={{ background: r.status === "invalid" ? "#fff1f2" : undefined }}>
                        <td style={{ color: "#94a3b8", fontSize: "0.78rem" }}>{r.rowNumber}</td>
                        <td>
                          <strong>{r.studentId || "—"}</strong>
                        </td>
                        <td className="fw7">{r.fullName || "—"}</td>
                        <td style={{ fontSize: "0.82rem", color: "#475569" }}>
                          {r.email || <span style={{ color: "#94a3b8" }}>Auto-generated</span>}
                        </td>
                        <td>{r.course || "—"}</td>
                        <td>{r.yearLevel || "—"}</td>
                        <td><span className="badge b-purple">{r.section || section}</span></td>
                        <td>
                          <span className={"badge " + r.statusBadge} style={{ fontSize: "0.72rem" }}>
                            {r.statusLabel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-b" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc", borderTop: "1px solid #e2e8f0" }}>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setSelectedFile(null);
                  setParsedRows(null);
                  setValidationResult(null);
                }}
              >
                Cancel & Clear
              </button>

              <button
                className="btn btn-primary"
                onClick={handleConfirmImport}
                disabled={importing || (validationResult.stats.validNew + validationResult.stats.validExisting === 0)}
                style={{
                  padding: "10px 24px",
                  fontWeight: 700,
                  borderRadius: 8,
                  background: "#0066cc",
                  borderColor: "#0066cc",
                }}
              >
                {importing ? (
                  <span className="fac gap8">
                    <Spinner size={16} /> Generating Accounts & Enrolling...
                  </span>
                ) : (
                  `Confirm & Import (${validationResult.stats.validNew + validationResult.stats.validExisting} Students) →`
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: IMPORT RESULTS & CREDENTIAL REPORT */}
        {importResults && (
          <div className="card fade-in mb28">
            <div
              style={{
                background: "linear-gradient(135deg, #059669 0%, #065f46 100%)",
                color: "#ffffff",
                padding: "24px 28px",
                borderRadius: "14px 14px 0 0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <div style={{ fontSize: "0.78rem", fontWeight: 800, textTransform: "uppercase", color: "#6ee7b7", letterSpacing: "0.08em" }}>
                    Import Completed Successfully
                  </div>
                  <h2 style={{ margin: "4px 0 0", fontSize: "1.45rem", color: "#ffffff", fontWeight: 800 }}>
                    Class List Import Summary
                  </h2>
                  <p style={{ margin: "6px 0 0", fontSize: "0.86rem", color: "#d1fae5" }}>
                    Subject: <strong>{selectedSubject.code}</strong> | Section: <strong>{section}</strong> | Term: <strong>{semester} ({currentSY.schoolYearName})</strong>
                  </p>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={handleDownloadCredentials}
                  style={{
                    background: "#ffffff",
                    color: "#065f46",
                    borderColor: "#ffffff",
                    fontWeight: 800,
                    padding: "10px 20px",
                    borderRadius: 999,
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  }}
                >
                  Download Credential Sheet (.xlsx)
                </button>
              </div>
            </div>

            {/* Metric counters */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, padding: "20px 24px", background: "#f0fdf4", borderBottom: "1px solid #dcfce7" }}>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>Total Processed</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#14532d" }}>{importResults.summary.total}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>New Accounts Created</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#059669" }}>{importResults.summary.createdCount}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>Existing Enrolled</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#2563eb" }}>{importResults.summary.enrolledExistingCount}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>Skipped / Invalid</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#dc2626" }}>{importResults.summary.skippedCount}</div>
              </div>
            </div>

            {/* Generated Credentials Table */}
            <div className="card-b" style={{ padding: 0 }}>
              <div style={{ padding: "16px 24px", background: "#fffbeb", borderBottom: "1px solid #fef3c7" }}>
                <span style={{ fontSize: "0.85rem", color: "#92400e", fontWeight: 600 }}>
                  <strong>Important Security Notice:</strong> Temporary passwords are displayed below in this one-time view for immediate handout or distribution. Passwords are saved in hashed form only and students are required to set a new password on their first login.
                </span>
              </div>

              <div className="tbl-wrap" style={{ maxHeight: 460 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Full Name</th>
                      <th>Login Email / Username</th>
                      <th>Temporary Password</th>
                      <th>Account Status</th>
                      <th>First Login Requirement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importResults.results.map((r, i) => (
                      <tr key={i}>
                        <td><strong>{r.studentId}</strong></td>
                        <td className="fw7">{r.name}</td>
                        <td style={{ fontSize: "0.82rem", color: "#475569" }}>{r.email}</td>
                        <td>
                          {r.isNew ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span className="code-pill" style={{ fontFamily: "monospace", fontSize: "0.88rem", fontWeight: 700, letterSpacing: "0.05em" }}>
                                {revealedPasswords[r.studentId] ? r.tempPassword : "••••••••••••"}
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => togglePasswordVisibility(r.studentId)}
                                title="Toggle visibility"
                              >
                                {revealedPasswords[r.studentId] ? "Hide" : "Show"}
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: "0.8rem", color: "#64748b", fontStyle: "italic" }}>
                              Existing password preserved
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={"badge " + (r.isNew ? "b-green" : "b-blue")} style={{ fontSize: "0.72rem" }}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          {r.isNew ? (
                            <span className="badge b-amber" style={{ fontSize: "0.72rem" }}>
                              Must Change on 1st Login
                            </span>
                          ) : (
                            <span className="badge b-gray" style={{ fontSize: "0.72rem" }}>
                              Active Account
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-b" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc", borderTop: "1px solid #e2e8f0" }}>
              <button
                className="btn btn-outline"
                onClick={() => {
                  setImportResults(null);
                  setSelectedFile(null);
                  setParsedRows(null);
                  setValidationResult(null);
                }}
              >
                + Import Another Class List
              </button>

              <button
                className="btn btn-primary"
                onClick={() => handleNav("dashboard")}
              >
                Return to Instructor Dashboard →
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
