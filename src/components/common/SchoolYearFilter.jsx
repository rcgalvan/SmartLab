import { Calendar, Lock } from "lucide-react";
import { getActiveSchoolYear, getActiveSemester } from "../../dataLayer";

/**
 * Read-only Academic Term indicator for Admin, Faculty, and Student portals.
 * Only Super Admin can modify the active School Year and Semester.
 */
export default function SchoolYearFilter({
  label = "Academic Term:",
  compact = false,
}) {
  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();
  const termLabel = `SY ${activeSY?.schoolYearName || "2026–2027"}, ${activeSemester}`;

  return (
    <div
      className="school-year-filter-bar"
      title="Active Academic Year and Semester (managed by Super Admin)"
      style={{
        display: "inline-flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
        background: "#F8FAFC",
        border: "1.5px solid #cbd5e1",
        borderRadius: 10,
        padding: compact ? "4px 10px" : "6px 14px",
      }}
    >
      <Calendar size={15} strokeWidth={2} style={{ color: "#2D5F9F" }} aria-hidden="true" />
      <span
        style={{
          fontSize: compact ? "0.78rem" : "0.84rem",
          fontWeight: 600,
          color: "#475569",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: compact ? "0.82rem" : "0.88rem",
          fontWeight: 700,
          color: "#10213F",
          whiteSpace: "nowrap",
        }}
      >
        {termLabel}
      </span>
      <Lock size={13} strokeWidth={2} style={{ color: "#64748b" }} aria-hidden="true" />
    </div>
  );
}
