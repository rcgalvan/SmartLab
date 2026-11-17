import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  Header,
  Footer,
  PageNumber,
  ShadingType,
} from "docx";
import {
  LAB_POINTS,
  OFFICIAL_SIGNATORIES,
  STI_VISION_MISSION,
  OFFICIAL_RUBRICS,
  sortAndNormalizeChoices,
} from "../constants/syllabusConfig.js";
import { STI_LETTERHEAD, STI_LETTERHEAD_RATIO } from "./stiLetterhead.js";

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
  const ext = extension.startsWith(".") ? extension.slice(1) : extension;
  const copyLabel = isInstructorCopy
    ? "INSTRUCTOR_VERSION_WITH_ANSWER_KEY"
    : "STUDENT_VERSION_WITHOUT_ANSWER_KEY";

  if (weekLabel) {
    const formattedWeek = formatWeekLabelForFilename(weekLabel);
    return `${code}_${formattedWeek}_LabManual_${copyLabel}.${ext}`;
  }

  const task = sanitize(assessmentTask, "LabExercise") || "LabExercise";
  let sec = "Complete";
  const sLower = String(section).toLowerCase();
  if (sLower.includes("pre")) sec = "PreLab";
  else if (sLower.includes("in")) sec = "InLab";
  else if (sLower.includes("post")) sec = "PostLab";

  return `${code}_${task}_${sec}_LabManual_${copyLabel}.${ext}`;
}

/**
 * Normalizes questions into prelab, inlab, and postlab arrays
 */
function extractQuestions(topic, rawQuestions) {
  let preLab = [];
  let inLab = [];
  let postLab = [];

  if (rawQuestions && (rawQuestions.prelab || rawQuestions.inlab || rawQuestions.postlab)) {
    preLab = rawQuestions.prelab || [];
    inLab = rawQuestions.inlab || [];
    postLab = rawQuestions.postlab || [];
  } else if (Array.isArray(rawQuestions)) {
    preLab = rawQuestions.filter((q) => q.phase === "prelab");
    inLab = rawQuestions.filter((q) => q.phase === "inlab");
    postLab = rawQuestions.filter((q) => q.phase === "postlab");
  } else if (topic && topic.syllabusLab) {
    preLab = topic.syllabusLab.preLab || [];
    inLab = topic.syllabusLab.inLab || [];
    postLab = topic.syllabusLab.postLab || [];
  }

  // Normalize choices for multiple choice items
  preLab = preLab.map((q) => {
    if (q.type === "multiple_choice" && (q.options || q.choices)) {
      const norm = sortAndNormalizeChoices(q.options || q.choices, q.answer);
      return { ...q, options: norm.options, choices: norm.choices, answer: norm.answer };
    }
    return q;
  });

  postLab = postLab.map((q) => {
    if (q.type === "multiple_choice" && (q.options || q.choices)) {
      const norm = sortAndNormalizeChoices(q.options || q.choices, q.answer);
      return { ...q, options: norm.options, choices: norm.choices, answer: norm.answer };
    }
    return q;
  });

  return { preLab, inLab, postLab };
}

// ============================================================================
// PDF EXPORT SERVICE
// ============================================================================

