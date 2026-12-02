import { useState, useEffect } from "react";
import { UserPlus, X, AlertTriangle, Check } from "lucide-react";
import {
  DB,
  getSchoolYears,
  getActiveSchoolYear,
  assignSubject,
  removeSubjectAssignment,
  getAssignedFaculty,
  getSelectableFaculty,
} from "../../dataLayer";

export default function AssignFacultyModal({
  open,
  onClose,
  subject,
  defaultSchoolYearId,
  onAssigned,
  user,
}) {
  const [selectedSyId, setSelectedSyId] = useState("");
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const schoolYears = getSchoolYears();
  const activeSY = getActiveSchoolYear();
  const instructors = getSelectableFaculty();

  useEffect(() => {
    if (open && subject) {
      setError("");
      const initialSyId = defaultSchoolYearId || activeSY?.id || (schoolYears[0]?.id ?? "");
      setSelectedSyId(initialSyId);

      const assigned = getAssignedFaculty(subject.id, initialSyId);
      setSelectedFacultyId(assigned?.id ? String(assigned.id) : "");
    }
  }, [open, subject, defaultSchoolYearId]);

  // When changing school year inside the modal, update the current assignment for that school year
  const handleSyChange = (newSyId) => {
    setSelectedSyId(newSyId);
    if (subject) {
      const assigned = getAssignedFaculty(subject.id, newSyId);
      setSelectedFacultyId(assigned?.id ? String(assigned.id) : "");
    }
  };

  if (!open || !subject) return null;

  const currentAssigned = getAssignedFaculty(subject.id, selectedSyId);
  const currentAssignmentRecord = (DB.subjectAssignments || []).find(
    (a) => String(a.subjectId) === String(subject.id) && String(a.schoolYearId) === String(selectedSyId)
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedFacultyId) {
      setError("Please select a faculty member/professor from the list.");
      return;
    }
    if (!selectedSyId) {
      setError("Please select an academic school year.");
      return;
    }

    setLoading(true);
    try {
      assignSubject({
        subjectId: subject.id,
        facultyId: selectedFacultyId,
        schoolYearId: selectedSyId,
        adminId: user?.id || "admin",
      });

      if (onAssigned) onAssigned();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save subject assignment.");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    if (!currentAssignmentRecord && !subject.instructorId) return;
    if (!window.confirm(`Are you sure you want to unassign faculty from ${subject.code} for School Year ${currentAssignmentRecord?.schoolYearName || selectedSyId}?`)) {
      return;
    }

    setLoading(true);
    try {
      if (currentAssignmentRecord) {
        removeSubjectAssignment(currentAssignmentRecord.id);
      } else {
        // Fallback for direct subject.instructorId
        DB.subjects = (DB.subjects || []).map((s) =>
          String(s.id) === String(subject.id) ? { ...s, instructorId: null } : s
        );
      }
      setSelectedFacultyId("");
      if (onAssigned) onAssigned();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to remove assignment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520, width: "100%" }}>
        <div className="modal-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.18rem", color: "#10213F", display: "flex", alignItems: "center", gap: 8 }}>
              <UserPlus size={18} strokeWidth={2} style={{ color: "#2D5F9F" }} aria-hidden="true" /> Assign Faculty to Subject
            </h3>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.8rem", color: "#64748b" }}>
              Administrator assignment of professor per academic school year.
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} disabled={loading} aria-label="Close modal">
            <X size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="modal-b" style={{ padding: 22 }}>
            {error && <div className="alert al-err" style={{ marginBottom: 16 }}><AlertTriangle size={16} strokeWidth={2} aria-hidden="true" /> {error}</div>}

            {/* Subject Code & Name (Read-Only) */}
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 14, marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span className="badge b-blue" style={{ fontSize: "0.85rem", fontWeight: 800 }}>
                  {subject.code}
                </span>
                <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
                  Course Code: {subject.courseCode || subject.code}
                </span>
              </div>
              <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0f172a" }}>
                {subject.name}
              </div>
            </div>

            {/* School Year Dropdown */}
            <div className="fg" style={{ marginBottom: 16 }}>
              <label className="fl" style={{ fontWeight: 700 }}>
                Academic School Year <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <select
                className="fc"
                value={selectedSyId}
                onChange={(e) => handleSyChange(e.target.value)}
                style={{ cursor: "pointer", fontWeight: 600 }}
              >
                {schoolYears.map((sy) => (
                  <option key={sy.id} value={sy.id}>
                    {sy.schoolYearName} {sy.isActive ? "★ (Active System Year)" : ""}
                  </option>
                ))}
              </select>
              <div className="fhint">
                Subjects can be assigned to different professors across distinct school years.
              </div>
            </div>

            {/* Current Status Box */}
            <div
              style={{
                marginBottom: 16,
                padding: "8px 12px",
                borderRadius: 8,
                background: currentAssigned ? "#f0fdf4" : "#fffbeb",
                border: `1px solid ${currentAssigned ? "#bbf7d0" : "#fef08a"}`,
                fontSize: "0.82rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <span style={{ color: "#64748b" }}>Current Status: </span>
                {currentAssigned ? (
                  <strong style={{ color: "#166534" }}>
                    Assigned to {currentAssigned.name || currentAssigned.fullName}
                  </strong>
                ) : (
                  <strong style={{ color: "#b45309" }}>Unassigned</strong>
                )}
              </div>
              {currentAssigned && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="btn btn-danger btn-sm"
                  style={{ fontSize: "0.72rem", padding: "3px 8px" }}
                  disabled={loading}
                  title="Remove this assignment"
                >
                  Remove Assignment
                </button>
              )}
            </div>

            {/* Faculty Dropdown */}
            <div className="fg" style={{ marginBottom: 20 }}>
              <label className="fl" style={{ fontWeight: 700 }}>
                Assign Faculty / Professor <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <select
                className="fc"
                value={selectedFacultyId}
                onChange={(e) => setSelectedFacultyId(e.target.value)}
                style={{ cursor: "pointer", fontWeight: 600 }}
              >
                <option value="">-- Select Faculty / Instructor --</option>
                {instructors.map((ins) => (
                  <option key={ins.id} value={ins.id}>
                    {ins.name || ins.fullName} — {ins.employmentType || "Faculty"} {ins.hasAccount ? `(${ins.email})` : "(Directory)"}
                  </option>
                ))}
              </select>
              <div className="fhint">
                Only verified Instructor/Faculty accounts can be assigned to teach this subject.
              </div>
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, borderTop: "1px solid #e2e8f0", paddingTop: 16 }}>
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
                disabled={loading || !selectedFacultyId}
                style={{ minWidth: 140 }}
              >
                {loading ? "Saving..." : "Save Assignment"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

