import { useState, useEffect } from "react";
import {
  DB,
  getSchoolYears,
  getActiveSchoolYear,
  addSubject,
} from "../../dataLayer";

/**
 * AddSubjectModal
 * 
 * Allows Administrators to create a new subject in the curriculum catalog
 * and immediately assign it to a faculty member for a selected academic school year.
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
  const instructors = (DB.users || []).filter((u) => u.role === "instructor");

  const [form, setForm] = useState({
    code: "",
    courseCode: "",
    name: "",
    description: "",
    credit: "2 units lec, 1 unit lab",
    prerequisite: "None",
    yearSemester: "3rd Year, 1st Semester",
    accessCode: "",
    facultyId: "",
    schoolYearId: defaultSchoolYearId || activeSY?.id || (schoolYears[0]?.id ?? ""),
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError("");
      const initialSyId = defaultSchoolYearId || activeSY?.id || (schoolYears[0]?.id ?? "");
      setForm({
        code: "",
        courseCode: "",
        name: "",
        description: "",
        credit: "2 units lec, 1 unit lab",
        prerequisite: "None",
        yearSemester: "3rd Year, 1st Semester",
        accessCode: "",
        facultyId: "",
        schoolYearId: initialSyId,
      });
    }
  }, [open, defaultSchoolYearId]);

  if (!open) return null;

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Auto-fill course code if user types subject code like INTE1028
      if (field === "code" && !prev.courseCode) {
        const match = value.match(/[A-Z]{4}\d{4}/i);
        if (match) next.courseCode = match[0].toUpperCase();
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.code.trim()) {
      setError("Please enter a subject code (e.g. IT Elective 5 or INTE2001).");
      return;
    }
    if (!form.name.trim()) {
      setError("Please enter the complete subject title (e.g. Cloud Computing & Virtualization).");
      return;
    }

    // Check duplicate code
    const existing = (DB.subjects || []).find(
      (s) => s.code.trim().toUpperCase() === form.code.trim().toUpperCase()
    );
    if (existing) {
      setError(`A subject with code "${form.code.trim()}" already exists (${existing.name}).`);
      return;
    }

    setLoading(true);
    try {
      const result = addSubject({
        code: form.code,
        courseCode: form.courseCode || form.code,
        name: form.name,
        description: form.description,
        credit: form.credit,
        prerequisite: form.prerequisite,
        yearSemester: form.yearSemester,
        accessCode: form.accessCode,
        facultyId: form.facultyId || null,
        schoolYearId: form.schoolYearId || activeSY?.id,
        adminId: user?.id || "admin",
      });

      if (onAdded) {
        onAdded(result);
      }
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
        style={{ maxWidth: 620, width: "95%", borderRadius: 12, overflow: "hidden" }}
      >
        <div
          className="modal-h"
          style={{
            background: "linear-gradient(135deg, #002244 0%, #003366 100%)",
            color: "#ffffff",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "#ffffff" }}>
              ➕ Add Subject &amp; Assign Faculty
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#cbd5e1" }}>
              Register a new subject in the curriculum catalog and assign it to a faculty member.
            </p>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            style={{ color: "#ffffff", fontSize: "1.2rem", padding: "4px 8px" }}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-b" style={{ padding: "20px 24px", maxHeight: "75vh", overflowY: "auto" }}>
            {error && (
              <div className="alert al-err" style={{ marginBottom: 16 }}>
                ⚠️ {error}
              </div>
            )}

            {/* Subject Code & Course Code */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="fg">
                <label className="fl">
                  Subject Code / Label <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <input
                  className="fc"
                  placeholder="e.g. IT Elective 5"
                  value={form.code}
                  onChange={(e) => handleChange("code", e.target.value)}
                  required
                  autoFocus
                />
                <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
                  Display label used in curriculum &amp; timetable
                </span>
              </div>

              <div className="fg">
                <label className="fl">Course Code (Official)</label>
                <input
                  className="fc"
                  placeholder="e.g. INTE2001"
                  value={form.courseCode}
                  onChange={(e) => handleChange("courseCode", e.target.value)}
                />
                <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
                  Official STI WNU course code for manual headers
                </span>
              </div>
            </div>

            {/* Subject Name / Title */}
            <div className="fg">
              <label className="fl">
                Subject Title <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                className="fc"
                placeholder="e.g. Cloud Computing and Virtualization Architecture (INTE2001)"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                required
              />
            </div>

            {/* Assign Faculty & Academic School Year */}
            <div style={{ background: "#f0f9ff", border: "1.5px solid #bae6fd", borderRadius: 8, padding: "14px 16px", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                <span style={{ fontSize: "1rem" }}>👨‍🏫</span>
                <strong style={{ fontSize: "0.88rem", color: "#0369a1" }}>Faculty Assignment</strong>
                <span className="badge b-blue" style={{ fontSize: "0.68rem" }}>Optional on creation</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 12 }}>
                <div className="fg" style={{ margin: 0 }}>
                  <label className="fl" style={{ fontSize: "0.78rem" }}>Assigned Faculty Member</label>
                  <select
                    className="fc"
                    value={form.facultyId}
                    onChange={(e) => handleChange("facultyId", e.target.value)}
                  >
                    <option value="">-- Leave Unassigned (Assign Later) --</option>
                    {instructors.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        👨‍🏫 {inst.name || inst.fullName} ({inst.email || inst.department || "Faculty"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fg" style={{ margin: 0 }}>
                  <label className="fl" style={{ fontSize: "0.78rem" }}>Academic School Year</label>
                  <select
                    className="fc"
                    value={form.schoolYearId}
                    onChange={(e) => handleChange("schoolYearId", e.target.value)}
                  >
                    {schoolYears.map((sy) => (
                      <option key={sy.id} value={sy.id}>
                        {sy.schoolYearName} {sy.isActive ? "★ (Active)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Credit Units & Year/Semester */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="fg">
                <label className="fl">Credit Units</label>
                <select
                  className="fc"
                  value={form.credit}
                  onChange={(e) => handleChange("credit", e.target.value)}
                >
                  <option value="2 units lec, 1 unit lab">2 units lec, 1 unit lab (Standard)</option>
                  <option value="3 units lec, 0 units lab">3 units lec, 0 units lab (Lecture Only)</option>
                  <option value="1 unit lec, 2 units lab">1 unit lec, 2 units lab (Heavy Lab)</option>
                  <option value="0 units lec, 3 units lab">0 units lec, 3 units lab (Pure Lab)</option>
                </select>
              </div>

              <div className="fg">
                <label className="fl">Curriculum Term / Semester</label>
                <select
                  className="fc"
                  value={form.yearSemester}
                  onChange={(e) => handleChange("yearSemester", e.target.value)}
                >
                  <option value="3rd Year, 1st Semester">3rd Year, 1st Semester</option>
                  <option value="3rd Year, 2nd Semester">3rd Year, 2nd Semester</option>
                  <option value="4th Year, 1st Semester">4th Year, 1st Semester</option>
                  <option value="4th Year, 2nd Semester">4th Year, 2nd Semester</option>
                  <option value="2nd Year, 1st Semester">2nd Year, 1st Semester</option>
                  <option value="2nd Year, 2nd Semester">2nd Year, 2nd Semester</option>
                  <option value="1st Year, 1st Semester">1st Year, 1st Semester</option>
                  <option value="1st Year, 2nd Semester">1st Year, 2nd Semester</option>
                </select>
              </div>
            </div>

            {/* Prerequisite & Access Code */}
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 14 }}>
              <div className="fg">
                <label className="fl">Prerequisite</label>
                <input
                  className="fc"
                  placeholder="e.g. IT Elective 2 (INTE1019) or None"
                  value={form.prerequisite}
                  onChange={(e) => handleChange("prerequisite", e.target.value)}
                />
              </div>

              <div className="fg">
                <label className="fl">Student Access Code</label>
                <input
                  className="fc"
                  placeholder="Auto-generated if blank"
                  value={form.accessCode}
                  onChange={(e) => handleChange("accessCode", e.target.value)}
                />
              </div>
            </div>

            {/* Description */}
            <div className="fg" style={{ marginBottom: 0 }}>
              <label className="fl">Subject Description / Scope (Optional)</label>
              <textarea
                className="fc"
                rows={3}
                placeholder="Brief summary of the course content, learning goals, and hands-on laboratory scope..."
                value={form.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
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
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{
                background: "#059669",
                borderColor: "#059669",
                fontWeight: 700,
                padding: "8px 20px",
              }}
            >
              {loading ? "Creating Subject..." : "✓ Create & Assign Subject"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
