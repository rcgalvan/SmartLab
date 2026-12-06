import { exportLabToPdf } from "./labExportService.js";

/**
 * Generates and downloads an academic laboratory manual PDF using the
 * unified landscape STI WNU CICT syllabus format.
 */
export function exportManualToPdf(manual, meta = {}) {
  const topic = {
    ...(manual || {}),
    instructorName: meta.instructorName || manual?.instructorName || "",
    header: {
      courseCode: manual?.courseCode || meta.courseCode || "",
      courseTitle: manual?.courseTitle || manual?.subject || meta.courseTitle || "",
      credit: manual?.credit || meta.credit || "",
      courseDescription: manual?.courseDescription || meta.courseDescription || "",
      prerequisite: manual?.prerequisite || meta.prerequisite || "",
    },
    labMeta: {
      assessmentTask: manual?.assessmentTask || manual?.experimentTitle || manual?.title || "Laboratory Activity",
      weekLabel: manual?.weekLabel || "",
      topic: manual?.topic || manual?.experimentTitle || manual?.title || "",
      subtopics: manual?.subtopics || [],
      lecHours: manual?.lecHours ?? "",
      labHours: manual?.labHours ?? "",
    },
  };

  const questions = {
    prelab: manual?.preLab || [],
    inlab: manual?.inLab || [],
    postlab: manual?.postLab || [],
  };

  return exportLabToPdf({
    topic,
    subject: {
      code: topic.header.courseCode,
      name: topic.header.courseTitle,
      parsedSyllabus: manual?.syllabus || null,
    },
    questions,
    isInstructorCopy: Boolean(meta.isInstructorCopy),
    signatories: meta.signatories || manual?.signatories || null,
    autoDownload: true,
  });
}
