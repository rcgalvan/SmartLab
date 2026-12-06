import React from "react";
import { STI_LETTERHEAD } from "../../services/stiLetterhead";
import { CICT_STATEMENTS } from "../../constants/syllabusConfig";

/**
 * Official STI West Negros University CICT Header Component
 * Matches the reference syllabus PDFs: STI WNU logo at top left,
 * College of Information and Communications Technology name, address, and telephone beside it,
 * followed by a centered bold document title.
 */
export default function STILabManualHeader({
  courseCode = "",
  title = "LABORATORY MANUAL",
  isInstructorCopy = false,
  style = {},
}) {
  return (
    <div className="sti-lab-manual-header" style={{ marginBottom: 10, fontFamily: "Calibri, Arial, sans-serif", ...style }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 14,
          paddingBottom: 6,
        }}
      >
        {/* Top Left: STI WNU Logo + CICT College Name, Address & Telephone */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img
            src={STI_LETTERHEAD}
            alt="STI West Negros University"
            style={{
              height: 54,
              maxWidth: "100%",
              width: "auto",
              objectFit: "contain",
              display: "block",
            }}
          />
          <div style={{ lineHeight: 1.25, color: "#1e3a8a" }}>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{CICT_STATEMENTS.college}</div>
            <div style={{ fontSize: "11.5px" }}>{CICT_STATEMENTS.address}</div>
            <div style={{ fontSize: "11.5px" }}>Tel. {CICT_STATEMENTS.telephone}</div>
          </div>
        </div>

        {/* Top Right: Copy Version Indicator */}
        <div style={{ textAlign: "right" }}>
          {courseCode && (
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#000000" }}>
              {String(courseCode).toUpperCase()}
            </div>
          )}
          <div style={{ fontSize: "10.5px", fontWeight: 700, color: isInstructorCopy ? "#92400e" : "#1e40af" }}>
            {isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY"}
          </div>
        </div>
      </div>

      {/* Centered Bold Title */}
      <div
        style={{
          textAlign: "center",
          fontWeight: "bold",
          fontSize: "15px",
          letterSpacing: "0.03em",
          color: "#000000",
          marginTop: 4,
          textTransform: "uppercase",
        }}
      >
        {title}
      </div>
    </div>
  );
}
