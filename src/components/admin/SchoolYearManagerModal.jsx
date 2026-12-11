import { useState } from "react";
import { Calendar, X, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  getSchoolYears,
  getActiveSchoolYear,
  getActiveSemester,
  createSchoolYear,
  setActiveSchoolYear,
  deleteSchoolYear,
} from "../../dataLayer";

export default function SchoolYearManagerModal({ open, onClose, onUpdated, user }) {
  const [newYearName, setNewYearName] = useState("");
  const [makeActiveNew, setMakeActiveNew] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!open) return null;

  const isSuperAdmin = user?.role === "super_admin";
  const schoolYears = getSchoolYears();
  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();

  if (!isSuperAdmin) {
    return (
      <div className="modal-bg" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
          <div className="modal-h">
            <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <Calendar size={18} /> Academic Year &amp; Semester
            </h3>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
          </div>
          <div className="modal-b">
            <div className="alert al-info">
              Active Term: <strong>SY {activeSY?.schoolYearName || "2026–2027"}, {activeSemester}</strong>
            </div>
            <p className="ts tm" style={{ marginTop: 10 }}>
              Only the Super Admin can create or change the active Academic Year and Semester.
            </p>
          </div>
          <div className="modal-f">
            <button className="btn btn-primary btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    );
  }

  const handleAddYear = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const trimmed = newYearName.trim().replace(/[-—]/g, "–");
    if (!trimmed) {
      setError("Please enter a school year name (e.g. 2027–2028).");
      return;
    }
    if (!/^\d{4}\s*–\s*\d{4}$/.test(trimmed)) {
      setError("School year format must be YYYY–YYYY (e.g. 2027–2028).");
      return;
    }

    try {
      createSchoolYear(trimmed, makeActiveNew, user?.id || "admin");
      setSuccess(`School Year "${trimmed}" created successfully!`);
      setNewYearName("");
      setMakeActiveNew(false);
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSetActive = (sy) => {
    setError("");
    setSuccess("");
    try {
      setActiveSchoolYear(sy.id, user?.id || "admin");
      setSuccess(`"${sy.schoolYearName}" is now the Active Academic Year.`);
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = (sy) => {
    if (sy.isActive) {
      setError("Cannot delete the active school year. Switch active year first.");
      return;
    }
    if (!window.confirm(`Are you sure you want to remove School Year "${sy.schoolYearName}"? Associated subject assignments for this year will also be removed.`)) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      deleteSchoolYear(sy.id);
      setSuccess(`School Year "${sy.schoolYearName}" was deleted.`);
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580, width: "100%" }}>
        <div className="modal-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#10213F", display: "flex", alignItems: "center", gap: 8 }}>
              <Calendar size={18} strokeWidth={2} style={{ color: "#2D5F9F" }} aria-hidden="true" /> School Year Management
            </h3>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.8rem", color: "#64748b" }}>
              Manage academic years and select the single active school year across SmartLab.
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close school year manager">
            <X size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-b" style={{ padding: 22 }}>
          {error && <div className="alert al-err" style={{ marginBottom: 16 }}><AlertTriangle size={16} strokeWidth={2} aria-hidden="true" /> {error}</div>}
          {success && <div className="alert al-ok" style={{ marginBottom: 16 }}><CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" /> {success}</div>}

          {/* Current Active Banner */}
          <div
            style={{
              background: "#eff6ff",
              border: "1.5px solid #bfdbfe",
              borderRadius: 10,
              padding: "12px 16px",
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#1e40af", textTransform: "uppercase" }}>
                Current Active Academic Year
              </span>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#1e3a8a", marginTop: 2 }}>
                {activeSY?.schoolYearName || "None Set"}
              </div>
            </div>
            <span
              style={{
                background: "#2D5F9F",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 999,
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              SYSTEM ACTIVE
            </span>
          </div>

          {/* Create New School Year Form */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 16,
              marginBottom: 22,
            }}
          >
            <h4 style={{ margin: "0 0 10px 0", fontSize: "0.92rem", color: "#0f172a" }}>
              + Add New School Year
            </h4>
            <form onSubmit={handleAddYear}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 180 }}>
                  <label className="fl" style={{ fontSize: "0.78rem" }}>
                    School Year Name (e.g. 2027–2028)
                  </label>
                  <input
                    className="fc"
                    placeholder="2027–2028"
                    value={newYearName}
                    onChange={(e) => setNewYearName(e.target.value)}
                    style={{ padding: "8px 12px" }}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    id="makeActiveCheck"
                    checked={makeActiveNew}
                    onChange={(e) => setMakeActiveNew(e.target.checked)}
                    style={{ cursor: "pointer" }}
                  />
                  <label htmlFor="makeActiveCheck" style={{ fontSize: "0.82rem", color: "#334155", cursor: "pointer", fontWeight: 600 }}>
                    Set as Active
                  </label>
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: "8px 16px" }}>
                  Add School Year
                </button>
              </div>
            </form>
          </div>

          {/* List of Existing School Years */}
          <h4 style={{ margin: "0 0 10px 0", fontSize: "0.92rem", color: "#0f172a" }}>
            Registered School Years
          </h4>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "10px 14px" }}>School Year</th>
                  <th style={{ padding: "10px 14px" }}>Status</th>
                  <th style={{ padding: "10px 14px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {schoolYears.map((sy) => (
                  <tr key={sy.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                      {sy.schoolYearName}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      {sy.isActive ? (
                        <span className="badge b-blue" style={{ fontWeight: 700 }}>
                          Active Year
                        </span>
                      ) : (
                        <span style={{ fontSize: "0.78rem", color: "#64748b" }}>Inactive</span>
                      )}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                        {!sy.isActive && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ fontSize: "0.75rem", padding: "4px 9px" }}
                            onClick={() => handleSetActive(sy)}
                          >
                            Set Active
                          </button>
                        )}
                        {!sy.isActive && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ fontSize: "0.75rem", padding: "4px 8px" }}
                            onClick={() => handleDelete(sy)}
                            title="Delete this school year"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end" }}>
            <button className="btn btn-ghost" onClick={onClose}>
              Done / Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

