import { db } from "../firebase.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  orderBy,
  onSnapshot,
} from "firebase/firestore";
import { COURSES_DATA, getCourseByCode } from "../constants/courseSyllabusData.js";
import { getConfirmedSyllabusByCode } from "../constants/preparsedSyllabi.js";
import { DB, getFacultySubjects } from "../dataLayer.js";

/**
 * Fetches all courses.
 * When instructorId is provided, returns ONLY that instructor's assigned subjects
 * for the specified school year from the database as the single source of truth.
 */
export async function fetchCourses(instructorId = null, schoolYearId = null) {
  // Single source of truth for faculty/instructor courses
  if (instructorId) {
    const assignedSubjects = getFacultySubjects(instructorId, schoolYearId);
    return assignedSubjects.map((s) => ({
      id: s.id,
      code: s.code || s.courseCode,
      courseCode: s.courseCode || s.code,
      title: s.name || s.title || s.code,
      name: s.name || s.title || s.code,
      units: s.units || s.credit || "3 Units",
      credit: s.credit || s.units || "3 Units",
      prerequisite: s.prerequisite || "None",
      description: s.description || "",
      assignedInstructor: s.assignedInstructor || s.instructorName || "Assigned Faculty",
      instructorId: s.instructorId || instructorId,
      instructorName: s.instructorName || s.assignedInstructor || "Assigned Faculty",
      academicYear: s.academicYear || s.schoolYear || s.schoolYearName || "2026–2027",
      schoolYear: s.schoolYear || s.academicYear || "2026–2027",
      schoolYearId: s.schoolYearId,
      schoolYearName: s.schoolYearName || s.academicYear || "2026–2027",
      semester: s.semester || "1st Semester",
      confirmedSyllabus: s.confirmedSyllabus || null,
      learningOutcomes: s.learningOutcomes || [],
      learningObjectives: s.learningObjectives || [],
      accessCode: s.accessCode || "—",
      status: s.status || "active",
    }));
  }

  const coursesMap = new Map();

  // 1. Foundational COURSES_DATA
  COURSES_DATA.forEach((c) => {
    coursesMap.set(c.code.toUpperCase(), {
      code: c.code,
      title: c.title,
      units: c.units,
      prerequisite: c.prerequisite,
      description: c.description,
    });
  });

  // 2. Include all subjects from DB.subjects (custom electives, newly uploaded/confirmed syllabi)
  if (Array.isArray(DB?.subjects)) {
    DB.subjects.forEach((s) => {
      const code = String(s.courseCode || s.code || "").trim().toUpperCase();
      if (!code) return;
      const existing = coursesMap.get(code);
      const confirmed = s.confirmedSyllabus;
      coursesMap.set(code, {
        code: code,
        title: confirmed?.course?.title || s.name || existing?.title || code,
        units: confirmed?.course?.units || s.credit || existing?.units || "3 Units",
        prerequisite: confirmed?.course?.prerequisite || s.prerequisite || existing?.prerequisite || "None",
        description: confirmed?.course?.description || s.description || existing?.description || "",
      });
    });
  }

  // 3. Merge from Firestore courses collection if available
  try {
    const snap = await getDocs(collection(db, "courses"));
    if (!snap.empty) {
      snap.docs.forEach((d) => {
        const data = d.data();
        const code = String(data.code || d.id).trim().toUpperCase();
        const existing = coursesMap.get(code);
        coursesMap.set(code, {
          ...existing,
          ...data,
          code,
          title: data.title || existing?.title || code,
          units: data.units || existing?.units || "3 Units",
          prerequisite: data.prerequisite || existing?.prerequisite || "None",
          description: data.description || existing?.description || "",
        });
      });
    }
  } catch (err) {
    console.warn("Could not fetch courses from Firestore, using local and DB.subjects data:", err);
  }

  const list = Array.from(coursesMap.values());
  const orderMap = new Map(COURSES_DATA.map((c, i) => [c.code.toUpperCase(), i]));
  list.sort((a, b) => (orderMap.get(a.code) ?? 99) - (orderMap.get(b.code) ?? 99));
  return list;
}

