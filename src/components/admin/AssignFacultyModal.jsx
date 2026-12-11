import { useState, useEffect } from "react";
import { UserPlus, X, AlertTriangle, Check, Plus, Pencil, Trash2, Lock } from "lucide-react";
import {
  getActiveSchoolYear,
  getActiveSemester,
  assignSubject,
  removeSubjectAssignment,
  getSelectableFaculty,
  getSubjectSections,
  addSubjectSection,
  renameSubjectSection,
  removeSubjectSection,
  getSubjectSectionAssignments,
} from "../../dataLayer";

export default function AssignFacultyModal({
  open,
  onClose,
  subject,
  onAssigned,
  user,
}) {
  const [, forceUpdate] = useState(0);
  const [newSectionName, setNewSectionName] = useState("");
  const [editingSection, setEditingSection] = useState(null); // { oldName, newName }
  const [assigningSection, setAssigningSection] = useState(null); // section name currently being assigned
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [bulkFacultyId, setBulkFacultyId] = useState("");
  const [checkedSections, setCheckedSections] = useState([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();
  const instructors = getSelectableFaculty();

  useEffect(() => {
    if (open && subject) {
      setError("");
      setMsg("");
      setNewSectionName("");
      setEditingSection(null);
      setAssigningSection(null);
      setSelectedFacultyId("");
      setBulkFacultyId("");
      setCheckedSections([]);
    }
  }, [open, subject]);

  if (!open || !subject) return null;

  const sections = getSubjectSections(subject, activeSY.id, activeSemester);
  const sectionAssignments = getSubjectSectionAssignments(subject.id, activeSY.id, activeSemester);

  const getAssignmentForSection = (secName) =>
    sectionAssignments.find(
      (a) => String(a.section || "Default").trim().toLowerCase() === String(secName).trim().toLowerCase()
    );

  const handleAddSection = (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const added = addSubjectSection(subject.id, newSectionName);
      setNewSectionName("");
      setMsg(`Added section "${added}" (faculty unassigned).`);
      if (onAssigned) onAssigned();
      forceUpdate((n) => n + 1);
    } catch (err) {
      setError(err.message || "Failed to add section.");
    }
  };

  const handleSaveRename = (e) => {
    e.preventDefault();
    if (!editingSection) return;
    setError("");
    setMsg("");
    try {
      renameSubjectSection(subject.id, editingSection.oldName, editingSection.newName);
      setMsg(`Renamed section "${editingSection.oldName}" to "${editingSection.newName}".`);
      setEditingSection(null);
      if (onAssigned) onAssigned();
      forceUpdate((n) => n + 1);
    } catch (err) {
      setError(err.message || "Failed to rename section.");
    }
  };

  const handleRemoveSection = (secName) => {
    if (!window.confirm(`Remove section "${secName}" from ${subject.code}? Any faculty assignment for this section will also be removed.`)) {
      return;
    }
    setError("");
    setMsg("");
    removeSubjectSection(subject.id, secName);
    if (assigningSection === secName) setAssigningSection(null);
    setMsg(`Removed section "${secName}".`);
    if (onAssigned) onAssigned();
    forceUpdate((n) => n + 1);
  };

  const handleStartAssign = (secName) => {
    const existing = getAssignmentForSection(secName);
    setAssigningSection(secName);
    setSelectedFacultyId(existing?.facultyId ? String(existing.facultyId) : "");
    setError("");
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    if (!assigningSection) return;
    setError("");
    setMsg("");
    if (!selectedFacultyId) {
      setError("Please select a faculty member/professor from the list.");
      return;
    }
    setLoading(true);
    try {
      const rec = assignSubject({
        subjectId: subject.id,
        facultyId: selectedFacultyId,
        schoolYearId: activeSY.id,
        semester: activeSemester,
        section: assigningSection,
        adminId: user?.id || "admin",
      });
      setMsg(`Assigned ${rec.facultyName} to ${subject.code} — ${assigningSection}.`);
      setAssigningSection(null);
      setSelectedFacultyId("");
      if (onAssigned) onAssigned();
      forceUpdate((n) => n + 1);
    } catch (err) {
      setError(err.message || "Failed to assign faculty.");
    } finally {
      setLoading(false);
    }
  };

  const targetSections = checkedSections.length > 0 ? checkedSections : sections;
  const allChecked = sections.length > 0 && checkedSections.length === sections.length;

  const toggleSectionCheck = (secName) => {
    setCheckedSections((prev) =>
      prev.includes(secName) ? prev.filter((s) => s !== secName) : [...prev, secName]
    );
  };

  const toggleSelectAll = () => {
    setCheckedSections(allChecked ? [] : [...sections]);
  };

  const handleAssignAllToFaculty = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    if (!bulkFacultyId) {
      setError("Please select a faculty member to assign.");
      return;
    }
    if (targetSections.length === 0) {
      setError("Select or add at least one section before assigning.");
      return;
    }
    const alreadyAssigned = targetSections.filter((sec) => {
      const existing = getAssignmentForSection(sec);
      return existing && String(existing.facultyId) !== String(bulkFacultyId);
    });
    if (alreadyAssigned.length > 0) {
      if (
        !window.confirm(
          `${alreadyAssigned.length} section(s) already have a different faculty assigned. Reassign ${targetSections.length} section(s) of ${subject.code} to the selected faculty?`
        )
      ) {
        return;
      }
    }

    setLoading(true);
    try {
      let lastRec = null;
      for (const sec of targetSections) {
        lastRec = assignSubject({
          subjectId: subject.id,
          facultyId: bulkFacultyId,
          schoolYearId: activeSY.id,
          semester: activeSemester,
          section: sec,
          adminId: user?.id || "admin",
        });
      }
      setMsg(
        `Assigned ${lastRec?.facultyName || "selected faculty"} to ${targetSections.length} section(s) of ${subject.code}.`
      );
      setAssigningSection(null);
      setBulkFacultyId("");
      setCheckedSections([]);
      if (onAssigned) onAssigned();
      forceUpdate((n) => n + 1);
    } catch (err) {
      setError(err.message || "Failed to assign sections.");
    } finally {
      setLoading(false);
    }
  };

  const handleUnassignSection = (secName) => {
    const existing = getAssignmentForSection(secName);
    if (!existing) return;
    if (!window.confirm(`Unassign ${existing.facultyName} from ${subject.code} (${secName})?`)) {
      return;
    }
    removeSubjectAssignment(existing.id);
    setMsg(`Unassigned faculty from ${subject.code} — ${secName}.`);
    if (onAssigned) onAssigned();
    forceUpdate((n) => n + 1);
  };

  return (
    <div className="modal-bg">
      <div className="modal" style={{ maxWidth: 660, width: "100%" }}>
        <div className="modal-h">
          <div>
            <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <UserPlus size={18} strokeWidth={2} style={{ color: "#2D5F9F" }} aria-hidden="true" /> Sections &amp; Faculty Assignment
            </h3>
            <div className="txs tm" style={{ marginTop: 4 }}>
              {subject.code} — {subject.name}
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Locked Active Term Banner */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#F8FAFC", border: "1px solid #cbd5e1", borderRadius: 8, padding: "8px 12px" }}>
            <span className="txs fw7" style={{ color: "#1e293b", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Lock size={13} /> Active Term: SY {activeSY?.schoolYearName}, {activeSemester}
            </span>
            <span className="badge b-blue">{sections.length} Section(s)</span>
          </div>

          {error && (
            <div className="alert al-err" style={{ margin: 0 }}>
              <AlertTriangle size={15} /> {error}
            </div>
          )}
          {msg && (
            <div className="alert al-ok" style={{ margin: 0 }}>
              <Check size={15} /> {msg}
            </div>
          )}

          {/* Add Section Form */}
          <form onSubmit={handleAddSection} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              className="fc"
              style={{ flex: 1 }}
              placeholder="Add section (e.g. BSIT 1-F, BSIT 1-G)..."
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Section
            </button>
          </form>

          {/* Assign Selected / All Sections at Once */}
          {sections.length > 0 && (
            <form
              onSubmit={handleAssignAllToFaculty}
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                alignItems: "center",
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 10,
                padding: "8px 12px",
              }}
            >
              <span className="txs fw7" style={{ color: "#10213F", whiteSpace: "nowrap" }}>
                {checkedSections.length > 0
                  ? `Assign Selected (${checkedSections.length}):`
                  : `Assign All (${sections.length}):`}
              </span>
              <select
                className="fc"
                style={{ flex: 1, minWidth: 200 }}
                value={bulkFacultyId}
                onChange={(e) => setBulkFacultyId(e.target.value)}
              >
                <option value="">-- Select Faculty --</option>
                {instructors.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} {inst.employmentType ? `(${inst.employmentType})` : ""}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading || !bulkFacultyId}>
                <UserPlus size={14} /> {checkedSections.length > 0 ? "Assign Selected" : "Assign All"}
              </button>
            </form>
          )}

          {/* Assign/Reassign inline panel for selected section */}
          {assigningSection && (
            <form onSubmit={handleSaveAssignment} style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 10, padding: 12 }}>
              <div className="fw7 txs" style={{ marginBottom: 8, color: "#1e3a8a" }}>
                Assign Faculty to Section: {assigningSection}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <select
                  className="fc"
                  style={{ flex: 1, minWidth: 220 }}
                  value={selectedFacultyId}
                  onChange={(e) => setSelectedFacultyId(e.target.value)}
                >
                  <option value="">-- Select Faculty Member --</option>
                  {instructors.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} {inst.employmentType ? `(${inst.employmentType})` : ""}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                  <Check size={14} /> Save
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAssigningSection(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Sections Table */}
          {sections.length === 0 ? (
            <div className="empty" style={{ padding: "24px 16px" }}>
              <h3>No Sections Added Yet</h3>
              <p className="txs tm">Add one or more sections above (e.g. IT3A, IT3B). Sections start with faculty unassigned.</p>
            </div>
          ) : (
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 34, textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={allChecked}
                        onChange={toggleSelectAll}
                        title="Select / Deselect all sections"
                        aria-label="Select all sections"
                      />
                    </th>
                    <th>Section</th>
                    <th>Assigned Faculty</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sections.map((sec) => {
                    const asgn = getAssignmentForSection(sec);
                    const isRenaming = editingSection?.oldName === sec;
                    const isChecked = checkedSections.includes(sec);
                    return (
                      <tr key={sec}>
                        <td style={{ textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSectionCheck(sec)}
                            aria-label={`Select ${sec}`}
                          />
                        </td>
                        <td className="fw7">
                          {isRenaming ? (
                            <form onSubmit={handleSaveRename} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <input
                                className="fc"
                                style={{ padding: "4px 8px", fontSize: "0.84rem", width: 120 }}
                                value={editingSection.newName}
                                onChange={(e) => setEditingSection((prev) => ({ ...prev, newName: e.target.value }))}
                                autoFocus
                              />
                              <button type="submit" className="btn btn-primary btn-xs">Save</button>
                              <button type="button" className="btn btn-ghost btn-xs" onClick={() => setEditingSection(null)}>Cancel</button>
                            </form>
                          ) : (
                            <span className="badge b-purple">{sec}</span>
                          )}
                        </td>
                        <td>
                          {asgn ? (
                            <span className="badge b-green">{asgn.facultyName}</span>
                          ) : (
                            <span className="badge b-amber">Unassigned</span>
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => handleStartAssign(sec)}
                            >
                              {asgn ? "Reassign" : "Assign"}
                            </button>
                            {asgn && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                style={{ color: "#b45309" }}
                                onClick={() => handleUnassignSection(sec)}
                              >
                                Unassign
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => setEditingSection({ oldName: sec, newName: sec })}
                              title="Rename section"
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              style={{ color: "#dc2626" }}
                              onClick={() => handleRemoveSection(sec)}
                              title="Remove section"
                            >
                              <Trash2 size={12} />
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

        <div className="modal-f">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
