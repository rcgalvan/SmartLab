import { DB, persist } from "../dataLayer";
import { saveLabManual } from "./courseWeekBlocksService";
import { db } from "../firebase";
import { doc, setDoc, collection, writeBatch } from "firebase/firestore";

/**
 * Service to handle uploading, parsing, reviewing, and saving syllabi
 */

/**
 * Uploads a syllabus file (PDF or DOCX) to the backend for parsing
 * @param {File} file
 * @returns {Promise<{ success: boolean, syllabus: Object, isScanned?: boolean, error?: string }>}
 */
export async function uploadAndParseSyllabus(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/syllabus/parse", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    if (response.status === 422 || data.isScanned) {
      return {
        success: false,
        isScanned: true,
        error: data.error || "Scanned PDF detected without selectable text layer. Please upload a digital PDF or DOCX syllabus.",
      };
    }
    throw new Error(data.error || `Parsing failed with status ${response.status}`);
  }

  return data;
}

/**
 * Parses raw syllabus text into weekBlocks via the backend /api/syllabus/parse endpoint.
 * @param {string} rawText
 * @returns {Promise<{ success: boolean, syllabus?: Object }>}
 */
export async function parseSyllabusText(rawText) {
  const text = String(rawText || "").trim();
  if (text.length < 50) return { success: false };

  const response = await fetch("/api/syllabus/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    return { success: false };
  }
  return response.json();
}

/**
 * Confirms and persists an authoritative syllabus for a subject.
 * Re-uploading creates a new version; existing manuals retain their original version tag.
 * @param {string} subjectId
 * @param {Object} confirmedSyllabus
 * @returns {Promise<Object>}
 */
export async function confirmSubjectSyllabus(subjectId, confirmedSyllabus) {
  const subjectIndex = DB.subjects.findIndex((s) => s.id === subjectId);
  if (subjectIndex === -1) {
    throw new Error("Subject not found in database.");
  }

  const prevSubject = DB.subjects[subjectIndex];
  const prevVersion = prevSubject.confirmedSyllabus?.version || 0;
  const newVersion = prevVersion + 1;

  const versionedSyllabus = {
    ...confirmedSyllabus,
    version: newVersion,
    confirmedAt: new Date().toISOString(),
  };

  // Update in-memory DB.subjects
  const updatedSubject = {
    ...prevSubject,
    code: versionedSyllabus.course.code || prevSubject.code,
    name: versionedSyllabus.course.title || prevSubject.name,
    description: versionedSyllabus.course.description || prevSubject.description,
    confirmedSyllabus: versionedSyllabus,
    syllabusHistory: [...(prevSubject.syllabusHistory || []), versionedSyllabus],
    learningOutcomes: (versionedSyllabus.courseOutcomes || []).map((co) =>
      typeof co === "string" ? co : `${co.id}. ${co.text}`
    ),
    learningObjectives: (versionedSyllabus.weekBlocks || [])
      .flatMap((b) => b.learningObjectives || [])
      .map((lo) => (typeof lo === "string" ? lo : `${lo.id}: ${lo.text} (${lo.co || "CO1"})`)),
  };

  DB.subjects[subjectIndex] = updatedSubject;

  // Sync to Firestore if online
  try {
    if (db) {
      const subjectDocRef = doc(db, "subjects", subjectId);
      await setDoc(subjectDocRef, updatedSubject, { merge: true });

      // Save week blocks under courses/{code}/weekBlocks/{blockId}
      const code = versionedSyllabus.course.code;
      if (code) {
        const courseDocRef = doc(db, "courses", code);
        await setDoc(
          courseDocRef,
          {
            code,
            title: versionedSyllabus.course.title,
            units: versionedSyllabus.course.units,
            prerequisite: versionedSyllabus.course.prerequisite,
            confirmedSyllabus: versionedSyllabus,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        // Store week blocks
        for (let i = 0; i < versionedSyllabus.weekBlocks.length; i++) {
          const b = versionedSyllabus.weekBlocks[i];
          const blockDocRef = doc(db, "courses", code, "weekBlocks", b.id);
          await setDoc(
            blockDocRef,
            {
              order: i + 1,
              weekLabel: b.weeksLabel,
              weekStart: b.weekStart || i + 1,
              weekEnd: b.weekEnd || i + 1,
              topic: (b.topics || [])[0] || b.weeksLabel,
              subtopics: b.topics || [],
              cos: (b.learningObjectives || []).map((lo) => lo.co).filter(Boolean),
              learningObjectives: b.learningObjectives || [],
              teachingActivities: b.teachingActivities || [],
              assessmentTasks: b.assessmentTasks || [],
              labHours: b.hours || 3,
              type: b.type || "laboratory",
              syllabusVersion: newVersion,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        }
      }
    }
    await persist();
  } catch (fsErr) {
    console.warn("[SyllabusIngestion] Firestore persist warning:", fsErr);
  }

  return updatedSubject;
}

/**
 * Audits all current subjects and identifies those with mismatched content
 * or lacking a confirmed syllabus.
 * @param {Array} subjects
 * @returns {Array} List of audited subjects with flags
 */
export function auditSubjects(subjects = []) {
  return subjects.map((sub) => {
    const issues = [];
    const code = String(sub.code || "").toUpperCase().trim();
    const title = String(sub.name || "").toLowerCase();
    const los = Array.isArray(sub.learningObjectives) ? sub.learningObjectives.join(" ").toLowerCase() : "";

    // Domain mismatch checks
    if (code === "IT1919" || title.includes("robot dynamics")) {
      if (
        title.includes("web systems") ||
        los.includes("togaf") ||
        los.includes("enterprise architecture") ||
        los.includes("css")
      ) {
        issues.push("Mismatched content: Robot Dynamics (IT1919) has Web Systems or Enterprise Architecture LOs/title.");
      }
    }

    if (code === "INTE1015" || title.includes("systems architecture")) {
      if (los.includes("robot") || title.includes("robot")) {
        issues.push("Mismatched content: Computer Systems Architecture (INTE1015) has Robot dynamics LOs.");
      }
    }

    const hasConfirmed = !!(sub.confirmedSyllabus || sub.syllabus?.confirmedAt);
    if (!hasConfirmed) {
      issues.push("No confirmed syllabus uploaded yet. Week blocks may be unaligned.");
    }

    return {
      id: sub.id,
      code: sub.code,
      name: sub.name,
      needsReimport: issues.length > 0,
      issues,
      version: sub.confirmedSyllabus?.version || null,
      confirmedAt: sub.confirmedSyllabus?.confirmedAt || null,
    };
  });
}
