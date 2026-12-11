import { db } from "../firebase.js";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { fetchLabManual } from "./courseWeekBlocksService.js";

function hasValidKnowledgeCheck(manual) {
  if (!manual) return false;
  if (Array.isArray(manual.knowledgeCheck) && manual.knowledgeCheck.length > 0) {
    return manual.knowledgeCheck.some((q) =>
      typeof q === "string" ? q.trim().length > 0 : Boolean(q?.question || q?.prompt)
    );
  }
  if (Array.isArray(manual.theory?.quickCheck) && manual.theory.quickCheck.length > 0) {
    return manual.theory.quickCheck.some((q) =>
      typeof q === "string" ? q.trim().length > 0 : Boolean(q?.question || q?.prompt)
    );
  }
  return false;
}

/**
 * Retrieves and validates all generated weekly manuals for a subject in syllabus order.
 * Preserves each week's own title, objectives, procedures, and Knowledge Check.
 */
export async function compileWeeklyManuals({
  course,
  weekBlocks = [],
  fetchManualFn = fetchLabManual,
}) {
  const courseCode = String(course?.code || course?.courseCode || "").trim().toUpperCase();
  const courseTitle = String(course?.title || course?.name || courseCode).trim();

  const sortedBlocks = [...weekBlocks].sort((a, b) => {
    const orderDiff = (Number(a.order) || 0) - (Number(b.order) || 0);
    if (orderDiff !== 0) return orderDiff;
    return (Number(a.weekStart) || 0) - (Number(b.weekStart) || 0);
  });

  const missingWeeks = [];
  const missingKnowledgeChecks = [];
  const weekStatuses = [];
  const activities = [];
  const seenBlockIds = new Set();

  for (const blk of sortedBlocks) {
    const blockId = String(blk.blockId || "").trim();
    if (!blockId || seenBlockIds.has(blockId)) continue;
    seenBlockIds.add(blockId);

    let manual = null;
    try {
      manual = await fetchManualFn(courseCode, blockId);
    } catch {
      manual = null;
    }

    const hasManual = Boolean(manual && manual.status && manual.status !== "empty");
    const hasKC = hasManual && hasValidKnowledgeCheck(manual);

    if (!hasManual) {
      missingWeeks.push({
        blockId,
        weekLabel: blk.weekLabel || blockId,
        topic: blk.topic || "Untitled Week",
        block: blk,
      });
    } else if (!hasKC) {
      missingKnowledgeChecks.push({
        blockId,
        weekLabel: blk.weekLabel || blockId,
        topic: blk.topic || manual.topic || "Untitled Week",
        block: blk,
      });
    }

    weekStatuses.push({
      blockId,
      weekLabel: blk.weekLabel || blockId,
      topic: blk.topic || manual?.topic || "Untitled Week",
      order: Number(blk.order) || weekStatuses.length + 1,
      hasManual,
      hasKnowledgeCheck: hasKC,
      status: hasManual ? manual.status : "empty",
      block: blk,
      manual: hasManual ? manual : null,
    });

    if (hasManual) {
      activities.push({
        ...manual,
        blockId,
        weekLabel: blk.weekLabel || manual.weekLabel,
        topic: blk.topic || manual.topic,
        cos: Array.isArray(blk.cos) && blk.cos.length > 0 ? blk.cos : manual.cos || ["CO1"],
        labHours: blk.labHours ?? manual.labHours ?? 3,
      });
    }
  }

  const validationErrors = [];
  if (sortedBlocks.length === 0) {
    validationErrors.push("No syllabus week blocks found for this subject.");
  }
  if (missingWeeks.length > 0) {
    validationErrors.push(
      `Missing weekly manuals (${missingWeeks.length}): ${missingWeeks
        .map((w) => `${w.weekLabel} (${w.topic})`)
        .join(", ")}.`
    );
  }
  if (missingKnowledgeChecks.length > 0) {
    validationErrors.push(
      `Missing Knowledge Check (${missingKnowledgeChecks.length}): ${missingKnowledgeChecks
        .map((w) => `${w.weekLabel} (${w.topic})`)
        .join(", ")}.`
    );
  }

  const isComplete =
    sortedBlocks.length > 0 &&
    missingWeeks.length === 0 &&
    missingKnowledgeChecks.length === 0;

  return {
    courseCode,
    courseTitle,
    totalExpectedWeeks: sortedBlocks.length,
    compiledCount: activities.length,
    isComplete,
    missingWeeks,
    missingKnowledgeChecks,
    validationErrors,
    weekStatuses,
    activities,
  };
}

function buildCompilationDocId(courseCode, schoolYearId, semester) {
  const c = String(courseCode || "COURSE").trim().toUpperCase();
  const sy = String(schoolYearId || "default").trim().replace(/[^a-zA-Z0-9_-]/g, "_");
  const sem = String(semester || "1st").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");
  return `${c}_${sy}_${sem}`;
}

/**
 * Saves a compilation record to Firestore `manualCompilations`.
 * Prevents publishing an incomplete compilation as a complete manual.
 */
export async function saveCompilationRecord({
  compilation,
  course,
  user,
  schoolYearId = "",
  schoolYearName = "",
  status = "draft",
}) {
  if (!compilation || !compilation.courseCode) {
    throw new Error("Compilation data is required.");
  }
  if (status === "published" && !compilation.isComplete) {
    throw new Error(
      `Cannot publish incomplete compilation: ${compilation.validationErrors.join(" ")}`
    );
  }

  const semester = course?.semester || "1st Semester";
  const docId = buildCompilationDocId(compilation.courseCode, schoolYearId, semester);
  const now = new Date().toISOString();

  const record = {
    id: docId,
    subjectCode: compilation.courseCode,
    subjectId: course?.id || compilation.courseCode,
    subjectTitle: compilation.courseTitle,
    instructorId: user?.id || user?.uid || "",
    instructorName: user?.name || user?.fullName || course?.assignedInstructor || "Instructor",
    semester,
    schoolYearId: schoolYearId || "",
    schoolYearName: schoolYearName || course?.academicYear || "",
    totalExpectedWeeks: compilation.totalExpectedWeeks,
    compiledCount: compilation.compiledCount,
    isComplete: compilation.isComplete,
    status,
    activityBlockIds: compilation.activities.map((a) => a.blockId),
    compiledAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, "manualCompilations", docId), record, { merge: true });
  return record;
}

export async function fetchCompilationRecord({ courseCode, schoolYearId = "", semester = "1st Semester" }) {
  try {
    const docId = buildCompilationDocId(courseCode, schoolYearId, semester);
    const snap = await getDoc(doc(db, "manualCompilations", docId));
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
}
