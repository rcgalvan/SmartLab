// Export filename and week label formatting helpers
// Kept separate from jspdf/docx export services to avoid heavy bundle overhead on pages that only compute filenames

export function formatWeekLabelForFilename(weekLabel) {
  if (!weekLabel) return "";
  const clean = String(weekLabel).trim();
  const rangeMatch = clean.match(/(?:weeks?|w)?\s*(\d+)\s*[-_]\s*(\d+)/i);
  if (rangeMatch) {
    const s = rangeMatch[1].padStart(2, "0");
    const e = rangeMatch[2].padStart(2, "0");
    return `Weeks${s}-${e}`;
  }
  const singleMatch = clean.match(/(?:weeks?|w)?\s*(\d+)/i);
  if (singleMatch) {
    const s = singleMatch[1].padStart(2, "0");
    return `Weeks${s}`;
  }
  return clean.replace(/\s+/g, "");
}

/**
 * Generates standardized filename:
 * e.g. INTE1015_Weeks06-07_LabManual_INSTRUCTOR_VERSION_WITH_ANSWER_KEY.docx
 *      INTE1015_Weeks06-07_LabManual_STUDENT_VERSION_WITHOUT_ANSWER_KEY.docx
 */
export function getExportFilename({
  courseCode = "BSIT",
  assessmentTask = "LabExercise",
  section = "Complete",
  isInstructorCopy = false,
  extension = "docx",
  weekLabel = "",
}) {
  const sanitize = (str, fallback = "") =>
    String(str || fallback)
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .replace(/_+/g, "_");

  const code = sanitize(courseCode, "BSIT") || "BSIT";
  const assessment = sanitize(assessmentTask, "LabExercise") || "LabExercise";
  const sec = sanitize(section, "Complete") || "Complete";
  const version = isInstructorCopy
    ? "INSTRUCTOR_VERSION_WITH_ANSWER_KEY"
    : "STUDENT_VERSION_WITHOUT_ANSWER_KEY";

  const weekPart = weekLabel ? `_${formatWeekLabelForFilename(weekLabel)}` : "";
  const ext = extension ? (extension.startsWith(".") ? extension : `.${extension}`) : ".docx";

  return `${code}${weekPart}_${assessment}_${sec}_${version}${ext}`;
}
