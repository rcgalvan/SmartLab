/**
 * Curriculum Mapping, Prerequisite Validation & Unit Calculation Utilities
 * Reads dynamically from Firestore subjects (no hardcoded subject catalog).
 */

export const YEAR_LEVELS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
export const SEMESTERS = ["1st Semester", "2nd Semester"];
export const STANDING_PREREQUISITES = [
  "3rd year standing",
  "4th year standing",
  "Candidate for Graduation",
];

export function parseYearLevelNum(yearLevel) {
  const s = String(yearLevel || "").toLowerCase();
  if (s.includes("1")) return 1;
  if (s.includes("2")) return 2;
  if (s.includes("3")) return 3;
  if (s.includes("4")) return 4;
  return 99;
}

export function parseSemesterNum(semester) {
  const s = String(semester || "").toLowerCase();
  if (s.includes("1")) return 1;
  if (s.includes("2")) return 2;
  return 99;
}

export function extractYearAndSemester(subject) {
  if (subject?.yearLevel && subject?.semester) {
    return {
      yearLevel: subject.yearLevel,
      semester: subject.semester,
      yearLevelNum: subject.yearLevelNum || parseYearLevelNum(subject.yearLevel),
      semesterNum: subject.semesterNum || parseSemesterNum(subject.semester),
    };
  }
  const ys = String(subject?.yearSemester || "");
  const parts = ys.split(",").map((p) => p.trim());
  const yearLevel = parts[0] || "1st Year";
  const semester = parts[1] || "1st Semester";
  return {
    yearLevel,
    semester,
    yearLevelNum: parseYearLevelNum(yearLevel),
    semesterNum: parseSemesterNum(semester),
  };
}

export function getTermRank(yearLevel, semester) {
  const y = parseYearLevelNum(yearLevel);
  const s = parseSemesterNum(semester);
  if (y === 99 || s === 99) return 999;
  return (y - 1) * 2 + s;
}

export function normalizeCode(code) {
  return String(code || "")
    .replace(/\s+/g, "")
    .trim()
    .toUpperCase();
}

export function formatCreditString(lecUnits, labUnits) {
  const lec = Number(lecUnits) || 0;
  const lab = Number(labUnits) || 0;
  const parts = [];
  if (lec > 0) parts.push(`${lec} ${lec === 1 ? "unit" : "units"} lec`);
  if (lab > 0) parts.push(`${lab} ${lab === 1 ? "unit" : "units"} lab`);
  return parts.join(", ") || "0 units";
}

export function parseSubjectUnits(subject) {
  if (
    typeof subject?.lecUnits === "number" ||
    typeof subject?.labUnits === "number" ||
    typeof subject?.totalUnits === "number"
  ) {
    const lec = Number(subject.lecUnits || 0);
    const lab = Number(subject.labUnits || 0);
    const total = Number(subject.totalUnits ?? lec + lab);
    return { lecUnits: lec, labUnits: lab, totalUnits: total };
  }
  const creditStr = String(subject?.credit || subject?.units || "");
  const lecMatch = creditStr.match(/(\d+)\s*unit[s]?\s*lec/i);
  const labMatch = creditStr.match(/(\d+)\s*unit[s]?\s*lab/i);
  const lec = lecMatch ? Number(lecMatch[1]) : 0;
  const lab = labMatch ? Number(labMatch[1]) : 0;
  return { lecUnits: lec, labUnits: lab, totalUnits: lec + lab };
}

export function getSubjectPrerequisitesList(subject) {
  if (Array.isArray(subject?.prerequisites)) {
    return subject.prerequisites.filter((p) => p && String(p).toLowerCase() !== "none");
  }
  const str = String(subject?.prerequisite || "").trim();
  if (!str || str.toLowerCase() === "none" || str === "—") return [];
  return str
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== "none");
}

export function sortCurriculumSubjects(subjects = []) {
  return [...subjects].sort((a, b) => {
    const termA = getTermRank(
      a.yearLevel || extractYearAndSemester(a).yearLevel,
      a.semester || extractYearAndSemester(a).semester
    );
    const termB = getTermRank(
      b.yearLevel || extractYearAndSemester(b).yearLevel,
      b.semester || extractYearAndSemester(b).semester
    );
    if (termA !== termB) return termA - termB;
    const orderA = Number(a.sortOrder ?? 9999);
    const orderB = Number(b.sortOrder ?? 9999);
    if (orderA !== orderB) return orderA - orderB;
    return String(a.code || "").localeCompare(String(b.code || ""));
  });
}

export function computeCurriculumTotals(subjects = []) {
  let lec = 0;
  let lab = 0;
  let total = 0;
  subjects.forEach((s) => {
    const u = parseSubjectUnits(s);
    lec += u.lecUnits;
    lab += u.labUnits;
    total += u.totalUnits;
  });
  return { lec, lab, total, count: subjects.length };
}

/**
 * Returns valid prerequisite subject options for a given yearLevel & semester:
 * only subjects strictly from earlier terms, plus standing prerequisites.
 */