export function exportLabToPdf({
  topic,
  subject,
  questions,
  section = "complete",
  isInstructorCopy = false,
  includeVisionMission = false,
  signatories = null,
  autoDownload = true,
  autoPrint = false,
}) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const headerMeta = topic?.header || topic?.syllabusLab?.header || {};
  const labMeta = topic?.labMeta || topic?.syllabusLab?.labMeta || {};
  const courseCode = headerMeta.courseCode || subject?.code || "BSIT";
  const courseTitle = headerMeta.courseTitle || subject?.name || "Laboratory Course";
  const assessmentTask = labMeta.assessmentTask || "01 Laboratory Exercise 1";

  const { preLab, inLab, postLab } = extractQuestions(topic, questions);
  const activeSigs = { ...OFFICIAL_SIGNATORIES, ...(signatories || {}) };

  const sLower = String(section).toLowerCase();
  const includePre = sLower.includes("pre") || sLower.includes("complete") || sLower === "all";
  const includeIn = sLower.includes("in") || sLower.includes("complete") || sLower === "all";
  const includePost = sLower.includes("post") || sLower.includes("complete") || sLower === "all";

  // Common styling constants
  const yellowHeaderColor = [255, 255, 0];
  const blackTextColor = [0, 0, 0];
  const stiBlue = [0, 51, 102];
  const borderColor = [0, 0, 0];

  // Standard table margins: top 26mm reserves space for the official STI letterhead (y=5 to 22.5mm)
  // bottom 14mm reserves space for the running page footer (y=289mm)
  const tableMargin = { top: 26, bottom: 14, left: margin, right: margin };

  let currentY = 26;

  function ensurePageSpace(neededHeight = 25) {
    if (currentY + neededHeight > pageHeight - tableMargin.bottom) {
      doc.addPage();
      currentY = 26;
    }
  }

  // Optional Vision & Mission
  if (includeVisionMission) {
    autoTable(doc, {
      startY: currentY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 7.5, lineColor: borderColor, lineWidth: 0.2, textColor: [30, 41, 59] },
      headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 8 },
      head: [["STI WEST NEGROS UNIVERSITY — INSTITUTIONAL STATEMENTS"]],
      body: [
        [`VISION: ${STI_VISION_MISSION.vision}\n\nMISSION: ${STI_VISION_MISSION.mission}\n\nCORE VALUES: ${STI_VISION_MISSION.coreValues}`],
      ],
    });
    currentY = doc.lastAutoTable.finalY + 4;
  }

  // Document Version Banner (Instructor with Answer Key vs Student without Answer Key)
  const bannerTitle = isInstructorCopy
    ? "INSTRUCTOR VERSION – WITH ANSWER KEY"
    : "STUDENT VERSION – WITHOUT ANSWER KEY";
  const bannerSubtitle = isInstructorCopy
    ? "CONFIDENTIAL FACULTY EVALUATION COPY\nIncludes complete answer keys, expected outputs, verification benchmarks, teaching guidance, and rubrics."
    : "OFFICIAL STUDENT LABORATORY MANUAL\nComplete all assigned Pre-Lab questions, In-Lab hands-on procedures, and Post-Lab reflection analysis.";

  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8, lineColor: borderColor, lineWidth: 0.2, halign: "center" },
    headStyles: {
      fillColor: isInstructorCopy ? [254, 240, 138] : [224, 242, 254],
      textColor: isInstructorCopy ? [133, 77, 14] : [3, 105, 161],
      fontStyle: "bold",
      fontSize: 10,
    },
    head: [[bannerTitle]],
    body: [[bannerSubtitle]],
  });
  currentY = doc.lastAutoTable.finalY + 4;

  // Course Info Table
  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
    headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 8.5 },
    head: [["Course Code", "Course Title", "Credit", "Prerequisite"]],
    body: [
      [
        courseCode,
        courseTitle,
        headerMeta.credit || "2 units lec, 1 unit lab",
        headerMeta.prerequisite || "None",
      ],
    ],
  });
  currentY = doc.lastAutoTable.finalY + 4;

  // Lab Details Table
  const subtopicsList = Array.isArray(labMeta.subtopics) && labMeta.subtopics.length > 0
    ? labMeta.subtopics.map((s) => `• ${s}`).join("\n")
    : "Comprehensive laboratory exploration";

  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
    headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 8.5 },
    head: [["Assessment Task", "Week", "Lab Hours", "Topic", "Teaching Activity"]],
    body: [
      [
        assessmentTask,
        labMeta.week ? `Week ${labMeta.week}` : "Week 1-2",
        labMeta.labHours ? `${labMeta.labHours} hrs` : "3 hrs",
        labMeta.topic || topic?.title || "Laboratory Activity",
        labMeta.teachingActivity || "Lecture-Demonstration / Hands-on Lab",
      ],
      [
        {
          content: `Subtopics Covered:\n${subtopicsList}`,
          colSpan: 5,
          styles: { fontStyle: "normal", fontSize: 8, textColor: [50, 50, 50] },
        },
      ],
    ],
  });
  currentY = doc.lastAutoTable.finalY + 4;

  // Learning Objectives Table
  const loRows = Array.isArray(labMeta.learningObjectives) && labMeta.learningObjectives.length > 0
    ? labMeta.learningObjectives.map((lo, i) => [
        `LO${i + 1}`,
        lo.objective || lo.text || `Master topic concepts`,
        lo.bloomLevel || "Applying",
        lo.co || `CO${i + 1}`,
      ])
    : [
        ["LO1", "Explain and demonstrate theoretical concepts", "Understanding", "CO1"],
        ["LO2", "Execute hands-on laboratory procedures and verify output", "Applying", "CO2"],
        ["LO3", "Analyze findings and synthesize evaluation results", "Evaluating", "CO3"],
      ];

  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
    headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 8.5 },
    head: [["LO #", "Learning Objective", "Bloom's Level", "Course Outcome (CO)"]],
    body: loRows,
    columnStyles: {
      0: { cellWidth: 16, fontStyle: "bold", halign: "center" },
      1: { cellWidth: "auto" },
      2: { cellWidth: 28, halign: "center" },
      3: { cellWidth: 26, fontStyle: "bold", halign: "center" },
    },
  });
  currentY = doc.lastAutoTable.finalY + 4;

  // Student Info Block (Student copy only)
  if (!isInstructorCopy) {
    ensurePageSpace(18);
    autoTable(doc, {
      startY: currentY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
      body: [
        [
          "Student Name: ____________________________________________",
          "Section: ____________________",
        ],
        [
          `Date Performed: _________________________________________`,
          "Score:   _______ / 100 pts",
        ],
      ],
    });
    currentY = doc.lastAutoTable.finalY + 5;
  }

  // Helper: Format Answer Content for tables
  function formatQuestionContent(q, isStudent) {
    let text = q.question || q.task || "";
    if (q.type === "multiple_choice" && q.options) {
      text += "\n\nOptions:";
      Object.entries(q.options).forEach(([k, v]) => {
        text += `\n   ${k.toUpperCase()}. ${v}`;
      });
    }
    return text;
  }

  function formatAnswerContent(q, isStudent) {
    if (isStudent) {
      if (q.type === "multiple_choice") {
        return "Answer: [   ]\n\n";
      }
      return "Answer:\n\n\n\n\n";
    }
    // Instructor copy
    if (q.type === "multiple_choice") {
      const correctKey = (q.answer || "").toUpperCase();
      const optionText = q.options && q.options[q.answer?.toLowerCase()] ? ` — ${q.options[q.answer?.toLowerCase()]}` : "";
      return `✓ KEY: [ ${correctKey} ]${optionText}`;
    }
    return `Model Answer / Rubric:\n${q.answer || "N/A"}`;
  }

  // Pre-Lab Table
  if (includePre && preLab.length > 0) {
    const preLabBody = preLab.map((q, i) => [
      `Q${i + 1}`,
      formatQuestionContent(q, !isInstructorCopy),
      q.co || "CO1",
      `${q.points || 5} pts`,
      formatAnswerContent(q, !isInstructorCopy),
    ]);

    autoTable(doc, {
      startY: currentY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
      headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 9 },
      head: [
        [
          {
            content: `PART I: PRE-LABORATORY ACTIVITIES (Prior Knowledge & Concepts — ${LAB_POINTS.PRE_LAB} pts)`,
            colSpan: 5,
            styles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold" },
          },
        ],
        ["Item #", "Question / Conceptual Task", "CO", "Points", isInstructorCopy ? "Model Answer / Key" : "Answer Space"],
      ],
      body: preLabBody,
      columnStyles: {
        0: { cellWidth: 16, fontStyle: "bold", halign: "center" },
        1: { cellWidth: "auto" },
        2: { cellWidth: 16, fontStyle: "bold", halign: "center" },
        3: { cellWidth: 18, halign: "center" },
        4: { cellWidth: 50 },
      },
    });
    currentY = doc.lastAutoTable.finalY + 5;
  }

  // In-Lab Table
  if (includeIn && inLab.length > 0) {
    const inLabBody = inLab.map((step, i) => {
      const partPrefix = step.part ? `[${step.part}]\n` : "";
      const taskTitle = step.task || `Step ${step.step || i + 1} Procedure`;
      const instr = step.instruction ? `\n\nInstructions:\n${step.instruction}` : "";
      const taskCell = `${partPrefix}${taskTitle}${instr}`;
      const expected = step.expectedOutput || "Successful operation and verification without runtime errors.";
      
      const stepContent = isInstructorCopy
        ? `Model Verification / Expectation:\n${step.expectedOutput || "Verified output matches criteria."}\n\nValidation Criteria:\n${step.verificationCriteria || step.answer || "Output meets specified benchmark."}${step.instructorNotes ? `\n\nTeaching Guidance:\n${step.instructorNotes}` : ""}`
        : "[  ] Step Completed & Verified\n\nStudent Observations / Notes:\n\n\n";

      return [
        `Step ${step.step || i + 1}`,
        taskCell,
        expected,
        step.co || "CO2",
        `${step.points || 10} pts`,
        stepContent,
      ];
    });

    autoTable(doc, {
      startY: currentY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
      headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 9 },
      head: [
        [
          {
            content: `PART II: IN-LABORATORY HANDS-ON PROCEDURES (${LAB_POINTS.IN_LAB} pts)`,
            colSpan: 6,
            styles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold" },
          },
        ],
        ["Step #", "Task / Procedure Instructions", "Expected Verification", "CO", "Points", isInstructorCopy ? "Verification Criteria" : "Done / Notes"],
      ],
      body: inLabBody,
      columnStyles: {
        0: { cellWidth: 18, fontStyle: "bold", halign: "center" },
        1: { cellWidth: "auto" },
        2: { cellWidth: 38 },
        3: { cellWidth: 14, fontStyle: "bold", halign: "center" },
        4: { cellWidth: 16, halign: "center" },
        5: { cellWidth: 42 },
      },
    });
    currentY = doc.lastAutoTable.finalY + 5;
  }

  // Post-Lab Table
  if (includePost && postLab.length > 0) {
    const postLabBody = postLab.map((q, i) => [
      `Item ${i + 1}`,
      formatQuestionContent(q, !isInstructorCopy),
      q.co || "CO3",
      `${q.points || 10} pts`,
      formatAnswerContent(q, !isInstructorCopy),
    ]);

    autoTable(doc, {
      startY: currentY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
      headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 9 },
      head: [
        [
          {
            content: `PART III: POST-LABORATORY EVALUATION & REFLECTION (${LAB_POINTS.POST_LAB} pts)`,
            colSpan: 5,
            styles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold" },
          },
        ],
        ["Item #", "Analysis / Reflection Question", "CO", "Points", isInstructorCopy ? "Model Answer / Rubric" : "Answer Space"],
      ],
      body: postLabBody,
      columnStyles: {
        0: { cellWidth: 16, fontStyle: "bold", halign: "center" },
        1: { cellWidth: "auto" },
        2: { cellWidth: 16, fontStyle: "bold", halign: "center" },
        3: { cellWidth: 18, halign: "center" },
        4: { cellWidth: 50 },
      },
    });
    currentY = doc.lastAutoTable.finalY + 5;
  }

  // 4/3/2/1/0 Official Rubric Table
  const rubricData = topic?.rubric || topic?.syllabusLab?.rubric || OFFICIAL_RUBRICS.PROGRAMMING;
  const rubricRows = rubricData.map((item) => [
    item.criteria,
    item.scale["4"] || "100% complete",
    item.scale["3"] || "75% complete",
    item.scale["2"] || "50% complete",
    item.scale["1"] || "< 50% complete",
    item.scale["0"] || "No progress",
  ]);

  ensurePageSpace(35);
  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 7.5, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor },
    headStyles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold", fontSize: 8 },
    head: [
      [
        {
          content: "OFFICIAL STI WNU CICT LABORATORY GRADING RUBRIC (4/3/2/1/0 Scale)",
          colSpan: 6,
          styles: { fillColor: yellowHeaderColor, textColor: blackTextColor, fontStyle: "bold" },
        },
      ],
      ["Criteria", "4 - Exemplary", "3 - Proficient", "2 - Developing", "1 - Beginning", "0 - Incomplete"],
    ],
    body: rubricRows,
    columnStyles: {
      0: { cellWidth: 32, fontStyle: "bold" },
      1: { cellWidth: "auto" },
      2: { cellWidth: "auto" },
      3: { cellWidth: "auto" },
      4: { cellWidth: "auto" },
      5: { cellWidth: "auto" },
    },
  });
  currentY = doc.lastAutoTable.finalY + 4;

  // Total Points Summary Line
  let totalPtsString = `TOTAL POINTS: Pre-Lab (${LAB_POINTS.PRE_LAB} pts) + In-Lab (${LAB_POINTS.IN_LAB} pts) + Post-Lab (${LAB_POINTS.POST_LAB} pts) = 100 pts.`;
  if (!includePre && includeIn && !includePost) totalPtsString = `TOTAL POINTS: In-Lab = ${LAB_POINTS.IN_LAB} pts.`;
  else if (includePre && !includeIn && !includePost) totalPtsString = `TOTAL POINTS: Pre-Lab = ${LAB_POINTS.PRE_LAB} pts.`;
  else if (!includePre && !includeIn && includePost) totalPtsString = `TOTAL POINTS: Post-Lab = ${LAB_POINTS.POST_LAB} pts.`;

  ensurePageSpace(12);
  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontStyle: "bold", fontSize: 9, lineColor: borderColor, lineWidth: 0.2, halign: "center" },
    body: [[totalPtsString]],
  });
  currentY = doc.lastAutoTable.finalY + 4;

  // 4-Column Official Signature Block
  const sigHeaders = [
    "Prepared by:",
    "Reviewed by:",
    "Verified by:",
    "Approved by:",
  ];
  const sigNames = [
    `${activeSigs.preparedBy.name}\n${activeSigs.preparedBy.title}`,
    `${activeSigs.reviewedBy.name}\n${activeSigs.reviewedBy.title}`,
    `${activeSigs.verifiedBy.name}\n${activeSigs.verifiedBy.title}`,
    `${activeSigs.approvedBy.name}\n${activeSigs.approvedBy.title}`,
  ];

  ensurePageSpace(35);
  autoTable(doc, {
    startY: currentY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8, lineColor: borderColor, lineWidth: 0.2, textColor: blackTextColor, halign: "center" },
    headStyles: { fillColor: [245, 245, 245], textColor: blackTextColor, fontStyle: "bold", fontSize: 8 },
    head: [sigHeaders],
    body: [
      ["\n\n\n", "\n\n\n", "\n\n\n", "\n\n\n"], // Signature writing space
      sigNames,
    ],
  });

  // Stamp Consistent Official STI Letterhead Header & Page Footer on EVERY page (1 to totalPages)
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // 1. Official STI Letterhead Banner matching official STI WNU CICT standard
    const headerWidth = 98;
    const headerHeight = headerWidth * STI_LETTERHEAD_RATIO; // 98 * (127/756) = 16.48 mm
    if (STI_LETTERHEAD) {
      try {
        doc.addImage(STI_LETTERHEAD, "PNG", margin, 5, headerWidth, headerHeight);
      } catch (err) {
        console.warn("Could not render STI letterhead image:", err);
      }
    }

    // Right: Document Title & Metadata
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...stiBlue);
    doc.text("LABORATORY MANUAL", pageWidth - margin, 11, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(courseCode.toUpperCase(), pageWidth - margin, 15.5, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(140, 150, 165);
    doc.text(
      isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY",
      pageWidth - margin,
      19.5,
      { align: "right" }
    );

    // Header divider line (at y = 22.5 mm, leaving 3.5mm padding before content at y = 26mm)
    doc.setDrawColor(...stiBlue);
    doc.setLineWidth(0.4);
    doc.line(margin, 22.5, pageWidth - margin, 22.5);

    // 2. Footer on every page: "{CourseCode} - {AssessmentTask} — Page i of N"
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${courseCode} - ${assessmentTask} — Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" }
    );
  }

  // Trigger Save / Download
  const weekLabel = labMeta.week || topic?.weekLabel || topic?.week || "";
  const filename = getExportFilename({
    courseCode,
    assessmentTask,
    section,
    isInstructorCopy,
    extension: "pdf",
    weekLabel,
  });

  // Set standard PDF document metadata so PDF readers (Edge, Chrome, Acrobat) display the real title
  doc.setDocumentProperties({
    title: filename.replace(/\.pdf$/i, ""),
    subject: `${courseCode} - ${assessmentTask} (${section})`,
    author: "STI West Negros University",
    creator: "SmartLab STI WNU CICT",
    keywords: `STI WNU, Laboratory Manual, BSIT, ${courseCode}, ${assessmentTask}`,
  });

  if (autoPrint && typeof doc.autoPrint === "function") {
    try {
      doc.autoPrint();
    } catch (printErr) {
      console.warn("doc.autoPrint warning:", printErr);
    }
  }

  if (autoDownload && typeof window !== "undefined" && window.document) {
    try {
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.setAttribute("download", filename);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 5000);
    } catch {
      doc.save(filename);
    }
  }
  return doc;
}