/**
 * Fetches all week blocks for any course code (canonical, custom, or uploaded syllabus).
 */
export async function fetchWeekBlocks(courseCode) {
  if (!courseCode) return [];
  const cClean = String(courseCode).trim().toUpperCase();
  const cAlpha = cClean.replace(/[^A-Z0-9]/g, "");

  // 1. Check if DB.subjects or pre-parsed syllabi has confirmedSyllabus for this course
  try {
    const sub = DB?.subjects?.find((s) => {
      const sCode = String(s?.code || "").trim().toUpperCase();
      const sCourseCode = String(s?.courseCode || "").trim().toUpperCase();
      const sId = String(s?.id || "").trim().toUpperCase();
      return (
        sCode === cClean ||
        sCourseCode === cClean ||
        sId === cClean ||
        (sCode && sCode.replace(/[^A-Z0-9]/g, "") === cAlpha) ||
        (sCourseCode && sCourseCode.replace(/[^A-Z0-9]/g, "") === cAlpha)
      );
    });

    const preparsed =
      getConfirmedSyllabusByCode(cClean) ||
      getConfirmedSyllabusByCode(sub?.courseCode || sub?.code);
    const subConfirmed = sub?.confirmedSyllabus;
    const hasMixedExamBlocks = (subConfirmed?.weekBlocks || []).some((b) =>
      (b.assessmentTasks || []).some((t) => /examination/i.test(String(t)))
    );
    const confirmed =
      !hasMixedExamBlocks && (subConfirmed?.weekBlocks?.length || 0) >= (preparsed?.weekBlocks?.length || 0)
        ? (subConfirmed || preparsed)
        : (preparsed || subConfirmed);

    if (confirmed?.weekBlocks && confirmed.weekBlocks.length > 0) {
      return confirmed.weekBlocks
        .filter(
          (b) =>
            b.type !== "exam" &&
            !String(b.weeksLabel || b.weekLabel || "").toLowerCase().includes("exam")
        )
        .map((b, idx) => ({
          blockId: b.id || b.blockId || `w${String(b.weekStart || idx + 1).padStart(2, "0")}`,
          order: b.order || idx + 1,
          weekLabel:
            b.weeksLabel ||
            b.weekLabel ||
            (b.weekStart ? `Week ${b.weekStart}${b.weekEnd && b.weekEnd !== b.weekStart ? `-${b.weekEnd}` : ""}` : `Week ${idx + 1}`),
          weekStart: b.weekStart || idx + 1,
          weekEnd: b.weekEnd || b.weekStart || idx + 1,
          topic: (b.topics && b.topics.length > 0) ? b.topics[0] : (b.topic || b.weeksLabel || b.weekLabel || `Topic ${idx + 1}`),
          subtopics: b.topics || b.subtopics || [],
          cos: (b.learningObjectives || [])
            .map((lo) => (typeof lo === "object" ? lo?.co : lo))
            .filter(Boolean),
          learningObjectives: b.learningObjectives || [],
          teachingActivities: b.teachingActivities || [],
          assessmentTasks: b.assessmentTasks || [],
          labHours: b.hours || b.labHours || 3,
          type: b.type || "laboratory",
          syllabusVersion: confirmed.version || 1,
        }));
    }

    // 1b. Check authoritative canonical course definitions from COURSES_DATA
    const fallbackCourse = getCourseByCode(cClean) || getCourseByCode(cAlpha);
    if (fallbackCourse && fallbackCourse.weekBlocks && fallbackCourse.weekBlocks.length > 0) {
      return [...fallbackCourse.weekBlocks]
        .filter(
          (b) =>
            b.type !== "exam" &&
            !String(b.weekLabel || b.weeksLabel || "").toLowerCase().includes("exam")
        )
        .sort((a, b) => a.order - b.order);
    }

    // 1c. If custom non-canonical subject has manual topics, dynamically generate week blocks
    if (sub) {
      const subTopics = (DB?.topics || []).filter(
        (t) => t.subjectId === sub.id || String(t.subjectId) === String(sub.id)
      );
      if (subTopics.length > 0) {
        return subTopics.map((t, idx) => ({
          blockId: `topic_${t.id || idx + 1}`,
          order: idx + 1,
          weekLabel: `Week ${idx + 1}`,
          weekStart: idx + 1,
          weekEnd: idx + 1,
          topic: t.title || `Lab Topic ${idx + 1}`,
          subtopics: t.description ? [t.description] : [t.title],
          cos: Array.isArray(t.learningOutcomes) ? t.learningOutcomes : (t.learningOutcomes ? [t.learningOutcomes] : ["CO1"]),
          learningObjectives: Array.isArray(t.objectives) ? t.objectives : (t.objectives ? [t.objectives] : []),
          teachingActivities: [],
          assessmentTasks: ["Laboratory Activity"],
          labHours: 3,
          type: "laboratory",
          syllabusVersion: 1,
        }));
      }
    }
  } catch (err) {
    console.warn("Could not check confirmed syllabus for weekBlocks:", err);
  }

  // 2. Query Firestore courses/{code}/weekBlocks
  try {
    const blocksRef = collection(db, "courses", cClean, "weekBlocks");
    const q = query(blocksRef, orderBy("order", "asc"));
    const snap = await getDocs(q);

    if (!snap.empty) {
      return snap.docs
        .map((d) => ({
          blockId: d.id,
          ...d.data(),
        }))
        .filter(
          (b) =>
            b.type !== "exam" &&
            !String(b.weekLabel || b.weeksLabel || "").toLowerCase().includes("exam")
        );
    }
  } catch (err) {
    console.warn(`Could not fetch weekBlocks for ${courseCode} from Firestore, using local data:`, err);
  }

  // 3. Fallback to canonical course definitions
  const fallbackCourse = getCourseByCode(cClean) || getCourseByCode(cAlpha);
  if (fallbackCourse && fallbackCourse.weekBlocks) {
    return [...fallbackCourse.weekBlocks]
      .filter(
        (b) =>
          b.type !== "exam" &&
          !String(b.weekLabel || b.weeksLabel || "").toLowerCase().includes("exam")
      )
      .sort((a, b) => a.order - b.order);
  }

  return [];
}

