import { Calendar, Settings } from "lucide-react";
import { getSchoolYears, getActiveSchoolYear } from "../../dataLayer";

export default function SchoolYearFilter({
  selectedYearId,
  onChange,
  onManage,
  showManageButton = false,
  showAllOption = false,
  label = "School Year:",
  compact = false,
}) {
  const schoolYears = getSchoolYears();
  const activeSY = getActiveSchoolYear();
  const currentId = selectedYearId === "ALL" ? "ALL" : selectedYearId || activeSY?.id || (schoolYears[0]?.id ?? "");

  const handleChange = (e) => {
    const val = e.target.value;
    if (val === "ALL") {
      if (onChange) onChange({ id: "ALL", schoolYearName: "All School Years", isAll: true });
      return;
    }
    const found = schoolYears.find((sy) => String(sy.id) === String(val) || sy.schoolYearName === val);
    if (onChange && found) onChange(found);
  };

  return (
    <div
      className="school-year-filter-bar"
      style={{
        display: "inline-flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 10,
        background: "#ffffff",
        border: "1.5px solid #cbd5e1",
        borderRadius: 12,
        padding: compact ? "4px 10px" : "6px 14px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      <span
        style={{
          fontSize: compact ? "0.78rem" : "0.84rem",
          fontWeight: 700,
          color: "#1e293b",
          display: "flex",
          alignItems: "center",
          gap: 6,
          whiteSpace: "nowrap",
        }}
      >
        <Calendar size={15} strokeWidth={2} style={{ color: "#2D5F9F" }} aria-hidden="true" /> {label}
      </span>

      <select
        value={currentId}
        onChange={handleChange}
        style={{
          padding: compact ? "4px 10px" : "6px 12px",
          border: "1.5px solid #2D5F9F",
          borderRadius: 8,
          fontSize: compact ? "0.82rem" : "0.88rem",
          fontWeight: 700,
          color: "#10213F",
          background: "#F0F4FA",
          cursor: "pointer",
          outline: "none",
        }}
      >
        {showAllOption && (
          <option value="ALL">All School Years</option>
        )}
        {schoolYears.map((sy) => (
          <option key={sy.id} value={sy.id}>
            {sy.schoolYearName} {sy.isActive ? "★ (Active)" : ""}
          </option>
        ))}
      </select>

      {showManageButton && onManage && (
        <button
          type="button"
          onClick={onManage}
          className="btn btn-outline btn-sm"
          style={{
            fontSize: "0.78rem",
            padding: "5px 11px",
            borderRadius: 8,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
          }}
          title="Create or set active school years"
        >
          <Settings size={13} strokeWidth={2} aria-hidden="true" /> Manage School Years
        </button>
      )}
    </div>
  );
}