// ============================================================================
// WORD (DOCX) EXPORT SERVICE
// ============================================================================

export async function exportLabToDocx({
  topic,
  subject,
  questions,
  section = "complete",
  isInstructorCopy = false,
  includeVisionMission = false,
  signatories = null,
}) {
  const headerMeta = topic?.header || topic?.syllabusLab?.header || {};
  const labMeta = topic?.labMeta || topic?.syllabusLab?.labMeta || {};
  const courseCode = headerMeta.courseCode || subject?.code || "BSIT";
  const courseTitle = headerMeta.courseTitle || subject?.name || "Laboratory Course";
  const assessmentTask = labMeta.assessmentTask || "01 Laboratory Exercise 1";

  const { preLab, inLab, postLab } = extractQuestions(topic, questions);
  const activeSigs = { ...OFFICIAL_SIGNATORIES, ...(signatories || {}) };

  const sLower = String(section).toLowerCase();
  const includePre = sLower.includes("pre") || sLower.includes("complete") || sLower === "all";
  const includeIn = sLower.includes("in") || sLower.includes("complete") || sLower === "all";
  const includePost = sLower.includes("post") || sLower.includes("complete") || sLower === "all";

  // Docx styling definitions
  const blackBorder = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const tableBorders = {
    top: blackBorder,
    bottom: blackBorder,
    left: blackBorder,
    right: blackBorder,
    insideHorizontal: blackBorder,
    insideVertical: blackBorder,
  };

  const yellowHeaderShading = {
    fill: "FFFF00",
    type: ShadingType.CLEAR,
  };

  const instructorBannerShading = {
    fill: "FEF08A", // Soft gold/amber
    type: ShadingType.CLEAR,
  };

  const studentBannerShading = {
    fill: "E0F2FE", // Soft light blue/cyan
    type: ShadingType.CLEAR,
  };

  const bodyParagraphs = [];

  // Helper cell creator that splits newlines into separate paragraphs to prevent Word text overlap/clipping
  const createCell = (text, opts = {}) => {
    const raw = String(text ?? "");
    const lines = raw.split("\n");
    const paragraphs = lines.map(
      (line) =>
        new Paragraph({
          alignment: opts.alignment || AlignmentType.LEFT,
          spacing: { after: 30, before: 20 },
          children: [
            new TextRun({
              text: line,
              bold: opts.bold || false,
              size: opts.size || 19, // 9.5 pt in half-points
              font: "Calibri",
              color: opts.color || "000000",
            }),
          ],
        })
    );

    return new TableCell({
      shading: opts.shading,
      columnSpan: opts.columnSpan,
      children: paragraphs.length > 0 ? paragraphs : [new Paragraph({})],
    });
  };

  // 1. Prominent Document Header Banner (Instructor with Answer Key vs Student without Answer Key)
  const docVersionTitle = isInstructorCopy
    ? "INSTRUCTOR VERSION – WITH ANSWER KEY"
    : "STUDENT VERSION – WITHOUT ANSWER KEY";
  const docVersionSub = isInstructorCopy
    ? "CONFIDENTIAL FACULTY EVALUATION & ASSESSMENT GUIDE\nContains complete answer keys, suggested responses, step-by-step verification criteria, expected outputs, and grading rubrics."
    : "OFFICIAL STUDENT LABORATORY ACTIVITY MANUAL\nComplete all assigned Pre-Lab readiness questions, In-Lab hands-on procedures, and Post-Lab reflection analysis.";

  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            createCell(docVersionTitle, {
              bold: true,
              size: 26,
              alignment: AlignmentType.CENTER,
              shading: isInstructorCopy ? instructorBannerShading : studentBannerShading,
              color: isInstructorCopy ? "854D0E" : "0369A1",
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            createCell(docVersionSub, {
              alignment: AlignmentType.CENTER,
              size: 18,
              color: "334155",
            }),
          ],
        }),
      ],
    })
  );
  bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));

  // 2. Student Submission Information Block (Student Copy Only)
  if (!isInstructorCopy) {
    bodyParagraphs.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              createCell("Student Name: __________________________________________________", { bold: true }),
              createCell("Section / Group: ____________________", { bold: true }),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              createCell("Student ID Number: ____________________________________________", { bold: true }),
              createCell("Date Conducted: ____________________", { bold: true }),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              createCell(`Subject: ${courseCode} — ${courseTitle}`),
              createCell("Rating / Score: ________ / 100 pts", { bold: true, color: "0369A1" }),
            ],
          }),
        ],
      })
    );
    bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));
  }

  // Optional Vision & Mission Table
  if (includeVisionMission) {
    bodyParagraphs.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              createCell("STI WEST NEGROS UNIVERSITY — INSTITUTIONAL STATEMENTS", {
                bold: true,
                shading: yellowHeaderShading,
              }),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "VISION: ", bold: true, font: "Calibri", size: 18 }),
                      new TextRun({ text: STI_VISION_MISSION.vision, font: "Calibri", size: 18 }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({ text: "MISSION: ", bold: true, font: "Calibri", size: 18 }),
                      new TextRun({ text: STI_VISION_MISSION.mission, font: "Calibri", size: 18 }),
                    ],
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({ text: "CORE VALUES: ", bold: true, font: "Calibri", size: 18 }),
                      new TextRun({ text: STI_VISION_MISSION.coreValues, font: "Calibri", size: 18 }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
    bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));
  }

  // Course Info Table
  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            createCell("Course Code", { bold: true, shading: yellowHeaderShading }),
            createCell("Course Title", { bold: true, shading: yellowHeaderShading }),
            createCell("Credit", { bold: true, shading: yellowHeaderShading }),
            createCell("Prerequisite", { bold: true, shading: yellowHeaderShading }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            createCell(courseCode),
            createCell(courseTitle),
            createCell(headerMeta.credit || "2 units lec, 1 unit lab"),
            createCell(headerMeta.prerequisite || "None"),
          ],
        }),
      ],
    })
  );
  bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));

  // Lab Details Table
  const subtopicsText = Array.isArray(labMeta.subtopics) && labMeta.subtopics.length > 0
    ? labMeta.subtopics.map((s) => `• ${s}`).join("\n")
    : "Comprehensive laboratory exploration";

  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            createCell("Assessment Task", { bold: true, shading: yellowHeaderShading }),
            createCell("Week", { bold: true, shading: yellowHeaderShading }),
            createCell("Lab Hours", { bold: true, shading: yellowHeaderShading }),
            createCell("Topic", { bold: true, shading: yellowHeaderShading }),
            createCell("Teaching Activity", { bold: true, shading: yellowHeaderShading }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            createCell(assessmentTask),
            createCell(labMeta.week ? `Week ${labMeta.week}` : "Week 1-2"),
            createCell(labMeta.labHours ? `${labMeta.labHours} hrs` : "3 hrs"),
            createCell(labMeta.topic || topic?.title || "Laboratory Activity"),
            createCell(labMeta.teachingActivity || "Lecture-Demonstration"),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            createCell(`Subtopics Covered:\n${subtopicsText}`, { columnSpan: 5, size: 18 }),
          ],
        }),
      ],
    })
  );
  bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));

  // Learning Objectives Table
  const loTableRows = [
    new TableRow({
      cantSplit: true,
      children: [
        createCell("LO #", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
        createCell("Learning Objective", { bold: true, shading: yellowHeaderShading }),
        createCell("Bloom's Level", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
        createCell("Course Outcome (CO)", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
      ],
    }),
  ];

  const los = Array.isArray(labMeta.learningObjectives) && labMeta.learningObjectives.length > 0
    ? labMeta.learningObjectives
    : [
        { objective: "Demonstrate conceptual foundations", bloomLevel: "Understanding", co: "CO1" },
        { objective: "Execute hands-on laboratory exercises and procedures", bloomLevel: "Applying", co: "CO2" },
        { objective: "Evaluate and reflect on laboratory findings", bloomLevel: "Evaluating", co: "CO3" },
      ];

  los.forEach((lo, i) => {
    loTableRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          createCell(`LO${i + 1}`, { bold: true, alignment: AlignmentType.CENTER }),
          createCell(lo.objective || lo.text || "Objective item"),
          createCell(lo.bloomLevel || "Applying", { alignment: AlignmentType.CENTER }),
          createCell(lo.co || `CO${i + 1}`, { bold: true, alignment: AlignmentType.CENTER }),
        ],
      })
    );
  });

  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: loTableRows,
    })
  );
  bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));

  // Part I: Pre-Lab Section Table
  if (includePre && preLab.length > 0) {
    const preRows = [
      new TableRow({
        cantSplit: true,
        children: [
          createCell(
            `PART I: PRE-LABORATORY READINESS ACTIVITIES (${LAB_POINTS.PRE_LAB} pts)`,
            {
              columnSpan: 5,
              bold: true,
              shading: yellowHeaderShading,
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          createCell("Item #", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell("Question / Conceptual Task", { bold: true, shading: yellowHeaderShading }),
          createCell("CO", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell("Points", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell(
            isInstructorCopy ? "Model Answer & Verification Key" : "Student Answer Space",
            { bold: true, shading: yellowHeaderShading }
          ),
        ],
      }),
    ];

    preLab.forEach((q, i) => {
      let qText = q.question || q.task || "";
      if (q.type === "multiple_choice" && q.options) {
        qText += "\n\nOptions:";
        Object.entries(q.options).forEach(([k, v]) => {
          qText += `\n   ${k.toUpperCase()}. ${v}`;
        });
      }

      let aText = "";
      if (isInstructorCopy) {
        if (q.type === "multiple_choice") {
          const correctKey = (q.answer || "").toUpperCase();
          const optionText =
            q.options && q.options[q.answer?.toLowerCase()]
              ? ` — ${q.options[q.answer?.toLowerCase()]}`
              : "";
          aText = `✓ CORRECT KEY: [ ${correctKey} ]${optionText}`;
          if (q.explanation) {
            aText += `\n\nExplanation:\n${q.explanation}`;
          }
        } else {
          aText = `Suggested Model Answer / Solution:\n${q.answer || "Accurate technical response."}`;
          if (q.verificationCriteria) {
            aText += `\n\nKey Concepts Expected:\n${q.verificationCriteria}`;
          }
        }
      } else {
        if (q.type === "multiple_choice") {
          aText = "Student Answer: [ _____ ]\n";
        } else {
          aText =
            "Student Answer / Solution Space:\n___________________________________________________\n___________________________________________________\n___________________________________________________";
        }
      }

      preRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            createCell(`Q${i + 1}`, { bold: true, alignment: AlignmentType.CENTER }),
            createCell(qText),
            createCell(q.co || "CO1", { bold: true, alignment: AlignmentType.CENTER }),
            createCell(`${q.points || 5} pts`, { alignment: AlignmentType.CENTER }),
            createCell(aText, {
              color: isInstructorCopy ? "15803D" : "000000",
              bold: isInstructorCopy && q.type === "multiple_choice",
            }),
          ],
        })
      );
    });

    bodyParagraphs.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: preRows,
      })
    );
    bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));
  }

  // Part II: In-Lab Section Table
  if (includeIn && inLab.length > 0) {
    const inRows = [
      new TableRow({
        cantSplit: true,
        children: [
          createCell(
            `PART II: IN-LABORATORY HANDS-ON PROCEDURES (${LAB_POINTS.IN_LAB} pts)`,
            {
              columnSpan: 6,
              bold: true,
              shading: yellowHeaderShading,
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          createCell("Step #", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell("Task / Procedure Instructions", { bold: true, shading: yellowHeaderShading }),
          createCell("Expected Deliverable", { bold: true, shading: yellowHeaderShading }),
          createCell("CO", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell("Points", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell(
            isInstructorCopy ? "Verification Criteria & Guidance" : "Checklist / Observations",
            { bold: true, shading: yellowHeaderShading }
          ),
        ],
      }),
    ];

    inLab.forEach((step, i) => {
      const partPrefix = step.part ? `[${step.part}]\n` : "";
      const taskTitle = step.task || `Step ${step.step || i + 1} Procedure`;
      const instr = step.instruction ? `\n\nInstructions:\n${step.instruction}` : "";
      const fullTaskCell = `${partPrefix}${taskTitle}${instr}`;
      const expected = step.expectedOutput || "Successful operation and verifiable output without errors.";

      let evalCell = "";
      if (isInstructorCopy) {
        const criteria = step.verificationCriteria || step.answer || "Output precisely matches procedure requirements.";
        evalCell = `Model Verification Criteria:\n${criteria}`;
        if (step.instructorNotes) {
          evalCell += `\n\nTeaching Guidance / Notes:\n${step.instructorNotes}`;
        }
      } else {
        evalCell =
          "[  ] Step Completed and Verified\n\nStudent Observations / Output Notes:\n___________________________________________________\n___________________________________________________";
      }

      inRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            createCell(`Step ${step.step || i + 1}`, { bold: true, alignment: AlignmentType.CENTER }),
            createCell(fullTaskCell),
            createCell(expected),
            createCell(step.co || "CO2", { bold: true, alignment: AlignmentType.CENTER }),
            createCell(`${step.points || 10} pts`, { alignment: AlignmentType.CENTER }),
            createCell(evalCell, {
              color: isInstructorCopy ? "15803D" : "000000",
            }),
          ],
        })
      );
    });

    bodyParagraphs.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: inRows,
      })
    );
    bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));
  }

  // Part III: Post-Lab Section Table
  if (includePost && postLab.length > 0) {
    const postRows = [
      new TableRow({
        cantSplit: true,
        children: [
          createCell(
            `PART III: POST-LABORATORY ANALYSIS & REFLECTION (${LAB_POINTS.POST_LAB} pts)`,
            {
              columnSpan: 5,
              bold: true,
              shading: yellowHeaderShading,
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          createCell("Item #", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell("Analysis / Reflection Question", { bold: true, shading: yellowHeaderShading }),
          createCell("CO", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell("Points", { bold: true, shading: yellowHeaderShading, alignment: AlignmentType.CENTER }),
          createCell(
            isInstructorCopy ? "Model Answer & Solution Benchmark" : "Student Analysis Space",
            { bold: true, shading: yellowHeaderShading }
          ),
        ],
      }),
    ];

    postLab.forEach((q, i) => {
      let qText = q.question || q.task || "";
      if (q.type === "multiple_choice" && q.options) {
        qText += "\n\nOptions:";
        Object.entries(q.options).forEach(([k, v]) => {
          qText += `\n   ${k.toUpperCase()}. ${v}`;
        });
      }

      let aText = "";
      if (isInstructorCopy) {
        if (q.type === "multiple_choice") {
          const correctKey = (q.answer || "").toUpperCase();
          const optionText =
            q.options && q.options[q.answer?.toLowerCase()]
              ? ` — ${q.options[q.answer?.toLowerCase()]}`
              : "";
          aText = `✓ CORRECT KEY: [ ${correctKey} ]${optionText}`;
        } else {
          aText = `Suggested Model Answer / Benchmark:\n${q.answer || "Accurate comprehensive synthesis."}`;
        }
      } else {
        if (q.type === "multiple_choice") {
          aText = "Student Answer: [ _____ ]\n";
        } else {
          aText =
            "Student Analysis & Reflection Space:\n___________________________________________________\n___________________________________________________\n___________________________________________________\n___________________________________________________";
        }
      }

      postRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            createCell(`Item ${i + 1}`, { bold: true, alignment: AlignmentType.CENTER }),
            createCell(qText),
            createCell(q.co || "CO3", { bold: true, alignment: AlignmentType.CENTER }),
            createCell(`${q.points || 10} pts`, { alignment: AlignmentType.CENTER }),
            createCell(aText, {
              color: isInstructorCopy ? "15803D" : "000000",
              bold: isInstructorCopy && q.type === "multiple_choice",
            }),
          ],
        })
      );
    });

    bodyParagraphs.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: postRows,
      })
    );
    bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));
  }

  // 4/3/2/1/0 Official Rubric Table
  const rubricData = topic?.rubric || topic?.syllabusLab?.rubric || OFFICIAL_RUBRICS.PROGRAMMING;
  const rubricTableRows = [
    new TableRow({
      cantSplit: true,
      children: [
        createCell("OFFICIAL STI WNU CICT LABORATORY GRADING RUBRIC (4/3/2/1/0 Scale)", {
          columnSpan: 6,
          bold: true,
          shading: yellowHeaderShading,
        }),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        createCell("Criteria", { bold: true, shading: yellowHeaderShading }),
        createCell("4 - Exemplary", { bold: true, shading: yellowHeaderShading }),
        createCell("3 - Proficient", { bold: true, shading: yellowHeaderShading }),
        createCell("2 - Developing", { bold: true, shading: yellowHeaderShading }),
        createCell("1 - Beginning", { bold: true, shading: yellowHeaderShading }),
        createCell("0 - Incomplete", { bold: true, shading: yellowHeaderShading }),
      ],
    }),
  ];

  rubricData.forEach((item) => {
    rubricTableRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          createCell(item.criteria, { bold: true }),
          createCell(item.scale["4"] || "100% complete", { size: 17 }),
          createCell(item.scale["3"] || "75% complete", { size: 17 }),
          createCell(item.scale["2"] || "50% complete", { size: 17 }),
          createCell(item.scale["1"] || "< 50% complete", { size: 17 }),
          createCell(item.scale["0"] || "No progress", { size: 17 }),
        ],
      })
    );
  });

  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: rubricTableRows,
    })
  );
  bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));

  // Total Points Summary Row
  let totalPtsString = `TOTAL EVALUATION: Pre-Lab (${LAB_POINTS.PRE_LAB} pts) + In-Lab (${LAB_POINTS.IN_LAB} pts) + Post-Lab (${LAB_POINTS.POST_LAB} pts) = 100 pts.`;
  if (!includePre && includeIn && !includePost) totalPtsString = `TOTAL EVALUATION: In-Lab = ${LAB_POINTS.IN_LAB} pts.`;
  else if (includePre && !includeIn && !includePost) totalPtsString = `TOTAL EVALUATION: Pre-Lab = ${LAB_POINTS.PRE_LAB} pts.`;
  else if (!includePre && !includeIn && includePost) totalPtsString = `TOTAL EVALUATION: Post-Lab = ${LAB_POINTS.POST_LAB} pts.`;

  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            createCell(totalPtsString, { bold: true, alignment: AlignmentType.CENTER, size: 20 }),
          ],
        }),
      ],
    })
  );
  bodyParagraphs.push(new Paragraph({ spacing: { after: 120 } }));

  // 4-Column Official Signature Table
  bodyParagraphs.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableBorders,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            createCell("Prepared by:", { bold: true, alignment: AlignmentType.CENTER }),
            createCell("Reviewed by:", { bold: true, alignment: AlignmentType.CENTER }),
            createCell("Verified by:", { bold: true, alignment: AlignmentType.CENTER }),
            createCell("Approved by:", { bold: true, alignment: AlignmentType.CENTER }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            createCell("\n\n\n", { alignment: AlignmentType.CENTER }),
            createCell("\n\n\n", { alignment: AlignmentType.CENTER }),
            createCell("\n\n\n", { alignment: AlignmentType.CENTER }),
            createCell("\n\n\n", { alignment: AlignmentType.CENTER }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            createCell(`${activeSigs.preparedBy.name}\n${activeSigs.preparedBy.title}`, { bold: true, alignment: AlignmentType.CENTER }),
            createCell(`${activeSigs.reviewedBy.name}\n${activeSigs.reviewedBy.title}`, { bold: true, alignment: AlignmentType.CENTER }),
            createCell(`${activeSigs.verifiedBy.name}\n${activeSigs.verifiedBy.title}`, { bold: true, alignment: AlignmentType.CENTER }),
            createCell(`${activeSigs.approvedBy.name}\n${activeSigs.approvedBy.title}`, { bold: true, alignment: AlignmentType.CENTER }),
          ],
        }),
      ],
    })
  );

  // Build Full Document
  const doc = new Document({
    sections: [
      {
        properties: {},
        headers: {
          default: new Header({
            children: [
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.NONE },
                  bottom: { style: BorderStyle.SINGLE, size: 6, color: "003366" },
                  left: { style: BorderStyle.NONE },
                  right: { style: BorderStyle.NONE },
                  insideHorizontal: { style: BorderStyle.NONE },
                  insideVertical: { style: BorderStyle.NONE },
                },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 25, type: WidthType.PERCENTAGE },
                        children: [
                          new Paragraph({
                            children: [
                              new TextRun({ text: "STI CICT", bold: true, size: 26, color: "003366", font: "Calibri" }),
                            ],
                          }),
                        ],
                      }),
                      new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            children: [
                              new TextRun({ text: "LABORATORY MANUAL", bold: true, size: 22, font: "Calibri" }),
                              new TextRun({
                                text: `\n${isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY"}`,
                                bold: true,
                                size: 16,
                                font: "Calibri",
                                color: isInstructorCopy ? "854D0E" : "0369A1",
                              }),
                            ],
                          }),
                        ],
                      }),
                      new TableCell({
                        width: { size: 25, type: WidthType.PERCENTAGE },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.RIGHT,
                            children: [
                              new TextRun({
                                text: "College of Information and Communications Technology\nSTI West Negros University",
                                size: 16,
                                color: "003366",
                                font: "Calibri",
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `${courseCode} - ${assessmentTask} • ${isInstructorCopy ? "INSTRUCTOR COPY (WITH ANSWER KEY)" : "STUDENT COPY (WITHOUT ANSWER KEY)"} — Page `,
                    size: 18,
                    font: "Calibri",
                  }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Calibri" }),
                  new TextRun({ text: " of ", size: 18, font: "Calibri" }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, font: "Calibri" }),
                ],
              }),
            ],
          }),
        },
        children: bodyParagraphs,
      },
    ],
  });

  const weekLabel = labMeta.week || topic?.weekLabel || topic?.week || "";
  const filename = getExportFilename({
    courseCode,
    assessmentTask,
    section,
    isInstructorCopy,
    extension: "docx",
    weekLabel,
  });

  // Browser download
  if (typeof window !== "undefined" && window.document) {
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return doc;
}

