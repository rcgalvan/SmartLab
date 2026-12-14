import { useState, useEffect } from "react";
import ConfirmModal from "./common/ConfirmModal";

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
  const [mergeConfirm, setMergeConfirm] = useState(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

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
    <div className="modal-bg">
      <div className="modal" style={{ maxWidth: 980, width: "100%" }}>
        {/* Modal Header (matches SmartLab standard .modal-h) */}
        <div className="modal-h">
          <div>
            <div className="fac gap8 mb4" style={{ flexWrap: "wrap" }}>
              <span className="badge b-blue">Syllabus Review</span>
              <span className="badge b-purple">Version {syllabus.version}</span>
              <span className="txs tm">
                {syllabus.fileName} • {syllabus.weekBlocks?.length || 0} Week Blocks • {syllabus.exams?.length || 0} Exams
              </span>
            </div>
            <h3 style={{ margin: 0 }}>
              {syllabus.course.code} — {syllabus.course.title}
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close syllabus review dialog"
          >
            ×
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="modal-b">
          {/* Warning Callouts Banner */}
          {syllabus.warnings && syllabus.warnings.length > 0 && (
            <div className="alert al-warn mb14">
              <div className="fw7 mb4">
                {syllabus.warnings.length} Parser Warning{syllabus.warnings.length !== 1 ? "s" : ""} Flagged for Review
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.82rem", lineHeight: 1.45 }}>
                {syllabus.warnings.map((w, i) => (
                  <li key={i}>
                    <strong style={{ textTransform: "capitalize" }}>[{w.field}]:</strong> {w.issue}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Nav Tabs (matches SmartLab .mode-tabs) */}
          <div className="mode-tabs mb16" style={{ flexWrap: "wrap" }}>
            <button
              type="button"
              className={"mode-tab" + (activeTab === "blocks" ? " active" : "")}
              onClick={() => setActiveTab("blocks")}
            >
              Week Blocks ({syllabus.weekBlocks?.length || 0})
            </button>
            <button
              type="button"
              className={"mode-tab" + (activeTab === "course" ? " active" : "")}
              onClick={() => setActiveTab("course")}
            >
              Course Header & Details
            </button>
            <button
              type="button"
              className={"mode-tab" + (activeTab === "cos" ? " active" : "")}
              onClick={() => setActiveTab("cos")}
            >
              Course Outcomes ({syllabus.courseOutcomes?.length || 0})
            </button>
            <button
              type="button"
              className={"mode-tab" + (activeTab === "exams" ? " active" : "")}
              onClick={() => setActiveTab("exams")}
            >
              Exam Rows & Signatories
            </button>
          </div>

          {/* TAB 1: Week Blocks */}
          {activeTab === "blocks" && (
            <div>
              <div className="fb fac mb14" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h4 style={{ margin: 0 }}>Syllabus Week Blocks</h4>
                  <p className="txs tm mt2">
                    Review, edit, add, or merge blocks. Every block generates its own weekly activity.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => addBlock()}
                >
                  + Add Week Block
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {syllabus.weekBlocks.map((b, idx) => {
                  const isGarbled =
                    (b.assessmentTasks || []).some((a) => /\b0\d\s*(?:Quiz|Performance Task)/i.test(a) || /NEEDS VERIFICATION/i.test(a));
                  const isMerged = b.learningObjectives && b.learningObjectives.length > 1;

                  return (
                    <div
                      key={b.id || idx}
                      className="card"
                      style={{
                        border: isGarbled ? "1.5px solid #F59E0B" : "1px solid var(--b1)",
                        background: isGarbled ? "#FFFBEB" : "#FFFFFF",
                      }}
                    >
                      <div className="card-b" style={{ padding: "14px 16px" }}>
                        <div className="fb fac mb12" style={{ flexWrap: "wrap", gap: 8 }}>
                          <div className="fac gap8" style={{ flexWrap: "wrap" }}>
                            <span className="badge b-blue fw7">
                              Block #{idx + 1}: {b.weeksLabel}
                            </span>
                            <select
                              className="fc"
                              style={{ width: "auto", fontSize: "0.8rem", padding: "4px 10px", fontWeight: 600 }}
                              value={b.type || "laboratory"}
                              onChange={(e) => updateBlock(b.id, "type", e.target.value)}
                            >
                              <option value="laboratory">Laboratory (Manual)</option>
                              <option value="lecture">Lecture (Activity Sheet)</option>
                            </select>
                            <span className="badge b-gray">{b.hours || 3} hrs</span>
                            {isMerged && (
                              <span className="badge b-purple">
                                {b.learningObjectives.length} LOs Mapped
                              </span>
                            )}
                            {isGarbled && (
                              <span className="badge b-amber">
                                Needs Verification
                              </span>
                            )}
                          </div>

                          <div className="fac gap6">
                            {idx < syllabus.weekBlocks.length - 1 && (
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={() => setMergeConfirm({ idxA: idx, idxB: idx + 1, labelA: b.weeksLabel, labelB: syllabus.weekBlocks[idx + 1].weeksLabel })}
                                title="Merge with next week block"
                              >
                                Merge Next
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              style={{ color: "#dc2626" }}
                              onClick={() => deleteBlock(b.id)}
                              title="Remove week block"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Editable Week Details */}
                        <div className="grid2" style={{ gap: 12, marginBottom: 10 }}>
                          <div className="fg" style={{ marginBottom: 0 }}>
                            <label className="fl">Week Label</label>
                            <input
                              className="fc"
                              value={b.weeksLabel || ""}
                              onChange={(e) => updateBlock(b.id, "weeksLabel", e.target.value)}
                            />
                          </div>
                          <div className="fg" style={{ marginBottom: 0 }}>
                            <label className="fl">Topics (comma or bullet separated)</label>
                            <input
                              className="fc"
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
                        <div className="fg" style={{ marginBottom: 10 }}>
                          <label className="fl">Learning Objectives (LOs)</label>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            {(b.learningObjectives || []).map((lo, loIdx) => (
                              <div key={lo.id || loIdx} className="fac gap8">
                                <span className="badge b-blue" style={{ minWidth: 46, justifyContent: "center" }}>
                                  {lo.id || `LO${loIdx + 1}`}
                                </span>
                                <input
                                  className="fc"
                                  style={{ flex: 1 }}
                                  value={lo.text || ""}
                                  onChange={(e) => {
                                    const updatedLOs = [...b.learningObjectives];
                                    updatedLOs[loIdx] = { ...updatedLOs[loIdx], text: e.target.value };
                                    updateBlock(b.id, "learningObjectives", updatedLOs);
                                  }}
                                />
                                <input
                                  className="fc"
                                  style={{ width: 90, fontWeight: 700, textAlign: "center" }}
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
                          <div className="fg" style={{ marginBottom: 0 }}>
                            <label className="fl">Teaching Activities</label>
                            <input
                              className="fc"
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
                          <div className="fg" style={{ marginBottom: 0 }}>
                            <label className="fl">Assessment Tasks</label>
                            <input
                              className="fc"
                              style={isGarbled ? { borderColor: "#F59E0B", background: "#FEF3C7" } : undefined}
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
              <h4 style={{ margin: "0 0 12px" }}>Course Information</h4>
              <div className="grid2" style={{ gap: 12, marginBottom: 12 }}>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Course Code *</label>
                  <input
                    className="fc"
                    value={syllabus.course.code || ""}
                    onChange={(e) => updateCourseField("code", e.target.value)}
                    required
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Course Title *</label>
                  <input
                    className="fc"
                    value={syllabus.course.title || ""}
                    onChange={(e) => updateCourseField("title", e.target.value)}
                    required
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Credit Units</label>
                  <input
                    className="fc"
                    value={syllabus.course.units || ""}
                    onChange={(e) => updateCourseField("units", e.target.value)}
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Prerequisite</label>
                  <input
                    className="fc"
                    value={syllabus.course.prerequisite || ""}
                    onChange={(e) => updateCourseField("prerequisite", e.target.value)}
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Lecture Hours per Week</label>
                  <input
                    type="number"
                    className="fc"
                    value={syllabus.course.lectureHours || 2}
                    onChange={(e) => updateCourseField("lectureHours", Number(e.target.value))}
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Laboratory Hours per Week</label>
                  <input
                    type="number"
                    className="fc"
                    value={syllabus.course.labHours || 3}
                    onChange={(e) => updateCourseField("labHours", Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="fg" style={{ marginBottom: 0 }}>
                <label className="fl">Course Description</label>
                <textarea
                  className="fc"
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
              <div className="fb fac mb14" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h4 style={{ margin: 0 }}>Course Outcomes (COs)</h4>
                  <p className="txs tm mt2">
                    Official Course Outcomes assessed in this subject. Each laboratory activity maps back to these outcomes.
                  </p>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={addCO}>
                  + Add CO
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {(syllabus.courseOutcomes || []).map((co, idx) => (
                  <div key={co.id || idx} className="card">
                    <div className="card-b" style={{ padding: "10px 14px" }}>
                      <div className="fac gap10">
                        <input
                          className="fc"
                          style={{ width: 84, fontWeight: 700, textAlign: "center" }}
                          value={co.id || `CO${idx + 1}`}
                          onChange={(e) => updateCO(idx, "id", e.target.value)}
                        />
                        <input
                          className="fc"
                          style={{ flex: 1 }}
                          value={co.text || ""}
                          onChange={(e) => updateCO(idx, "text", e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          style={{ color: "#dc2626" }}
                          onClick={() => deleteCO(idx)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Exams & Signatories */}
          {activeTab === "exams" && (
            <div>
              <h4 style={{ margin: "0 0 6px" }}>Major Examinations (Preserved Non-Lab Rows)</h4>
              <p className="txs tm mb12">
                Exam rows are captured from the syllabus but excluded from laboratory manual generation.
              </p>
              <div className="card mb18" style={{ background: "#F8FAFC" }}>
                <div className="card-b" style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
                  {(syllabus.exams || []).map((ex, i) => (
                    <div key={i} className="fb fac" style={{ padding: "8px 12px", background: "#FFFFFF", borderRadius: 6, border: "1px solid var(--b0)" }}>
                      <strong>{ex.name}</strong>
                      <span className="badge b-purple">Follows Block: {ex.afterBlockId}</span>
                    </div>
                  ))}
                  {(!syllabus.exams || syllabus.exams.length === 0) && (
                    <div className="txs tm">No exam rows recorded in syllabus table.</div>
                  )}
                </div>
              </div>

              <h4 style={{ margin: "0 0 12px" }}>Official Signatories</h4>
              <div className="grid2" style={{ gap: 12 }}>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Prepared By (Faculty)</label>
                  <input
                    className="fc"
                    value={syllabus.signatories?.preparedBy || ""}
                    onChange={(e) => updateSignatory("preparedBy", e.target.value)}
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Reviewed By (Program Head)</label>
                  <input
                    className="fc"
                    value={syllabus.signatories?.reviewedBy || ""}
                    onChange={(e) => updateSignatory("reviewedBy", e.target.value)}
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Verified By (Dean)</label>
                  <input
                    className="fc"
                    value={syllabus.signatories?.verifiedBy || ""}
                    onChange={(e) => updateSignatory("verifiedBy", e.target.value)}
                  />
                </div>
                <div className="fg" style={{ marginBottom: 0 }}>
                  <label className="fl">Approved By (VPAA)</label>
                  <input
                    className="fc"
                    value={syllabus.signatories?.approvedBy || ""}
                    onChange={(e) => updateSignatory("approvedBy", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Footer Actions */}
        <div className="modal-f fb" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="txs tm">
            Nothing is saved until you click <strong>Confirm Syllabus</strong>.
          </div>
          <div className="fac gap8">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Discard & Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConfirm}
            >
              Confirm Syllabus (Version {syllabus.version})
            </button>
          </div>
        </div>
      </div>

      {/* Merge Confirmation Modal */}
      <ConfirmModal
        open={!!mergeConfirm}
        onClose={() => setMergeConfirm(null)}
        onConfirm={() => mergeBlocks(mergeConfirm.idxA, mergeConfirm.idxB)}
        title="Merge Week Blocks?"
        message={`Are you sure you want to merge ${mergeConfirm?.labelA || ""} and ${mergeConfirm?.labelB || ""} into a single combined multi-week block?`}
        confirmLabel="Confirm Merge"
      />
    </div>
  );
}
