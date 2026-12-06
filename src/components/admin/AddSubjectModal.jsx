import { useState, useEffect, useMemo } from "react";
import { Plus, X, AlertTriangle, Sparkles, Check } from "lucide-react";
import {
  DB,
  getSchoolYears,
  getActiveSchoolYear,
  addSubject,
  getSelectableFaculty,
} from "../../dataLayer";
import {
  YEAR_LEVELS,
  SEMESTERS,
  getValidPrerequisiteOptions,
  detectSuggestedPrerequisites,
  validatePrerequisites,
  normalizeCode,
  formatCreditString,
} from "../../utils/curriculumUtils";

/**
 * AddSubjectModal
 *
 * Allows Dean/Program Chair (Admin) to add a subject to the Firestore curriculum
 * with exact Year Level, Semester, Lecture/Lab Units, validated Prerequisite dropdowns,
 * duplicate prevention, and optional immediate Faculty Assignment.
 */
export default function AddSubjectModal({
  open,
  onClose,
  onAdded,
  defaultSchoolYearId,
  user,
}) {
  const activeSY = getActiveSchoolYear();
  const schoolYears = getSchoolYears();
  const instructors = getSelectableFaculty();
  const allSubjects = DB.subjects || [];

  const [form, setForm] = useState({
    code: "",
    name: "",
    description: "",
    yearLevel: "1st Year",
    semester: "1st Semester",
    lecUnits: 2,
    labUnits: 1,
    prerequisites: [],
    sections: [],
    accessCode: "",
    facultyId: "",
    schoolYearId: activeSY?.id || (schoolYears[0]?.id ?? ""),
  });

  const [sectionInput, setSectionInput] = useState("");
  const [prereqPick, setPrereqPick] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError("");
      setPrereqPick("");
      const initialSyId = defaultSchoolYearId || activeSY?.id || (schoolYears[0]?.id ?? "");
      setForm({
        code: "",
        name: "",
        description: "",
        yearLevel: "1st Year",
        semester: "1st Semester",
        lecUnits: 2,
        labUnits: 1,
        prerequisites: [],
        sections: [],
        accessCode: "",
        facultyId: "",
        schoolYearId: activeSY?.id || (schoolYears[0]?.id ?? ""),
      });
      setSectionInput("");
    }
  }, [open, defaultSchoolYearId]);

  const { earlierSubjects, validStandings } = useMemo(
    () => getValidPrerequisiteOptions(form.yearLevel, form.semester, form.code, allSubjects),
    [form.yearLevel, form.semester, form.code, allSubjects]
  );

  // Automatic prerequisite detection when code or term changes
  const suggestedPrereqs = useMemo(
    () => detectSuggestedPrerequisites(form.code, form.yearLevel, form.semester, allSubjects),
    [form.code, form.yearLevel, form.semester, allSubjects]
  );

  if (!open) return null;

  const totalUnits = (Number(form.lecUnits) || 0) + (Number(form.labUnits) || 0);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddPrereq = (val) => {
    if (!val) return;
    setForm((prev) => {
      if (prev.prerequisites.includes(val)) return prev;
      return { ...prev, prerequisites: [...prev.prerequisites, val] };
    });
    setPrereqPick("");
  };

  const handleRemovePrereq = (val) => {
    setForm((prev) => ({
      ...prev,
      prerequisites: prev.prerequisites.filter((p) => p !== val),
    }));
  };

  const handleApplySuggested = () => {
    if (suggestedPrereqs.length === 0) return;
    setForm((prev) => ({
      ...prev,
      prerequisites: Array.from(new Set([...prev.prerequisites, ...suggestedPrereqs])),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanCode = form.code.trim();
    const cleanName = form.name.trim();
    if (!cleanCode) {
      setError("Please enter a course code (e.g. CITE1004).");
      return;
    }
    if (!cleanName) {
      setError("Please enter the descriptive title.");
      return;
    }

    // Duplicate check
    const normNew = normalizeCode(cleanCode);
    const existing = allSubjects.find(
      (s) =>
        normalizeCode(s.code || s.courseCode) === normNew &&
        (!s.schoolYearId || String(s.schoolYearId) === String(form.schoolYearId))
    );
    if (existing) {
      setError(`Duplicate course code: "${cleanCode}" already exists (${existing.name}).`);
      return;
    }

    // Prerequisite validation
    const prereqErr = validatePrerequisites(
      cleanCode,
      form.yearLevel,
      form.semester,
      form.prerequisites,
      allSubjects
    );
    if (prereqErr) {
      setError(prereqErr);
      return;
    }

    setLoading(true);
    try {
      const result = addSubject({
        code: cleanCode,
        courseCode: cleanCode,
        name: cleanName,
        description: form.description,
        lecUnits: Number(form.lecUnits) || 0,
        labUnits: Number(form.labUnits) || 0,
        totalUnits,
        credit: formatCreditString(form.lecUnits, form.labUnits),
        prerequisites: form.prerequisites,
        prerequisite: form.prerequisites.length > 0 ? form.prerequisites.join("; ") : "None",
        yearLevel: form.yearLevel,
        semester: form.semester,
        yearSemester: `${form.yearLevel}, ${form.semester}`,
        sections: form.sections,
        accessCode: form.accessCode,
        facultyId: form.facultyId || null,
        schoolYearId: activeSY?.id || form.schoolYearId,
        adminId: user?.id || "admin",
      });

      if (onAdded) onAdded(result);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to create subject.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 640, width: "95%", borderRadius: 12, overflow: "hidden" }}
      >
        <div
          className="modal-h"
          style={{
            background: "#10213F",
            color: "#ffffff",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "#ffffff", display: "flex", alignItems: "center", gap: 8 }}>
              <Plus size={18} strokeWidth={2.2} aria-hidden="true" /> Add Subject to Curriculum
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#cbd5e1" }}>
              Save a new curriculum subject to Firestore with unit breakdown, prerequisites, and faculty assignment.
            </p>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            style={{ color: "#ffffff", fontSize: "1.2rem", padding: "4px 8px" }}
            aria-label="Close modal"
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-b" style={{ padding: "20px 24px" }}>
            {error && (
              <div className="alert al-err" style={{ marginBottom: 16 }}>
                <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" /> {error}
              </div>
            )}

            {/* Course Code & Descriptive Title */}
            <div style={{ display: "grid", gridTemplateColumns: "0.7fr 1.3fr", gap: 14 }}>
              <div className="fg">
                <label className="fl">
                  Course Code <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  className="fc"
                  placeholder="e.g. CITE1004"
                  value={form.code}
                  onChange={(e) => handleChange("code", e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="fg">
                <label className="fl">
                  Descriptive Title <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  className="fc"
                  placeholder="e.g. Introduction to Computing"
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Year Level, Semester, Academic School Year */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div className="fg">
                <label className="fl">Year Level</label>
                <select
                  className="fc"
                  value={form.yearLevel}
                  onChange={(e) => handleChange("yearLevel", e.target.value)}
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
                  value={form.semester}
                  onChange={(e) => handleChange("semester", e.target.value)}
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>{sem}</option>
                  ))}
                </select>
              </div>

              <div className="fg">
                <label className="fl">Academic Year (Locked)</label>
                <input
                  className="fc"
                  value={`SY ${activeSY?.schoolYearName || "2026–2027"}`}
                  readOnly
                  disabled
                  style={{ background: "#f1f5f9", color: "#334155", fontWeight: 600 }}
                />
              </div>
            </div>

            {/* Units: LEC, LAB, TOTAL */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div className="fg">
                <label className="fl">Lecture Units (LEC)</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  className="fc"
                  value={form.lecUnits}
                  onChange={(e) => handleChange("lecUnits", Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div className="fg">
                <label className="fl">Laboratory Units (LAB)</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  className="fc"
                  value={form.labUnits}
                  onChange={(e) => handleChange("labUnits", Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div className="fg">
                <label className="fl">Total Units</label>
                <input
                  className="fc"
                  value={totalUnits}
                  readOnly
                  style={{ background: "#f1f5f9", fontWeight: 800, color: "#10213F" }}
                />
              </div>
            </div>

            {/* Prerequisites Dropdown + Validation */}
            <div className="fg">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <label className="fl" style={{ margin: 0 }}>Prerequisites (Earlier Terms Only)</label>
                {suggestedPrereqs.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleApplySuggested}
                    style={{ fontSize: "0.75rem", color: "#2D5F9F", fontWeight: 700, padding: "2px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    <Sparkles size={13} strokeWidth={2} aria-hidden="true" /> Auto-Detect: {suggestedPrereqs.join(", ")}
                  </button>
                )}
              </div>
              <select
                className="fc"
                value={prereqPick}
                onChange={(e) => handleAddPrereq(e.target.value)}
              >
                <option value="">-- Select Prerequisite Subject or Standing --</option>
                <optgroup label="Earlier Term Subjects">
                  {earlierSubjects.map((s) => (
                    <option key={s.id} value={s.code}>
                      {s.code} — {s.name} ({s.yearLevel}, {s.semester})
                    </option>
                  ))}
                </optgroup>
                {validStandings.length > 0 && (
                  <optgroup label="Academic Standing">
                    {validStandings.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </optgroup>
                )}
              </select>

              {form.prerequisites.length > 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {form.prerequisites.map((p) => (
                    <span
                      key={p}
                      className="badge b-blue"
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px" }}
                    >
                      {p}
                      <button
                        type="button"
                        onClick={() => handleRemovePrereq(p)}
                        style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontWeight: 800, padding: 0, display: "inline-flex", alignItems: "center" }}
                        aria-label={`Remove ${p}`}
                      >
                        <X size={12} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="fhint">No prerequisites selected (None).</div>
              )}
            </div>

            {/* Assign Faculty & Access Code */}
            <div style={{ display: "grid", gridTemplateColumns: "1.3fr 0.7fr", gap: 12 }}>
              <div className="fg">
                <label className="fl">Assigned Faculty Member (Optional)</label>
                <select
                  className="fc"
                  value={form.facultyId}
                  onChange={(e) => handleChange("facultyId", e.target.value)}
                >
                  <option value="">-- Leave Unassigned (Assign Later) --</option>
                  {instructors.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name || inst.fullName} — {inst.employmentType || "Faculty"} {inst.hasAccount ? `(${inst.email})` : "(Directory)"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fg">
                <label className="fl">Student Access Code</label>
                <input
                  className="fc"
                  placeholder="Auto from Course Code"
                  value={form.accessCode}
                  onChange={(e) => handleChange("accessCode", e.target.value)}
                />
              </div>
            </div>

            {/* Sections (Unassigned Faculty by default) */}
            <div className="fg">
              <label className="fl">Sections (Optional — Faculty starts unassigned)</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="fc"
                  placeholder="e.g. IT3A, IT3B, IT3C"
                  value={sectionInput}
                  onChange={(e) => setSectionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const val = sectionInput.trim();
                      if (val && !form.sections.some((s) => s.toLowerCase() === val.toLowerCase())) {
                        handleChange("sections", [...form.sections, val]);
                      }
                      setSectionInput("");
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const val = sectionInput.trim();
                    if (val && !form.sections.some((s) => s.toLowerCase() === val.toLowerCase())) {
                      handleChange("sections", [...form.sections, val]);
                    }
                    setSectionInput("");
                  }}
                >
                  Add Section
                </button>
              </div>
              {form.sections.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {form.sections.map((sec) => (
                    <span key={sec} className="badge b-purple" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {sec}
                      <button
                        type="button"
                        onClick={() => handleChange("sections", form.sections.filter((s) => s !== sec))}
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "inherit", fontWeight: 700 }}
                        aria-label={`Remove section ${sec}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="modal-f"
            style={{
              padding: "14px 24px",
              background: "#f8fafc",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
            }}
          >
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{
                background: "#2D5F9F",
                borderColor: "#2D5F9F",
                fontWeight: 700,
                padding: "8px 20px",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Check size={15} strokeWidth={2.2} aria-hidden="true" />
              {loading ? "Saving..." : "Save Curriculum Subject"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
