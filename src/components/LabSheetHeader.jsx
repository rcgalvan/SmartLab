import React from "react";
import STILabManualHeader from "./common/STILabManualHeader";

/**
 * LabSheetHeader Component
 * Displays official STI West Negros University Course Content & Lab Sheet Header
 * showing Course Code, Title, Assessment Task Name, Week, Lab Hours, Topic,
 * Subtopics, and Learning Objectives with Course Outcome (CO) badges.
 */
export default function LabSheetHeader({ header, labMeta, defaultSubject, defaultTopic, isInstructorCopy = false }) {
  // If neither header nor labMeta is passed, create standard fallback from subject/topic
  const h = header || {
    courseCode: defaultSubject?.courseCode || defaultSubject?.code || "",
    courseTitle: defaultSubject?.name || "",
    credit: defaultSubject?.credit || "",
    prerequisite: defaultSubject?.prerequisite || "None",
  };

  const meta = labMeta || {
    assessmentTask: "",
    week: "",
    labHours: 0,
    topic: defaultTopic?.title || "",
    subtopics: [],
    teachingActivity: "",
    learningObjectives: [],
    programOutcomes: [],
  };

  return (
    <div className="card mb20" style={{ border: "1.5px solid var(--b1)", boxShadow: "var(--s2)", overflow: "hidden" }}>
      {/* Official STI WNU CICT Letterhead Header */}
      <div style={{ background: "#ffffff", padding: "16px 20px 6px" }}>
        <STILabManualHeader
          courseCode={h.courseCode || "INTE1015"}
          isInstructorCopy={isInstructorCopy}
          style={{ marginBottom: 0 }}
        />
      </div>

      {/* STI WNU CICT Header Stripe */}
      <div
        style={{
          background: "linear-gradient(135deg, var(--pd) 0%, var(--p) 60%, var(--ac) 100%)",
          color: "#fff",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: ".72rem", textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.85, fontWeight: 700 }}>
            STI West Negros University • CICT • BSIT Official Syllabus Lab Sheet
          </div>
          <h2 style={{ margin: "4px 0 0", color: "#fff", fontSize: "1.35rem", fontWeight: 800 }}>
            {h.courseCode} — {h.courseTitle}
          </h2>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {meta.assessmentTask && (
            <span
              style={{
                background: "rgba(255,255,255,0.22)",
                color: "#fff",
                fontWeight: 700,
                fontSize: ".82rem",
                padding: "6px 12px",
                borderRadius: "var(--r1)",
                backdropFilter: "blur(4px)",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              📑 {meta.assessmentTask}
            </span>
          )}
          {meta.week && (
            <span
              style={{
                background: "rgba(255,255,255,0.22)",
                color: "#fff",
                fontWeight: 700,
                fontSize: ".82rem",
                padding: "6px 12px",
                borderRadius: "var(--r1)",
                backdropFilter: "blur(4px)",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              🗓️ {meta.week}
            </span>
          )}
          {meta.labHours !== undefined && meta.labHours !== null && meta.labHours !== 0 && (
            <span
              style={{
                background: "rgba(255,255,255,0.22)",
                color: "#fff",
                fontWeight: 700,
                fontSize: ".82rem",
                padding: "6px 12px",
                borderRadius: "var(--r1)",
                backdropFilter: "blur(4px)",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              ⏱️ {String(meta.labHours).toLowerCase().includes("hr") || String(meta.labHours).toLowerCase().includes("hour")
                ? meta.labHours
                : `${meta.labHours} ${Number(meta.labHours) === 1 ? "Hour" : "Hours"}`}
            </span>
          )}
        </div>
      </div>

      <div className="card-b" style={{ padding: "18px 22px", background: "#fff" }}>
        {/* Course Info Sub-header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
            padding: "12px 14px",
            background: "var(--bgl)",
            borderRadius: "var(--r2)",
            border: "1px solid var(--b0)",
            marginBottom: 16,
            fontSize: ".82rem",
          }}
        >
          <div>
            <span style={{ color: "var(--t2)", display: "block", fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase" }}>Credit Units</span>
            <strong style={{ color: "var(--t0)" }}>{h.credit || "2 units lec, 1 unit lab"}</strong>
          </div>
          <div>
            <span style={{ color: "var(--t2)", display: "block", fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase" }}>Pre-requisite</span>
            <strong style={{ color: "var(--t0)" }}>{h.prerequisite || "None"}</strong>
          </div>
          <div>
            <span style={{ color: "var(--t2)", display: "block", fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase" }}>Teaching & Learning Activity</span>
            <strong style={{ color: "var(--p)" }}>{meta.teachingActivity || "Lecture-Demonstration"}</strong>
          </div>
          <div>
            <span style={{ color: "var(--t2)", display: "block", fontSize: ".72rem", fontWeight: 700, textTransform: "uppercase" }}>Mapped BSIT Outcomes</span>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 2 }}>
              {(meta.programOutcomes || ["IT01", "IT05", "IT07"]).map((po) => (
                <span key={po} className="badge b-blue" style={{ fontSize: ".7rem", padding: "2px 6px" }}>
                  {po}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Main Topic & Subtopics */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: ".78rem", fontWeight: 700, color: "var(--t2)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Syllabus Topic:
            </span>
            <h3 style={{ margin: 0, fontSize: "1.15rem", color: "var(--t0)", fontWeight: 800 }}>
              {meta.topic || defaultTopic?.title}
            </h3>
          </div>

          {meta.subtopics && meta.subtopics.length > 0 && (
            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: ".75rem", fontWeight: 600, color: "var(--t2)" }}>Subtopics:</span>
              {meta.subtopics.map((sub, i) => (
                <span
                  key={i}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "var(--px)",
                    color: "var(--p)",
                    border: "1px solid var(--b1)",
                    borderRadius: 14,
                    padding: "3px 10px",
                    fontSize: ".78rem",
                    fontWeight: 600,
                  }}
                >
                  • {sub}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Course Learning Outcomes (CO) Section */}
        {(() => {
          const rawOutcomes = labMeta?.learningOutcomes || defaultTopic?.learningOutcomes || defaultSubject?.learningOutcomes;
          const courseOutcomes = Array.isArray(rawOutcomes)
            ? rawOutcomes
            : typeof rawOutcomes === "string" && rawOutcomes.trim()
            ? rawOutcomes.split("\n").map(s => s.trim()).filter(Boolean)
            : [];
          if (courseOutcomes.length === 0) return null;
          return (
            <div style={{ borderTop: "1px solid var(--b0)", paddingTop: 14, marginBottom: 14 }}>
              <div style={{ fontSize: ".82rem", fontWeight: 700, color: "var(--t1)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <span>🎯</span>
                <span>Course Learning Outcomes (CO)</span>
                <span className="badge b-purple" style={{ fontSize: ".68rem", padding: "1px 6px" }}>{courseOutcomes.length} COs</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {courseOutcomes.map((coText, idx) => {
                  const match = coText.match(/^(CO\d+)[\.\:\s]+(.*)/i);
                  const tag = match ? match[1].toUpperCase() : `CO${idx + 1}`;
                  const body = match ? match[2] : coText;
                  return (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 10,
                        padding: "8px 12px",
                        background: "rgba(30, 58, 138, 0.04)",
                        borderRadius: "var(--r1)",
                        border: "1px solid rgba(30, 58, 138, 0.12)",
                      }}
                    >
                      <span
                        style={{
                          background: "var(--p)",
                          color: "#fff",
                          fontWeight: 800,
                          fontSize: ".72rem",
                          padding: "2px 8px",
                          borderRadius: 4,
                          flexShrink: 0,
                          marginTop: 1,
                        }}
                      >
                        {tag}
                      </span>
                      <div style={{ flex: 1, fontSize: ".84rem", color: "var(--t1)", lineHeight: 1.45 }}>
                        {body}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Learning Objectives with Course Outcome Badges */}
        {meta.learningObjectives && meta.learningObjectives.length > 0 && (
          <div style={{ borderTop: "1px solid var(--b0)", paddingTop: 14 }}>
            <div style={{ fontSize: ".82rem", fontWeight: 700, color: "var(--t1)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <span>🔬</span>
              <span>Course Content Learning Objectives (LO)</span>
              <span className="badge b-blue" style={{ fontSize: ".68rem", padding: "1px 6px" }}>{meta.learningObjectives.length} LOs</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {meta.learningObjectives.map((lo, idx) => {
                const num = lo.no || idx + 1;
                const coTag = lo.co ? (lo.co.startsWith("CO") ? lo.co : `CO${lo.co}`) : `CO${num}`;
                return (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "8px 12px",
                      background: "var(--bgl)",
                      borderRadius: "var(--r1)",
                      border: "1px solid var(--b0)",
                    }}
                  >
                    <span
                      style={{
                        background: "var(--s)",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: ".7rem",
                        padding: "2px 7px",
                        borderRadius: 4,
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      LO {num}
                    </span>
                    <span
                      className="badge b-purple"
                      style={{
                        fontWeight: 800,
                        fontSize: ".72rem",
                        padding: "2px 8px",
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      {coTag}
                    </span>
                    <div style={{ flex: 1, fontSize: ".84rem", color: "var(--t1)", lineHeight: 1.5 }}>
                      {lo.text || lo.objective}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
