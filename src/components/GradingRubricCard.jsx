import React, { useState } from "react";
import { OFFICIAL_RUBRICS } from "../constants/syllabusConfig";

/**
 * GradingRubricCard Component
 * Displays a collapsible grading rubric card following the STI WNU 4/3/2/1/0 scale.
 * Defaults to collapsed state, expandable by instructor or student.
 */
export default function GradingRubricCard({ rubric, isHardware = false }) {
  const [open, setOpen] = useState(false);

  // Use provided rubric array or choose default based on subject type
  const rubricList =
    Array.isArray(rubric) && rubric.length > 0
      ? rubric
      : isHardware
      ? OFFICIAL_RUBRICS.HARDWARE
      : OFFICIAL_RUBRICS.PROGRAMMING;

  const scaleHeaders = [
    { score: "4", label: "Exemplary", bg: "#F0FDF4", border: "#86EFAC", color: "var(--ok)" },
    { score: "3", label: "Acceptable", bg: "#EFF6FF", border: "#93C5FD", color: "var(--p)" },
    { score: "2", label: "Developing", bg: "#FFFBEB", border: "#FCD34D", color: "var(--warn)" },
    { score: "1", label: "Beginning", bg: "#FEF2F2", border: "#FCA5A5", color: "var(--err)" },
    { score: "0", label: "No Output", bg: "#F8FAFC", border: "#CBD5E1", color: "var(--t2)" },
  ];

  return (
    <div className="card mb20" style={{ border: "1px solid var(--b0)" }}>
      {/* Clickable Header for Collapsing */}
      <div
        className="card-h"
        onClick={() => setOpen(!open)}
        style={{
          cursor: "pointer",
          userSelect: "none",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "16px 20px",
          background: open ? "var(--bgl)" : "#fff",
          transition: "var(--tr)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: "1.3rem" }}>📊</span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
              Official Laboratory Grading Rubric (4/3/2/1/0 Scale)
            </h3>
            <p className="txs tl mt4" style={{ margin: 0 }}>
              Performance standards and criterion descriptors aligned with STI WNU BSIT syllabi.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ gap: 6, pointerEvents: "none" }}
        >
          <span>{open ? "Hide Rubric ▲" : "View Rubric ▼"}</span>
        </button>
      </div>

      {/* Expanded Table Content */}
      {open && (
        <div className="card-b" style={{ padding: "18px 20px", borderTop: "1px solid var(--b0)" }}>
          <div className="tbl-wrap" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".82rem" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--b0)", background: "var(--bgl)" }}>
                  <th style={{ textAlign: "left", padding: "10px 12px", width: "18%" }}>Criteria</th>
                  {scaleHeaders.map((col) => (
                    <th key={col.score} style={{ textAlign: "left", padding: "10px 12px", width: "16.4%" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <span
                          style={{
                            background: col.bg,
                            border: `1px solid ${col.border}`,
                            color: col.color,
                            fontWeight: 800,
                            padding: "2px 7px",
                            borderRadius: 4,
                            fontSize: ".75rem",
                          }}
                        >
                          {col.score}
                        </span>
                        <span style={{ fontWeight: 700, color: "var(--t0)" }}>{col.label}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rubricList.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid var(--b0)" }}>
                    <td style={{ padding: "12px", fontWeight: 700, color: "var(--p)", verticalAlign: "top" }}>
                      {item.criteria}
                    </td>
                    {scaleHeaders.map((col) => (
                      <td
                        key={col.score}
                        style={{
                          padding: "12px",
                          color: "var(--t1)",
                          lineHeight: 1.5,
                          fontSize: ".8rem",
                          verticalAlign: "top",
                        }}
                      >
                        {item.scale?.[col.score] || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="txs tl mt12" style={{ color: "var(--t2)", display: "flex", alignItems: "center", gap: 6 }}>
            <span>ℹ️</span>
            <span>
              Scale: 4 = Exemplary (100%), 3 = Acceptable (75%), 2 = Developing (50%), 1 = Beginning (&lt;50%), 0 = No Output.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