export function getValidPrerequisiteOptions(yearLevel, semester, currentSubjectCode, allSubjects = []) {
  const currentRank = getTermRank(yearLevel, semester);
  const normSelf = normalizeCode(currentSubjectCode);

  const earlierSubjects = sortCurriculumSubjects(allSubjects).filter((s) => {
    const normCode = normalizeCode(s.code || s.courseCode);
    if (normSelf && normCode === normSelf) return false;
    const { yearLevel: sy, semester: ss } = extractYearAndSemester(s);
    return getTermRank(sy, ss) < currentRank;
  });

  const validStandings = STANDING_PREREQUISITES.filter((st) => {
    if (st === "3rd year standing") return parseYearLevelNum(yearLevel) >= 3;
    if (st === "4th year standing") return parseYearLevelNum(yearLevel) >= 4;
    if (st === "Candidate for Graduation") return parseYearLevelNum(yearLevel) >= 4;
    return true;
  });

  return { earlierSubjects, validStandings };
}

/**
 * Automatic prerequisite detection: checks if any existing subject in the
 * curriculum already links to this course code or if the code matches a known
 * progression (e.g., Programming 2 -> Programming 1, Network Tech 2 -> Network Tech 1).
 */
export function detectSuggestedPrerequisites(courseCode, yearLevel, semester, allSubjects = []) {
  const norm = normalizeCode(courseCode);
  if (!norm) return [];

  // 1. Check if the subject already exists in Firestore with prerequisites
  const existing = allSubjects.find((s) => normalizeCode(s.code || s.courseCode) === norm);
  if (existing) {
    const existingPrereqs = getSubjectPrerequisitesList(existing);
    if (existingPrereqs.length > 0) return existingPrereqs;
  }

  // 2. Heuristic progression detection against earlier subjects in Firestore
  const currentRank = getTermRank(yearLevel, semester);
  const earlier = allSubjects.filter((s) => {
    const { yearLevel: sy, semester: ss } = extractYearAndSemester(s);
    return getTermRank(sy, ss) < currentRank && normalizeCode(s.code) !== norm;
  });

  const detected = [];
  // Numbered progression (e.g., "... 2" -> "... 1", "PATHFIT3" -> "PATHFIT1; PATHFIT2")
  const match = norm.match(/^([A-Z]+)(\d+)$/);
  if (match && existing?.name) {
    const baseName = existing.name.replace(/\s+\d+$/, "").trim().toLowerCase();
    const prev = earlier.find((s) => String(s.name || "").toLowerCase().startsWith(baseName));
    if (prev) detected.push(prev.code);
  }
  return detected;
}

/**
 * Validates prerequisite selections to prevent:
 * - Self-prerequisite
 * - Same-semester or future-semester prerequisite
 * - Circular prerequisite chains
 */
export function validatePrerequisites(subjectCode, yearLevel, semester, selectedPrereqs = [], allSubjects = []) {
  const normSelf = normalizeCode(subjectCode);
  const currentRank = getTermRank(yearLevel, semester);

  for (const rawPrereq of selectedPrereqs) {
    const prereq = String(rawPrereq || "").trim();
    if (!prereq || prereq.toLowerCase() === "none") continue;

    // Allow standing prerequisites if year level matches
    if (STANDING_PREREQUISITES.some((st) => st.toLowerCase() === prereq.toLowerCase())) {
      if (prereq.toLowerCase().includes("3rd") && parseYearLevelNum(yearLevel) < 3) {
        return `"${prereq}" cannot be assigned to a ${yearLevel} subject.`;
      }
      if ((prereq.toLowerCase().includes("4th") || prereq.toLowerCase().includes("graduation")) && parseYearLevelNum(yearLevel) < 4) {
        return `"${prereq}" cannot be assigned to a ${yearLevel} subject.`;
      }
      continue;
    }

    const normPrereq = normalizeCode(prereq);
    if (normSelf && normPrereq === normSelf) {
      return `Invalid prerequisite: "${subjectCode}" cannot be a prerequisite of itself.`;
    }

    const targetSub = allSubjects.find((s) => normalizeCode(s.code || s.courseCode) === normPrereq);
    if (!targetSub) {
      return `Invalid prerequisite: "${prereq}" does not exist in the active curriculum.`;
    }

    const { yearLevel: ty, semester: ts } = extractYearAndSemester(targetSub);
    const targetRank = getTermRank(ty, ts);
    if (targetRank >= currentRank) {
      return `Invalid prerequisite: "${targetSub.code}" (${ty}, ${ts}) must come from an earlier term than ${yearLevel}, ${semester}.`;
    }

    // Circular check (DFS)
    const visited = new Set([normSelf]);
    const stack = [normPrereq];
    while (stack.length > 0) {
      const curr = stack.pop();
      if (visited.has(curr)) {
        return `Circular prerequisite dependency detected involving "${prereq}".`;
      }
      visited.add(curr);
      const node = allSubjects.find((s) => normalizeCode(s.code || s.courseCode) === curr);
      if (node) {
        for (const p of getSubjectPrerequisitesList(node)) {
          const np = normalizeCode(p);
          if (!STANDING_PREREQUISITES.some((st) => normalizeCode(st) === np)) {
            stack.push(np);
          }
        }
      }
    }
  }

  return null;
}
