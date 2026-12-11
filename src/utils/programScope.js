/**
 * Admin Program Scoping Helper
 * - Super Admin and Dean see all programs ("").
 * - Secretary and Program Head see only their assigned programCode (BSIT / BSCS).
 * - Legacy admin accounts without programCode default to all programs.
 */
export function getAdminProgramScope(user) {
  if (!user) return "";
  if (user.role === "super_admin") return "";
  const pos = String(user.position || "").trim().toLowerCase();
  if (pos === "dean") return "";
  const raw = String(user.programCode || "").trim().toUpperCase();
  if (!raw) return "";
  if (raw === "IT") return "BSIT";
  if (raw === "CS") return "BSCS";
  return raw;
}

export function matchesProgramScope(record, scopeCode) {
  if (!scopeCode) return true;
  if (!record) return false;
  if (String(record.position || "").trim().toLowerCase() === "dean") return true;

  const recProg = String(record.programCode || "").trim().toUpperCase();
  if (recProg) {
    const norm = recProg === "IT" ? "BSIT" : recProg === "CS" ? "BSCS" : recProg;
    return norm === scopeCode;
  }

  const code = String(record.courseCode || record.code || "").trim().toUpperCase();
  const dept = String(record.department || "").trim().toLowerCase();
  if (scopeCode === "BSCS") {
    return code.startsWith("CS") || code.startsWith("COSC") || dept.includes("computer science");
  }
  if (scopeCode === "BSIT") {
    return !code.startsWith("COSC") && !dept.includes("computer science");
  }
  return true;
}
