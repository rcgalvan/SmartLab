import React from "react";
import stiWnuLogo from "../../assets/sti-wnu-logo.png";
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
            src={stiWnuLogo}
            alt="STI West Negros University"
            style={{
              height: 54,
              width: "auto",
              objectFit: "contain",
              display: "block",
              flexShrink: 0,
            }}
          />
          <div style={{ lineHeight: 1.25, color: "#1F4E79" }}>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{CICT_STATEMENTS.college}</div>
            <div style={{ fontSize: "11.5px" }}>{CICT_STATEMENTS.address}</div>
            <div style={{ fontSize: "11.5px" }}>Tel. {CICT_STATEMENTS.telephone}</div>
          </div>
        </div>

        {/* Top Right: Course Code */}
        <div style={{ textAlign: "right" }}>
          {courseCode && (
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#000000" }}>
              {String(courseCode).toUpperCase()}
            </div>
          )}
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