/**
 * Fetches all week blocks for a given course code with their live manual status (empty, draft, published).
 */
export async function fetchWeekBlocksWithStatus(courseCode) {
  const blocks = await fetchWeekBlocks(courseCode);
  if (!blocks || blocks.length === 0) return [];

  const withStatus = await Promise.all(
    blocks.map(async (blk) => {
      try {
        const manual = await fetchLabManual(courseCode, blk.blockId);
        return {
          ...blk,
          manualStatus: manual?.status || "empty",
          uniquenessFlag: manual?.uniquenessFlag || false,
        };
      } catch (e) {
        return {
          ...blk,
          manualStatus: "empty",
          uniquenessFlag: false,
        };
      }
    })
  );

  return withStatus;
}

/**
 * Automatically detects whether an uploaded reference file corresponds to a single week-block.
 * If single-topic match with confidence: returns { block, confidence: "high"|"medium", reason }
 * If multi-topic or ambiguous: returns { isMultiTopic: true, block: null } or null
 * If course has only 1 block: returns { block: weekBlocks[0], confidence: "high", reason: "Single block in course" }
 */
export function detectWeekBlockFromReference(weekBlocks, fileName = "", fileContent = "") {
  if (!weekBlocks || weekBlocks.length === 0) return null;

  // Single-block course preselect rule
  if (weekBlocks.length === 1) {
    return {
      block: weekBlocks[0],
      confidence: "high",
      reason: "Single block in course",
      isMultiTopic: false,
    };
  }

  const nameLower = (fileName || "").toLowerCase();
  const nameNormalized = nameLower.replace(/[_\-.]+/g, " ");
  const contentLower = (fileContent || "").slice(0, 100000).toLowerCase();

  if (!nameLower && !contentLower) return null;

  const headerSnippet = (nameNormalized + " " + nameLower + " " + contentLower.slice(0, 3000));

  const scored = weekBlocks.map((blk) => {
    let score = 0;
    const topicLower = (blk.topic || "").toLowerCase();
    const topicKeywords = topicLower
      .split(/[\s,/:;()—–-]+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 4);

    // 1. Week label matching in filename or header (e.g. "Week 8-9", "w08-09", "Week 8", "w11")
    const wStart = blk.weekStart;
    const wEnd = blk.weekEnd;
    const weekRegex = new RegExp(`week\\s*0?${wStart}(?:\\s*[-–toand]+\\s*0?${wEnd})?|w0?${wStart}(?:[-_]0?${wEnd})?`, "i");
    if (weekRegex.test(nameLower) || weekRegex.test(nameNormalized)) {
      score += 20;
    } else if (weekRegex.test(headerSnippet)) {
      score += 12;
    }

    // 2. Exact or near-exact topic title match
    if (nameLower.includes(topicLower) || nameNormalized.includes(topicLower) || headerSnippet.includes(topicLower)) {
      score += 18;
    }

    // 3. Keyword matches from topic
    for (const kw of topicKeywords) {
      if (nameLower.includes(kw) || nameNormalized.includes(kw)) {
        score += 6;
      } else if (headerSnippet.includes(kw)) {
        score += 3;
      } else if (contentLower.includes(kw)) {
        score += 1;
      }
    }

    // 4. Subtopics matching
    for (const sub of (blk.subtopics || [])) {
      const subLower = sub.toLowerCase();
      const subWords = subLower.split(/[\s,/:;()—–-]+/).map(w => w.trim()).filter(w => w.length >= 4);
      if (headerSnippet.includes(subLower) || nameLower.includes(subLower) || nameNormalized.includes(subLower)) {
        score += 8;
      } else {
        const matched = subWords.filter(w => contentLower.includes(w) || headerSnippet.includes(w));
        if (matched.length >= 2) {
          score += 4;
        } else if (matched.length === 1) {
          score += 1;
        }
      }
    }

    return { block: blk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const runnerUp = scored[1];

  if (!top || top.score < 8) {
    return null;
  }

  // Multi-topic detection: If 2 or more blocks have strong scores (>= 12) that are close to each other (>= 60% of top)
  const strongMatches = scored.filter((s) => s.score >= 12 && s.score >= top.score * 0.60);
  if (strongMatches.length >= 2) {
    return {
      block: null,
      confidence: "low",
      isMultiTopic: true,
      reason: "Multiple syllabus topics detected across different week-blocks",
    };
  }

  return {
    block: top.block,
    confidence: top.score >= 18 ? "high" : "medium",
    score: top.score,
    reason: `Matched ${top.block.weekLabel} - ${top.block.topic}`,
    isMultiTopic: false,
  };
}


/**
 * Fetches the labManual/main document for a given week block.
 */
export async function fetchLabManual(courseCode, blockId) {
  if (!courseCode || !blockId) return null;
  const cClean = String(courseCode).trim().toUpperCase();
  const bClean = String(blockId).trim().toLowerCase();

  try {
    const manualRef = doc(db, "courses", cClean, "weekBlocks", bClean, "labManual", "main");
    const snap = await getDoc(manualRef);
    if (snap.exists()) {
      return {
        id: "main",
        courseCode: cClean,
        blockId: bClean,
        ...snap.data(),
      };
    }
  } catch (err) {
    console.warn(`Could not fetch labManual for ${courseCode}/${blockId}:`, err);
  }

  return {
    courseCode: cClean,
    blockId: bClean,
    status: "empty",
    labFocus: "",
    preLab: [],
    inLab: [],
    postLab: [],
    uniquenessFlag: false,
  };
}

/**
 * Real-time listener for a week block's lab manual.
 * Ensures students and instructors immediately see publication or version changes.
 */
export function subscribeCourseManual(courseCode, blockId, callback) {
  if (!courseCode || !blockId) return () => {};
  const cClean = String(courseCode).trim().toUpperCase();
  const bClean = String(blockId).trim().toLowerCase();

  try {
    const manualRef = doc(db, "courses", cClean, "weekBlocks", bClean, "labManual", "main");
    return onSnapshot(
      manualRef,
      (snap) => {
        if (snap.exists()) {
          callback({
            id: "main",
            courseCode: cClean,
            blockId: bClean,
            ...snap.data(),
          });
        } else {
          callback({
            courseCode: cClean,
            blockId: bClean,
            status: "empty",
            labFocus: "",
            preLab: [],
            inLab: [],
            postLab: [],
            uniquenessFlag: false,
          });
        }
      },
      (err) => {
        if (err.code !== "permission-denied") {
          console.warn(`[SmartLab] Manual subscription error for ${courseCode}/${blockId}:`, err);
        }
      }
    );
  } catch (err) {
    console.warn(`[SmartLab] Could not attach listener for ${courseCode}/${blockId}:`, err);
    return () => {};
  }
}

/**
 * Recursively strips undefined fields from an object or array so Firestore does not reject it.
 */
export function stripUndefined(obj) {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)).filter((item) => item !== undefined);
  }
  if (typeof obj === "object" && !(obj instanceof Date)) {
    const cleaned = {};
    for (const [key, val] of Object.entries(obj)) {
      if (val !== undefined) {
        cleaned[key] = stripUndefined(val);
      }
    }
    return cleaned;
  }
  return obj;
}

