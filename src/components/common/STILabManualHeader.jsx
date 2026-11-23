import React from "react";
import { STI_LETTERHEAD } from "../../services/stiLetterhead";

/**
 * Official STI West Negros University CICT Laboratory Manual Header Component
 * Directly renders the official STI WNU CICT header image provided by the user.
 */
export default function STILabManualHeader({
  courseCode = "INTE1015",
  isInstructorCopy = false,
  style = {},
}) {
  return (
    <div className="sti-lab-manual-header" style={{ marginBottom: 16, ...style }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          paddingBottom: 10,
          borderBottom: "2px solid #0056b3",
        }}
      >
        {/* Left: Official STI CICT Header Logo & Text (Copied directly from official manual) */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <img
            src={STI_LETTERHEAD}
            alt="STI West Negros University - College of Information and Communications Technology"
            style={{
              height: 52,
              maxWidth: "100%",
              width: "auto",
              objectFit: "contain",
              display: "block",
            }}
          />
        </div>

        {/* Right: Document Type & Copy Designation */}
        <div style={{ textAlign: "right", minWidth: 160 }}>
          <div
            style={{
              color: "#0056b3",
              fontWeight: 900,
              fontSize: "1.25rem",
              letterSpacing: "0.03em",
              textTransform: "uppercase",
            }}
          >
            LABORATORY MANUAL
          </div>
          <div
            style={{
              color: "#334155",
              fontWeight: 800,
              fontSize: "0.95rem",
              marginTop: 1,
              letterSpacing: "0.02em",
            }}
          >
            {courseCode.toUpperCase()}
          </div>
          <div
            style={{
              color: "#64748b",
              fontWeight: 700,
              fontSize: "0.75rem",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              marginTop: 1,
            }}
          >
            {isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY"}
          </div>
        </div>
      </div>
    </div>
  );
}
