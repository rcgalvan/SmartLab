import { useState } from "react";

/**
 * Mandatory Syllabus Review Screen
 * Renders an editable table of course info, COs, and week blocks with warnings highlighted.
 * Nothing is saved or usable for generation until the admin/instructor clicks "Confirm Syllabus".
 */
export default function SyllabusReviewModal({
  parsedSyllabus,
  subject,
  onConfirm,
  onClose,
}) {
  const [syllabus, setSyllabus] = useState(() => {
    // Deep clone parsed syllabus
    const clone = JSON.parse(JSON.stringify(parsedSyllabus));
    // Determine version: increment previous version or start at 1
    const prevVersion = subject?.confirmedSyllabus?.version || subject?.syllabus?.version || 0;
    clone.version = prevVersion + 1;
    clone.fileName = parsedSyllabus.fileName || "Uploaded_Syllabus.pdf";
    console.log("[SmartLab Debug] Raw parsed syllabus blocks for", clone.course?.code, clone.weekBlocks);
    return clone;
  });

  const [activeTab, setActiveTab] = useState("blocks"); // "blocks" | "course" | "cos" | "exams"
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [mergeConfirm, setMergeConfirm] = useState(null);

  // Field setters
  const updateCourseField = (field, value) => {
    setSyllabus((prev) => ({
      ...prev,
      course: {
        ...prev.course,
        [field]: value,
      },
    }));
  };

  const updateSignatory = (field, value) => {
    setSyllabus((prev) => ({
      ...prev,
      signatories: {
        ...prev.signatories,
        [field]: value,
      },
    }));
  };

  // COs actions
  const updateCO = (idx, field, value) => {
    setSyllabus((prev) => {
      const cos = [...(prev.courseOutcomes || [])];
      cos[idx] = { ...cos[idx], [field]: value };
      return { ...prev, courseOutcomes: cos };
    });
  };

  const addCO = () => {
    setSyllabus((prev) => {
      const cos = [...(prev.courseOutcomes || [])];
      const nextNum = cos.length + 1;
      cos.push({ id: `CO${nextNum}`, text: `New Course Outcome ${nextNum}` });
      return { ...prev, courseOutcomes: cos };
    });
  };

  const deleteCO = (idx) => {
    setSyllabus((prev) => {
      const cos = prev.courseOutcomes.filter((_, i) => i !== idx);
      return { ...prev, courseOutcomes: cos };
    });
  };

  // Week Blocks actions
  const updateBlock = (blockId, field, value) => {
    setSyllabus((prev) => {
      const blocks = prev.weekBlocks.map((b) => {
        if (b.id !== blockId) return b;
        return { ...b, [field]: value };
      });
      return { ...prev, weekBlocks: blocks };
    });
  };

  const deleteBlock = (blockId) => {
    if (syllabus.weekBlocks.length <= 1) {
      alert("A syllabus must have at least one week block.");
      return;
    }
    setSyllabus((prev) => ({
      ...prev,
      weekBlocks: prev.weekBlocks.filter((b) => b.id !== blockId),
    }));
  };

  const addBlock = (insertIndex) => {
    setSyllabus((prev) => {
      const blocks = [...prev.weekBlocks];
      const newId = `w_custom_${Date.now().toString().slice(-4)}`;
      const newBlock = {
        id: newId,
        weeksLabel: `Week ${blocks.length + 1}`,
        weekStart: blocks.length + 1,
        weekEnd: blocks.length + 1,
        type: "laboratory",
        learningObjectives: [{ id: `LO${blocks.length + 1}`, text: "Practical learning objective", co: prev.courseOutcomes[0]?.id || "CO1" }],
        topics: ["Laboratory practical topic"],
        teachingActivities: ["Laboratory Exercise", "Hands-on Practice"],
        assessmentTasks: ["01 Laboratory Exercise 1"],
        hours: 3,
      };
      if (typeof insertIndex === "number") {
        blocks.splice(insertIndex + 1, 0, newBlock);
      } else {
        blocks.push(newBlock);
      }
      return { ...prev, weekBlocks: blocks };
    });
  };

  const mergeBlocks = (indexA, indexB) => {
    setSyllabus((prev) => {
      const blocks = [...prev.weekBlocks];
      const bA = blocks[indexA];
      const bB = blocks[indexB];
      if (!bA || !bB) return prev;

      const mergedBlock = {
        ...bA,
        weeksLabel: `${bA.weeksLabel} & ${bB.weeksLabel}`.replace(/Weeks?\s*/gi, "Weeks ").trim(),
        weekEnd: bB.weekEnd || bA.weekEnd,
        type: bA.type === "laboratory" || bB.type === "laboratory" ? "laboratory" : "lecture",
        learningObjectives: [...(bA.learningObjectives || []), ...(bB.learningObjectives || [])],
        topics: Array.from(new Set([...(bA.topics || []), ...(bB.topics || [])])),
        teachingActivities: Array.from(new Set([...(bA.teachingActivities || []), ...(bB.teachingActivities || [])])),
        assessmentTasks: Array.from(new Set([...(bA.assessmentTasks || []), ...(bB.assessmentTasks || [])])),
        hours: (Number(bA.hours) || 3) + (Number(bB.hours) || 3),
      };

      blocks.splice(indexA, 2, mergedBlock);
      return { ...prev, weekBlocks: blocks };
    });
    setMergeConfirm(null);
  };

  const handleConfirm = () => {
    if (!syllabus.course?.code?.trim()) {
      alert("Course code is required.");
      return;
    }
    if (!syllabus.weekBlocks || syllabus.weekBlocks.length === 0) {
      alert("At least one week block is required.");
      return;
    }

    const confirmed = {
      ...syllabus,
      confirmedAt: new Date().toISOString(),
      confirmedStatus: "confirmed",
    };

    onConfirm(confirmed);
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        overflowY: "auto",
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: 1100,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          borderRadius: 12,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          background: "#FFFFFF",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          className="card-h fb fac"
          style={{
            padding: "18px 24px",
            background: "linear-gradient(135deg, #1E3A8A 0%, #1E40AF 100%)",
            color: "#FFFFFF",
            borderBottom: "1px solid #1E3A8A",
          }}
        >
          <div>
            <div className="fac gap8 mb4">
              <span className="badge b-purple" style={{ background: "#F59E0B", color: "#1E1B4B", fontWeight: 800 }}>
                Mandatory Review Screen
              </span>
              <span className="badge" style={{ background: "rgba(255,255,255,0.2)", color: "#FFFFFF" }}>
                Syllabus Version {syllabus.version}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: "1.35rem", color: "#FFFFFF" }}>
              {syllabus.course.code} — {syllabus.course.title}
            </h2>
            <div className="txs mt2" style={{ color: "#E0E7FF" }}>
              File: <strong>{syllabus.fileName}</strong> • {syllabus.weekBlocks?.length || 0} Week Blocks Detected • {syllabus.exams?.length || 0} Examination Rows Partitioned
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close syllabus review dialog"
            style={{ color: "#FFFFFF", fontSize: "1.2rem" }}
          >
            ✕
          </button>
        </div>

        {/* Warning Callouts Banner */}
        {syllabus.warnings && syllabus.warnings.length > 0 && (
          <div
            style={{
              background: "#FFFBEB",
              borderBottom: "1px solid #FDE68A",
              padding: "14px 24px",
            }}
          >
            <div className="fac gap8 fw7 mb6" style={{ color: "#B45309", fontSize: "0.9rem" }}>
              <span>⚠️</span>
              <span>
                {syllabus.warnings.length} Parser Warning{syllabus.warnings.length !== 1 ? "s" : ""} Flagged for Review
              </span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 22, fontSize: "0.82rem", color: "#92400E", lineHeight: 1.45 }}>
              {syllabus.warnings.map((w, i) => (
                <li key={i} style={{ marginBottom: 4 }}>
                  <strong style={{ textTransform: "capitalize" }}>[{w.field}]:</strong> {w.issue}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Nav Tabs */}
        <div
          style={{
            display: "flex",
            gap: 12,
            padding: "10px 24px",
            background: "#F8FAFC",
            borderBottom: "1px solid #E2E8F0",
          }}
        >
          <button
            type="button"
            className={"btn btn-sm " + (activeTab === "blocks" ? "btn-primary" : "btn-outline")}
            onClick={() => setActiveTab("blocks")}
          >
            📅 Week Blocks ({syllabus.weekBlocks?.length || 0})
          </button>
          <button
            type="button"
            className={"btn btn-sm " + (activeTab === "course" ? "btn-primary" : "btn-outline")}
            onClick={() => setActiveTab("course")}
          >
            ℹ️ Course Header & Details
          </button>
          <button
            type="button"
            className={"btn btn-sm " + (activeTab === "cos" ? "btn-primary" : "btn-outline")}
            onClick={() => setActiveTab("cos")}
          >
            🎯 Course Outcomes ({syllabus.courseOutcomes?.length || 0})
          </button>
          <button
            type="button"
            className={"btn btn-sm " + (activeTab === "exams" ? "btn-primary" : "btn-outline")}
            onClick={() => setActiveTab("exams")}
          >
            📝 Exam Rows & Signatories
          </button>
        </div>

        {/* Tab Content Body (Scrollable) */}
        <div style={{ padding: "20px 24px", overflowY: "auto", flex: 1 }}>
          {/* TAB 1: Week Blocks */}
          {activeTab === "blocks" && (
            <div>
              <div className="fb fac mb14">
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Syllabus Week Blocks</h3>
                  <p className="txs tm mt2">
                    Review, edit, add, or merge blocks. Every block will generate its own dedicated manual or activity sheet.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => addBlock()}
                  style={{ fontWeight: 700 }}
                >
                  + Add Week Block
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {syllabus.weekBlocks.map((b, idx) => {
                  const isGarbled =
                    (b.assessmentTasks || []).some((a) => /\b0\d\s*(?:Quiz|Performance Task)/i.test(a) || /NEEDS VERIFICATION/i.test(a));
                  const isMerged = b.learningObjectives && b.learningObjectives.length > 1;

                  return (
                    <div
                      key={b.id || idx}
                      className="card"
                      style={{
                        borderRadius: 8,
                        border: isGarbled ? "2px solid #F59E0B" : "1px solid #CBD5E1",
                        background: isGarbled ? "#FFFBEB" : "#FFFFFF",
                      }}
                    >
                      <div className="card-b" style={{ padding: "14px 18px" }}>
                        <div className="fb fac mb8" style={{ flexWrap: "wrap", gap: 10 }}>
                          <div className="fac gap8">
                            <span className="badge b-blue fw7" style={{ fontSize: "0.85rem" }}>
                              Block #{idx + 1}: {b.weeksLabel}
                            </span>
                            <select
                              className="form-control"
                              style={{ width: "auto", fontSize: "0.78rem", padding: "4px 8px", fontWeight: 700 }}
                              value={b.type || "laboratory"}
                              onChange={(e) => updateBlock(b.id, "type", e.target.value)}
                            >
                              <option value="laboratory">🔬 Laboratory (Manual)</option>
                              <option value="lecture">📖 Lecture (Activity Sheet)</option>
                            </select>
                            <span className="badge b-gray txs">⏱️ {b.hours || 3} hrs</span>
                            {isMerged && (
                              <span className="badge b-purple txs">
                                🔗 {b.learningObjectives.length} LOs Mapped
                              </span>
                            )}
                            {isGarbled && (
                              <span className="badge" style={{ background: "#F59E0B", color: "#1E1B4B", fontSize: "0.72rem" }}>
                                ⚠️ Needs Verification
                              </span>
                            )}
                          </div>

                          <div className="fac gap6">
                            {idx < syllabus.weekBlocks.length - 1 && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ fontSize: "0.75rem", padding: "4px 8px" }}
                                onClick={() => setMergeConfirm({ idxA: idx, idxB: idx + 1, labelA: b.weeksLabel, labelB: syllabus.weekBlocks[idx + 1].weeksLabel })}
                                title="Merge with next week block"
                              >
                                🔗 Merge Next
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm text-danger"
                              style={{ fontSize: "0.75rem", padding: "4px 8px" }}
                              onClick={() => deleteBlock(b.id)}
                            >
                              🗑️
                            </button>
                          </div>
                        </div>

                        {/* Editable Week Details */}
                        <div className="grid2" style={{ gap: 12, marginBottom: 8 }}>
                          <div>
                            <label className="txs fw7 tm block mb2">Week Label</label>
                            <input
                              className="form-control"
                              style={{ fontSize: "0.85rem" }}
                              value={b.weeksLabel || ""}
                              onChange={(e) => updateBlock(b.id, "weeksLabel", e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="txs fw7 tm block mb2">Topics (comma or bullet separated)</label>
                            <input
                              className="form-control"
                              style={{ fontSize: "0.85rem" }}
                              value={(b.topics || []).join(", ")}
                              onChange={(e) =>
                                updateBlock(
                                  b.id,
                                  "topics",
                                  e.target.value.split(/[,•]/).map((s) => s.trim()).filter(Boolean)
                                )
                              }
                            />
                          </div>
                        </div>

                        {/* Learning Objectives */}
                        <div style={{ marginBottom: 8 }}>
                          <label className="txs fw7 tm block mb2">Learning Objectives (LOs)</label>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            {(b.learningObjectives || []).map((lo, loIdx) => (
                              <div key={lo.id || loIdx} className="fac gap8">
                                <span className="badge b-blue" style={{ minWidth: 45, textAlign: "center" }}>
                                  {lo.id || `LO${loIdx + 1}`}
                                </span>
                                <input
                                  className="form-control"
                                  style={{ fontSize: "0.83rem", flex: 1 }}
                                  value={lo.text || ""}
                                  onChange={(e) => {
                                    const updatedLOs = [...b.learningObjectives];
                                    updatedLOs[loIdx] = { ...updatedLOs[loIdx], text: e.target.value };
                                    updateBlock(b.id, "learningObjectives", updatedLOs);
                                  }}
                                />
                                <input
                                  className="form-control"
                                  style={{ width: 85, fontSize: "0.83rem", fontWeight: 700, textAlign: "center" }}
                                  placeholder="CO"
                                  value={lo.co || "CO1"}
                                  onChange={(e) => {
                                    const updatedLOs = [...b.learningObjectives];
                                    updatedLOs[loIdx] = { ...updatedLOs[loIdx], co: e.target.value };
                                    updateBlock(b.id, "learningObjectives", updatedLOs);
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Teaching Activities & Assessment Tasks */}
                        <div className="grid2" style={{ gap: 12 }}>
                          <div>
                            <label className="txs fw7 tm block mb2">Teaching Activities</label>
                            <input
                              className="form-control"
                              style={{ fontSize: "0.83rem" }}
                              value={(b.teachingActivities || []).join(", ")}
                              onChange={(e) =>
                                updateBlock(
                                  b.id,
                                  "teachingActivities",
                                  e.target.value.split(/[,•]/).map((s) => s.trim()).filter(Boolean)
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="txs fw7 tm block mb2">Assessment Tasks</label>
                            <input
                              className="form-control"
                              style={{
                                fontSize: "0.83rem",
                                border: isGarbled ? "1.5px solid #F59E0B" : "1px solid #CBD5E1",
                                background: isGarbled ? "#FEF3C7" : "#FFFFFF",
                              }}
                              value={(b.assessmentTasks || []).join(", ")}
                              onChange={(e) =>
                                updateBlock(
                                  b.id,
                                  "assessmentTasks",
                                  e.target.value.split(/[,•]/).map((s) => s.trim()).filter(Boolean)
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Course Header & Details */}
          {activeTab === "course" && (
            <div>
              <h3 style={{ margin: "0 0 14px", fontSize: "1.05rem" }}>Course Information</h3>
              <div className="grid2" style={{ gap: 14, marginBottom: 14 }}>
                <div>
                  <label className="txs fw7 tm block mb2">Course Code *</label>
                  <input
                    className="form-control"
                    value={syllabus.course.code || ""}
                    onChange={(e) => updateCourseField("code", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Course Title *</label>
                  <input
                    className="form-control"
                    value={syllabus.course.title || ""}
                    onChange={(e) => updateCourseField("title", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Credit Units</label>
                  <input
                    className="form-control"
                    value={syllabus.course.units || ""}
                    onChange={(e) => updateCourseField("units", e.target.value)}
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Prerequisite</label>
                  <input
                    className="form-control"
                    value={syllabus.course.prerequisite || ""}
                    onChange={(e) => updateCourseField("prerequisite", e.target.value)}
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Lecture Hours per Week</label>
                  <input
                    type="number"
                    className="form-control"
                    value={syllabus.course.lectureHours || 2}
                    onChange={(e) => updateCourseField("lectureHours", Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Laboratory Hours per Week</label>
                  <input
                    type="number"
                    className="form-control"
                    value={syllabus.course.labHours || 3}
                    onChange={(e) => updateCourseField("labHours", Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="txs fw7 tm block mb2">Course Description</label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={syllabus.course.description || ""}
                  onChange={(e) => updateCourseField("description", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* TAB 3: Course Outcomes (COs) */}
          {activeTab === "cos" && (
            <div>
              <div className="fb fac mb14">
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Course Outcomes (COs)</h3>
                  <p className="txs tm mt2">
                    Official Course Outcomes assessed in this subject. Each laboratory activity maps back to these outcomes.
                  </p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={addCO}>
                  + Add CO
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {(syllabus.courseOutcomes || []).map((co, idx) => (
                  <div key={co.id || idx} className="card p12" style={{ borderRadius: 8, border: "1px solid #CBD5E1" }}>
                    <div className="fac gap10">
                      <input
                        className="form-control"
                        style={{ width: 80, fontWeight: 700, textAlign: "center" }}
                        value={co.id || `CO${idx + 1}`}
                        onChange={(e) => updateCO(idx, "id", e.target.value)}
                      />
                      <input
                        className="form-control"
                        style={{ flex: 1, fontSize: "0.85rem" }}
                        value={co.text || ""}
                        onChange={(e) => updateCO(idx, "text", e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-danger"
                        onClick={() => deleteCO(idx)}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Exams & Signatories */}
          {activeTab === "exams" && (
            <div>
              <h3 style={{ margin: "0 0 12px", fontSize: "1.05rem" }}>Major Examinations (Preserved Non-Lab Rows)</h3>
              <p className="txs tm mb14">
                Exam rows are captured from the syllabus but excluded from laboratory manual generation.
              </p>
              <div className="card p14 mb20" style={{ background: "#F8FAFC", borderRadius: 8 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {(syllabus.exams || []).map((ex, i) => (
                    <div key={i} className="fb fac" style={{ padding: "6px 10px", background: "#FFFFFF", borderRadius: 6, border: "1px solid #E2E8F0" }}>
                      <strong>📝 {ex.name}</strong>
                      <span className="badge b-purple txs">Follows Block: {ex.afterBlockId}</span>
                    </div>
                  ))}
                  {(!syllabus.exams || syllabus.exams.length === 0) && (
                    <div className="txs tm">No exam rows recorded in syllabus table.</div>
                  )}
                </div>
              </div>

              <h3 style={{ margin: "0 0 12px", fontSize: "1.05rem" }}>Official Signatories</h3>
              <div className="grid2" style={{ gap: 14 }}>
                <div>
                  <label className="txs fw7 tm block mb2">Prepared By (Faculty)</label>
                  <input
                    className="form-control"
                    value={syllabus.signatories?.preparedBy || ""}
                    onChange={(e) => updateSignatory("preparedBy", e.target.value)}
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Reviewed By (Program Head)</label>
                  <input
                    className="form-control"
                    value={syllabus.signatories?.reviewedBy || ""}
                    onChange={(e) => updateSignatory("reviewedBy", e.target.value)}
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Verified By (Dean)</label>
                  <input
                    className="form-control"
                    value={syllabus.signatories?.verifiedBy || ""}
                    onChange={(e) => updateSignatory("verifiedBy", e.target.value)}
                  />
                </div>
                <div>
                  <label className="txs fw7 tm block mb2">Approved By (VPAA)</label>
                  <input
                    className="form-control"
                    value={syllabus.signatories?.approvedBy || ""}
                    onChange={(e) => updateSignatory("approvedBy", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Merge Confirmation Modal */}
        {mergeConfirm && (
          <div
            className="modal-backdrop"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.5)",
              zIndex: 10001,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div className="card p20" style={{ maxWidth: 450, borderRadius: 10 }}>
              <h4 style={{ margin: "0 0 8px" }}>Merge Week Blocks?</h4>
              <p className="txs tm mb16">
                Are you sure you want to merge <strong>{mergeConfirm.labelA}</strong> and{" "}
                <strong>{mergeConfirm.labelB}</strong> into a single combined multi-week block?
              </p>
              <div className="fac gap10" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setMergeConfirm(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => mergeBlocks(mergeConfirm.idxA, mergeConfirm.idxB)}
                >
                  Confirm Merge
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div
          className="card-b fb fac"
          style={{
            padding: "16px 24px",
            borderTop: "1px solid #E2E8F0",
            background: "#F8FAFC",
          }}
        >
          <div className="txs tm" style={{ flex: 1 }}>
            <div>🔒 <em>Nothing is saved or usable for manual generation until you click 'Confirm Syllabus'.</em></div>
            {/* Raw Parsed Blocks Debug Panel */}
            <details style={{ marginTop: 8 }}>
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "#2563EB", fontSize: "0.78rem" }}>
                🛠️ View Raw Parsed Blocks (Debug Panel)
              </summary>
              <pre
                style={{
                  marginTop: 6,
                  padding: 10,
                  background: "#0F172A",
                  color: "#38BDF8",
                  borderRadius: 6,
                  fontSize: "0.72rem",
                  maxHeight: 180,
                  overflow: "auto",
                  lineHeight: 1.4,
                }}
              >
                {JSON.stringify(syllabus.weekBlocks, null, 2)}
              </pre>
            </details>
          </div>
          <div className="fac gap12">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Discard & Close
            </button>
            <button
              type="button"
              className="btn btn-success"
              style={{ fontWeight: 700, padding: "8px 20px" }}
              onClick={handleConfirm}
            >
              ✓ Confirm Syllabus (Version {syllabus.version})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