// ============================================================================
// CONVENIENCE DEDICATED EXPORT METHODS FOR INSTRUCTOR & STUDENT VERSIONS
// ============================================================================

/**
 * Exports the complete editable Word (.docx) Instructor Version (With Answer Key)
 */
export async function exportInstructorManualDocx(params) {
  return await exportLabToDocx({ ...params, isInstructorCopy: true });
}

/**
 * Exports the complete editable Word (.docx) Student Version (Without Answer Key)
 */
export async function exportStudentManualDocx(params) {
  return await exportLabToDocx({ ...params, isInstructorCopy: false });
}

/**
 * Automatically exports BOTH versions in Word (.docx) format:
 * 1. Instructor Version (With Answer Key)
 * 2. Student Version (Without Answer Key)
 */
export async function exportBothManualVersionsDocx(params) {
  const instructorDoc = await exportInstructorManualDocx(params);
  // Brief pause so browser permits successive file downloads
  await new Promise((resolve) => setTimeout(resolve, 800));
  const studentDoc = await exportStudentManualDocx(params);
  return { instructorDoc, studentDoc };
}

/**
 * Exports the PDF Instructor Version (With Answer Key)
 */
export function exportInstructorManualPdf(params) {
  return exportLabToPdf({ ...params, isInstructorCopy: true });
}

/**
 * Exports the PDF Student Version (Without Answer Key)
 */
export function exportStudentManualPdf(params) {
  return exportLabToPdf({ ...params, isInstructorCopy: false });
}

/**
 * Automatically exports BOTH versions in PDF format:
 * 1. Instructor Version (With Answer Key)
 * 2. Student Version (Without Answer Key)
 */
export async function exportBothManualVersionsPdf(params) {
  const instructorPdf = exportInstructorManualPdf(params);
  await new Promise((resolve) => setTimeout(resolve, 800));
  const studentPdf = exportStudentManualPdf(params);
  return { instructorPdf, studentPdf };
}