/**
 * Saves/updates the labManual/main document.
 */
export async function saveLabManual(courseCode, blockId, manualData) {
  if (!courseCode || !blockId) throw new Error("courseCode and blockId are required");
  const cClean = String(courseCode).trim().toUpperCase();
  const bClean = String(blockId).trim().toLowerCase();

  const dataToSave = stripUndefined({
    ...manualData,
    courseCode: cClean,
    blockId: bClean,
    updatedAt: new Date().toISOString(),
  });

  const manualRef = doc(db, "courses", cClean, "weekBlocks", bClean, "labManual", "main");
  await setDoc(manualRef, dataToSave, { merge: true });
  return dataToSave;
}

/**
 * Publishes a manual, making it accessible to students.
 */
export async function publishLabManual(courseCode, blockId, additionalUpdates = {}) {
  const cClean = String(courseCode).trim().toUpperCase();
  const bClean = String(blockId).trim().toLowerCase();

  const manualRef = doc(db, "courses", cClean, "weekBlocks", bClean, "labManual", "main");
  const updates = stripUndefined({
    ...additionalUpdates,
    status: "published",
    publishedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await setDoc(manualRef, updates, { merge: true });

  // Sync to top-level manuals collection so both access patterns receive real-time updates
  try {
    const topManualRef = doc(db, "manuals", `${cClean}_${bClean}`);
    await setDoc(
      topManualRef,
      stripUndefined({
        id: `${cClean}_${bClean}`,
        courseCode: cClean,
        blockId: bClean,
        status: "published",
        title: additionalUpdates.labFocus || additionalUpdates.title || `${cClean} ${bClean}`,
        publishedAt: updates.publishedAt,
        updatedAt: updates.updatedAt,
      }),
      { merge: true }
    );
  } catch (err) {
    console.warn(`[SmartLab] Top-level manual sync notice:`, err);
  }

  return updates;
}

/**
 * Reverts a manual to draft status.
 */
export async function unpublishLabManual(courseCode, blockId) {
  const cClean = String(courseCode).trim().toUpperCase();
  const bClean = String(blockId).trim().toLowerCase();

  const manualRef = doc(db, "courses", cClean, "weekBlocks", bClean, "labManual", "main");
  const updates = {
    status: "draft",
    updatedAt: new Date().toISOString(),
  };

  await setDoc(manualRef, updates, { merge: true });

  try {
    const topManualRef = doc(db, "manuals", `${cClean}_${bClean}`);
    await setDoc(
      topManualRef,
      {
        status: "draft",
        updatedAt: updates.updatedAt,
      },
      { merge: true }
    );
  } catch (err) {}

  return updates;
}
