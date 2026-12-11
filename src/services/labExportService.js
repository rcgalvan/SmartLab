import {
  LAB_POINTS,
  OFFICIAL_RUBRICS,
  STI_VISION_MISSION,
  CICT_STATEMENTS,
  BSCS_PROGRAM_OUTCOMES,
  SYLLABUS_GRADING_DISTRIBUTION,
  SYLLABUS_SIGNATURE_ROLES,
  sortAndNormalizeChoices,
} from "../constants/syllabusConfig.js";
import { STI_LETTERHEAD, STI_LETTERHEAD_RATIO } from "./stiLetterhead.js";
export { formatWeekLabelForFilename, getExportFilename } from "./exportFilenameHelper.js";
import { formatWeekLabelForFilename, getExportFilename } from "./exportFilenameHelper.js";
import { exportCos1003ToDocx, exportCos1003ToPdf } from "./coscExportBuilder.js";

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

function resolveManualMetadata(topic, subject, signatories) {
  const syllabus = topic?.syllabus || subject?.parsedSyllabus || subject?.syllabus || {};
  const headerMeta = topic?.header || topic?.syllabusLab?.header || {};
  const labMeta = topic?.labMeta || topic?.syllabusLab?.labMeta || {};

  const courseCode = headerMeta.courseCode || subject?.code || syllabus?.courseCode || "";
  const courseTitle = headerMeta.courseTitle || subject?.title || subject?.name || syllabus?.courseTitle || "";
  const credit = headerMeta.credit || subject?.credit || subject?.units || syllabus?.credit || syllabus?.units || "";
  const courseDescription = headerMeta.courseDescription || subject?.description || syllabus?.courseDescription || "";
  const prerequisite = headerMeta.prerequisite || subject?.prerequisite || syllabus?.prerequisite || syllabus?.prerequisites || "";
  const assessmentTask = labMeta.assessmentTask || topic?.assessmentTask || "Laboratory Exercise";
  const weekLabel = labMeta.weekLabel || topic?.weekLabel || "";
  const lecHours = labMeta.lecHours ?? topic?.lecHours ?? "";
  const labHours = labMeta.labHours ?? topic?.labHours ?? "";
  const topicTitle = labMeta.topic || topic?.topic || topic?.title || "";
  const subtopics = Array.isArray(labMeta.subtopics) ? labMeta.subtopics : Array.isArray(topic?.subtopics) ? topic.subtopics : [];
  const teachingActivities = Array.isArray(labMeta.teachingActivities) ? labMeta.teachingActivities : [];
  const learningObjectives = Array.isArray(labMeta.learningObjectives) ? labMeta.learningObjectives : [];

  const courseOutcomes = Array.isArray(syllabus?.courseOutcomes)
    ? syllabus.courseOutcomes
    : Array.isArray(topic?.courseOutcomes)
    ? topic.courseOutcomes
    : [];
  const poMatrix = syllabus?.poMatrix || topic?.poMatrix || {};

  const mandatedBook = syllabus?.mandatedBook ?? "";
  const coursewareReferences = Array.isArray(syllabus?.coursewareReferences)
    ? syllabus.coursewareReferences
    : syllabus?.coursewareReferences
    ? [syllabus.coursewareReferences]
    : [];
  const bookReferences = Array.isArray(syllabus?.bookReferences)
    ? syllabus.bookReferences
    : syllabus?.bookReferences
    ? [syllabus.bookReferences]
    : [];
  const courseRequirements = Array.isArray(syllabus?.courseRequirements)
    ? syllabus.courseRequirements
    : syllabus?.courseRequirements
    ? [syllabus.courseRequirements]
    : [];

  const contentRows =
    Array.isArray(syllabus?.contentRows) && syllabus.contentRows.length > 0
      ? syllabus.contentRows
      : [
          ...(labMeta.period ? [{ isPeriodHeader: true, period: labMeta.period }] : []),
          {
            learningObjectives,
            week: weekLabel,
            lecHrs: lecHours,
            labHrs: labHours,
            topic: topicTitle,
            subtopics,
            teachingActivity: teachingActivities,
            assessmentTask,
            courseOutcomes: labMeta.courseOutcomes || "",
            slide: labMeta.slide ?? "",
            iGuide: labMeta.iGuide ?? "",
            studentHandouts: labMeta.studentHandouts ?? "",
          },
        ];

  const sigs = {
    preparedBy: {
      name: signatories?.preparedBy?.name || topic?.instructorName || "",
      title: signatories?.preparedBy?.title || "Faculty",
    },
    reviewedBy: {
      name: signatories?.reviewedBy?.name || "",
      title: signatories?.reviewedBy?.title || "Program Head",
    },
    verifiedBy: {
      name: signatories?.verifiedBy?.name || "",
      title: signatories?.verifiedBy?.title || "Dean",
    },
  };

  const rubric =
    Array.isArray(topic?.rubric) && topic.rubric.length > 0
      ? topic.rubric
      : /robot|hardware|circuit|sensor|arduino|microcontroller|embedded/i.test(`${courseCode} ${courseTitle} ${topicTitle}`)
      ? OFFICIAL_RUBRICS.HARDWARE
      : OFFICIAL_RUBRICS.PROGRAMMING;

  return {
    courseCode,
    courseTitle,
    credit,
    courseDescription,
    prerequisite,
    assessmentTask,
    weekLabel,
    topicTitle,
    courseOutcomes,
    poMatrix,
    mandatedBook,
    coursewareReferences,
    bookReferences,
    courseRequirements,
    contentRows,
    sigs,
    rubric,
  };
}

const fmtHrs = (v) => (v === 0 || v === "0" || v === "" || v === null || v === undefined ? "-" : String(v));

// ============================================================================
// PDF EXPORT SERVICE (LANDSCAPE SYLLABUS PDF FORMAT)
// ============================================================================

export async function exportLabToPdf({
  topic,
  subject,
  questions,
  activities = null,
  section = "complete",
  isInstructorCopy = false,
  includeVisionMission = true,
  signatories = null,
  autoDownload = true,
  autoPrint = false,
  format = "cosc1003",
}) {
  if (format !== "legacy") {
    const meta = resolveManualMetadata(topic, subject, signatories);
    const filename = getExportFilename(meta.courseCode, meta.weekLabel, isInstructorCopy, "pdf");
    return exportCos1003ToPdf({
      topic,
      subject,
      questions,
      activities,
      isInstructorCopy,
      signatories,
      filename,
      autoDownload,
      autoPrint,
    });
  }
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;
  const bottomSigY = pageHeight - 23;
  const tableMargin = { top: 12, bottom: 26, left: margin, right: margin };

  const meta = resolveManualMetadata(topic, subject, signatories);
  const { preLab, inLab, postLab } = extractQuestions(topic, questions);

  const sLower = String(section).toLowerCase();
  const includePre = sLower.includes("pre") || sLower.includes("complete") || sLower === "all";
  const includeIn = sLower.includes("in") || sLower.includes("complete") || sLower === "all";
  const includePost = sLower.includes("post") || sLower.includes("complete") || sLower === "all";

  const yellowFill = [255, 255, 0];
  const periodFill = [180, 198, 231];
  const black = [0, 0, 0];

  // Helper to draw 3-cell signature block at bottom of a page
  function drawSignatureBlockOnPage(yPos = bottomSigY) {
    autoTable(doc, {
      startY: yPos,
      margin: { top: 10, bottom: 4, left: margin, right: margin },
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 7.5,
        lineColor: black,
        lineWidth: 0.2,
        textColor: black,
        cellPadding: 2,
      },
      body: [
        SYLLABUS_SIGNATURE_ROLES.map((s) => {
          const nm = meta.sigs[s.key]?.name || "";
          const ttl = meta.sigs[s.key]?.title || s.role;
          return `${s.label}\n\n${nm}\n${ttl}`;
        }),
      ],
      columnStyles: {
        0: { cellWidth: contentWidth / 3 },
        1: { cellWidth: contentWidth / 3 },
        2: { cellWidth: contentWidth / 3 },
      },
    });
  }

  // ==================== PAGE 1: HEADER + VMO/IO + COURSE INFO + OUTCOMES ====================
  let y = 8;
  try {
    const logoW = 36;
    const logoH = logoW * STI_LETTERHEAD_RATIO;
    doc.addImage(STI_LETTERHEAD, "PNG", margin, y, logoW, Math.min(logoH, 16));
  } catch {
    // Ignore if image decode unavailable
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text(CICT_STATEMENTS.college, margin + 40, y + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(CICT_STATEMENTS.address, margin + 40, y + 8.5);
  doc.text(`Tel. ${CICT_STATEMENTS.telephone}`, margin + 40, y + 12.5);

  // Version tag top-right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text(
    isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY",
    pageWidth - margin,
    y + 5,
    { align: "right" }
  );

  y += 19;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("LABORATORY MANUAL & COURSE SYLLABUS", pageWidth / 2, y, { align: "center" });
  y += 4;

  if (includeVisionMission) {
    const vmoLeft = `STI WNU VISION:\n${STI_VISION_MISSION.vision}\n\nSTI WNU MISSION:\n${STI_VISION_MISSION.mission}\n\nSTI WNU CORE VALUES:\n${STI_VISION_MISSION.coreValues}`;
    const ioRight =
      "STI WNU INSTITUTIONAL OUTCOMES:\n\n" +
      STI_VISION_MISSION.institutionalOutcomes
        .map((io) => `${io.title} (${io.code}): ${io.text}`)
        .join("\n\n");

    autoTable(doc, {
      startY: y,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 7.5, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2.5 },
      body: [[vmoLeft, ioRight]],
      columnStyles: {
        0: { cellWidth: contentWidth * 0.36 },
        1: { cellWidth: contentWidth * 0.64 },
      },
    });
    y = doc.lastAutoTable.finalY;
  }

  // Course Code, Title, Units, Description, Pre-requisite
  autoTable(doc, {
    startY: y,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2.2 },
    body: [
      [
        { content: `COURSE CODE: ${meta.courseCode}`, styles: { fontStyle: "bold" } },
        { content: `COURSE TITLE: ${meta.courseTitle}`, styles: { fontStyle: "bold" } },
        { content: meta.credit, styles: { fontStyle: "bold" } },
      ],
      [
        { content: "COURSE DESCRIPTION:", styles: { fontStyle: "bold" } },
        { content: meta.courseDescription, colSpan: 2 },
      ],
      [
        { content: "PRE-REQUISITE:", styles: { fontStyle: "bold" } },
        { content: meta.prerequisite, colSpan: 2 },
      ],
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.22 },
      1: { cellWidth: contentWidth * 0.5 },
      2: { cellWidth: contentWidth * 0.28 },
    },
  });
  y = doc.lastAutoTable.finalY;

  // Course Outcomes + Legend + BSCS PO 1..10 matrix
  const coListText =
    meta.courseOutcomes.length > 0
      ? "At the end of the course, students should be able to:\n" +
        meta.courseOutcomes
          .map((co, idx) => (typeof co === "string" ? co : `${co.code || `CO${idx + 1}`}. ${co.text || co.description || ""}`))
          .join("\n")
      : "At the end of the course, students should be able to:";

  autoTable(doc, {
    startY: y,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 7.5, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2 },
    body: [
      [
        {
          content: "COURSE OUTCOMES:\n\nLegend:\nI-Introduce (Concepts & Theories)\nE-Evaluation (Applications)\nD-Demonstrate (I+E)\n* - Refer to Attachment A",
          rowSpan: 2,
          styles: { fontSize: 7 },
        },
        { content: coListText, rowSpan: 2 },
        { content: "BSCS Program Outcomes*", colSpan: 10, styles: { halign: "center", fontStyle: "bold" } },
      ],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
        content: `${n}\n\n${meta.poMatrix?.[n] || meta.poMatrix?.[String(n)] || ""}`,
        styles: { halign: "center", fontStyle: "bold" },
      })),
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.22 },
      1: { cellWidth: contentWidth * 0.44 },
    },
  });

  // ==================== PAGE 2: REFERENCES & GRADING SYSTEM ====================
  doc.addPage();
  const termsText =
    "The following percentage distribution shall be followed:\n" +
    SYLLABUS_GRADING_DISTRIBUTION.terms.map((t) => `    ${t.label.padEnd(14, " ")} ${t.weight}`).join("\n") +
    "\n    Total          100%\n\n" +
    "The following are the recommended periodical grade components for this course:\nLecture:\n" +
    SYLLABUS_GRADING_DISTRIBUTION.lectureComponents.map((c) => `    ${c.label.padEnd(26, " ")} ${c.weight}`).join("\n") +
    "\n    Total                      100%\n\nLaboratory:\n" +
    SYLLABUS_GRADING_DISTRIBUTION.laboratoryComponents.map((c) => `    ${c.label}  ${c.weight}`).join("\n");

  autoTable(doc, {
    startY: 14,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 3 },
    body: [
      [{ content: "MANDATED BOOK:", styles: { fontStyle: "bold" } }, meta.mandatedBook],
      [{ content: "COURSEWARE REFERENCES:", styles: { fontStyle: "bold" } }, meta.coursewareReferences.join("\n")],
      [{ content: "BOOK REFERENCES:", styles: { fontStyle: "bold" } }, meta.bookReferences.join("\n")],
      [{ content: "COURSE REQUIREMENTS:", styles: { fontStyle: "bold" } }, meta.courseRequirements.join("\n")],
      [{ content: "GRADING SYSTEM:", styles: { fontStyle: "bold" } }, termsText],
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.24 },
      1: { cellWidth: contentWidth * 0.76 },
    },
  });

  // ==================== FOLLOWING PAGES: COURSE CONTENT TABLE ====================
  doc.addPage();
  const hasCOCol = meta.contentRows.some((r) => !r.isPeriodHeader && Boolean(r.courseOutcomes));
  const hasSlideCol = meta.contentRows.some((r) => !r.isPeriodHeader && r.slide !== undefined && r.slide !== "");
  const hasIGuideCol = meta.contentRows.some((r) => !r.isPeriodHeader && r.iGuide !== undefined && r.iGuide !== "");
  const hasHandoutsCol = meta.contentRows.some((r) => !r.isPeriodHeader && r.studentHandouts !== undefined && r.studentHandouts !== "");

  const ccHead = [
    ...(hasCOCol ? ["COURSE OUTCOMES"] : []),
    "LEARNING OBJECTIVES",
    "Week",
    "LEC Hrs",
    "LAB Hrs",
    "TOPICS",
    ...(hasSlideCol ? ["SLIDE"] : []),
    ...(hasIGuideCol ? ["I-GUIDE"] : []),
    ...(hasHandoutsCol ? ["Student Handouts"] : []),
    "TEACHING AND LEARNING ACTIVITY",
    "ASSESSMENT TASK",
  ];

  let objNum = 0;
  const ccBody = meta.contentRows.map((row) => {
    if (row.isPeriodHeader) {
      return [{ content: String(row.period || "").toUpperCase(), colSpan: ccHead.length, styles: { fillColor: periodFill, fontStyle: "bold" } }];
    }
    const objs = (Array.isArray(row.learningObjectives) ? row.learningObjectives : []).map((o) => {
      objNum += 1;
      const txt = typeof o === "string" ? o : o.text || o.objective || "";
      return row.isExam ? txt : `${objNum}. ${txt}`;
    });
    const subs = Array.isArray(row.subtopics) ? row.subtopics.map((s) => `  ${s}`) : [];
    const topicBlock = [row.topic || "", ...subs].filter(Boolean).join("\n");
    const tlas = Array.isArray(row.teachingActivity) ? row.teachingActivity.join("\n") : row.teachingActivity || "";
    const tasks = Array.isArray(row.assessmentTask) ? row.assessmentTask.join("\n") : row.assessmentTask || "";

    return [
      ...(hasCOCol ? [row.courseOutcomes || ""] : []),
      objs.join("\n"),
      row.week || "",
      fmtHrs(row.lecHrs),
      fmtHrs(row.labHrs),
      topicBlock,
      ...(hasSlideCol ? [row.slide ?? ""] : []),
      ...(hasIGuideCol ? [row.iGuide ?? ""] : []),
      ...(hasHandoutsCol ? [row.studentHandouts ?? ""] : []),
      tlas,
      tasks,
    ];
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Course Content", pageWidth / 2, 11, { align: "center" });

  autoTable(doc, {
    startY: 14,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 7.5, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2 },
    headStyles: { fillColor: yellowFill, textColor: black, fontStyle: "bold", halign: "center" },
    head: [ccHead],
    body: ccBody,
  });

  let curY = doc.lastAutoTable.finalY + 5;

  // Pre-Lab, In-Lab, Post-Lab & Rubric (preserving instructor/student versions)
  if (includePre && preLab.length > 0) {
    autoTable(doc, {
      startY: curY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 7.5, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2 },
      headStyles: { fillColor: yellowFill, textColor: black, fontStyle: "bold" },
      head: [
        [{ content: `PART I: PRE-LABORATORY ACTIVITIES (${LAB_POINTS.PRE_LAB} pts)`, colSpan: 5 }],
        ["Item #", "Question / Conceptual Task", "CO", "Points", isInstructorCopy ? "Model Answer / Key" : "Student Response"],
      ],
      body: preLab.map((q, idx) => {
        const opts = q.options || q.choices || {};
        const optLines = Object.entries(opts).map(([k, v]) => `${k.toUpperCase()}. ${v}`).join("\n");
        const qText = [q.question || q.task || "", optLines].filter(Boolean).join("\n");
        const ans = isInstructorCopy ? String(q.answer || "") : "";
        return [`Q${idx + 1}`, qText, q.co || "CO1", `${q.points || 5} pts`, ans];
      }),
    });
    curY = doc.lastAutoTable.finalY + 5;
  }

  if (includeIn && inLab.length > 0) {
    autoTable(doc, {
      startY: curY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 7.5, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2 },
      headStyles: { fillColor: yellowFill, textColor: black, fontStyle: "bold" },
      head: [
        [{ content: `PART II: IN-LABORATORY HANDS-ON PROCEDURES (${LAB_POINTS.IN_LAB} pts)`, colSpan: 6 }],
        ["Step #", "Task / Procedure Instructions", "Expected Verification", "CO", "Points", isInstructorCopy ? "Validation Criteria" : "Status"],
      ],
      body: inLab.map((s, idx) => [
        `Step ${s.step || idx + 1}`,
        [s.t || s.task || "", s.i || s.instruction || ""].filter(Boolean).join("\n"),
        s.g || s.expectedOutput || "",
        s.co || "CO1",
        `${s.pts || s.points || 10} pts`,
        isInstructorCopy ? s.v || s.verificationCriteria || "" : "[  ] Verified",
      ]),
    });
    curY = doc.lastAutoTable.finalY + 5;
  }

  if (includePost && postLab.length > 0) {
    autoTable(doc, {
      startY: curY,
      margin: tableMargin,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 7.5, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2 },
      headStyles: { fillColor: yellowFill, textColor: black, fontStyle: "bold" },
      head: [
        [{ content: `PART III: POST-LABORATORY EVALUATION & REFLECTION (${LAB_POINTS.POST_LAB} pts)`, colSpan: 5 }],
        ["Item #", "Analysis / Reflection Question", "CO", "Points", isInstructorCopy ? "Model Answer / Rubric" : "Student Response"],
      ],
      body: postLab.map((q, idx) => [
        `Item ${idx + 1}`,
        q.question || q.task || "",
        q.co || "CO1",
        `${q.points || 10} pts`,
        isInstructorCopy ? String(q.answer || "") : "",
      ]),
    });
    curY = doc.lastAutoTable.finalY + 5;
  }

  // Grading Rubric
  autoTable(doc, {
    startY: curY,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 7, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2 },
    headStyles: { fillColor: yellowFill, textColor: black, fontStyle: "bold" },
    head: [
      [{ content: "OFFICIAL STI WNU CICT LABORATORY GRADING RUBRIC (4/3/2/1/0 Scale)", colSpan: 6 }],
      ["Criteria", "4 - Exemplary", "3 - Proficient", "2 - Developing", "1 - Beginning", "0 - Incomplete"],
    ],
    body: meta.rubric.map((r) => [
      { content: r.criteria, styles: { fontStyle: "bold" } },
      r.scale?.["4"] || "",
      r.scale?.["3"] || "",
      r.scale?.["2"] || "",
      r.scale?.["1"] || "",
      r.scale?.["0"] || "",
    ]),
  });

  // ==================== LAST PAGE: ATTACHMENT A ====================
  doc.addPage();
  autoTable(doc, {
    startY: 14,
    margin: tableMargin,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8, lineColor: black, lineWidth: 0.2, textColor: black, cellPadding: 2.5 },
    headStyles: { fillColor: yellowFill, textColor: black, fontStyle: "bold", halign: "center" },
    head: [
      [{ content: "ATTACHMENT A\nBSCS Program Outcomes", colSpan: 2 }],
      [
        { content: "Code", styles: { fillColor: [226, 232, 240], halign: "center" } },
        { content: "Program Outcomes/Competencies", styles: { fillColor: [226, 232, 240], halign: "center" } },
      ],
    ],
    body: BSCS_PROGRAM_OUTCOMES.map((po) => [
      { content: po.code, styles: { halign: "center", fontStyle: "bold" } },
      po.description,
    ]),
    columnStyles: {
      0: { cellWidth: contentWidth * 0.12 },
      1: { cellWidth: contentWidth * 0.88 },
    },
  });

  // Draw the 3-cell Signature Row at the bottom of EVERY page
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawSignatureBlockOnPage(bottomSigY);
  }

  const filename = getExportFilename({
    courseCode: meta.courseCode || "LAB",
    assessmentTask: meta.assessmentTask,
    section,
    isInstructorCopy,
    extension: "pdf",
    weekLabel: meta.weekLabel,
  });

  doc.setDocumentProperties({
    title: filename.replace(/\.pdf$/i, ""),
    subject: `${meta.courseCode} - ${meta.assessmentTask} (${section})`,
    author: "STI West Negros University",
    creator: "SmartLab STI WNU CICT",
  });

  if (autoPrint && typeof doc.autoPrint === "function") {
    try {
      doc.autoPrint();
    } catch {}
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
// WORD (DOCX) EXPORT SERVICE (LANDSCAPE SYLLABUS FORMAT)
// ============================================================================

export async function exportLabToDocx({
  topic,
  subject,
  questions,
  activities = null,
  section = "complete",
  isInstructorCopy = false,
  includeVisionMission = true,
  signatories = null,
  autoDownload = true,
  format = "cosc1003",
}) {
  if (format !== "legacy") {
    const meta = resolveManualMetadata(topic, subject, signatories);
    const filename = getExportFilename(meta.courseCode, meta.weekLabel, isInstructorCopy, "docx");
    return exportCos1003ToDocx({
      topic,
      subject,
      questions,
      activities,
      isInstructorCopy,
      signatories,
      filename,
      autoDownload,
    });
  }
  const {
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
    Footer,
    ShadingType,
    PageOrientation,
    PageBreak,
  } = await import("docx");

  const meta = resolveManualMetadata(topic, subject, signatories);
  const { preLab, inLab, postLab } = extractQuestions(topic, questions);

  const sLower = String(section).toLowerCase();
  const includePre = sLower.includes("pre") || sLower.includes("complete") || sLower === "all";
  const includeIn = sLower.includes("in") || sLower.includes("complete") || sLower === "all";
  const includePost = sLower.includes("post") || sLower.includes("complete") || sLower === "all";

  const blackBorder = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const borders = {
    top: blackBorder,
    bottom: blackBorder,
    left: blackBorder,
    right: blackBorder,
    insideHorizontal: blackBorder,
    insideVertical: blackBorder,
  };
  const yellowShading = { fill: "FFFF00", type: ShadingType.CLEAR };
  const periodShading = { fill: "B4C6E7", type: ShadingType.CLEAR };

  const makePara = (text, bold = false, align = AlignmentType.LEFT, size = 18) =>
    new Paragraph({
      alignment: align,
      spacing: { after: 40 },
      children: [new TextRun({ text: String(text ?? ""), bold, size, font: "Calibri" })],
    });

  const makeMultiPara = (lines = [], bold = false, size = 18) =>
    lines.map((ln) => makePara(ln, bold, AlignmentType.LEFT, size));

  const makeCell = (children, { shading = null, bold = false, widthPct = null, colSpan = 1, align = AlignmentType.LEFT } = {}) =>
    new TableCell({
      columnSpan: colSpan,
      ...(widthPct ? { width: { size: widthPct, type: WidthType.PERCENTAGE } } : {}),
      ...(shading ? { shading } : {}),
      children: Array.isArray(children) ? children : [makePara(children, bold, align)],
    });

  const makeSignatureTable = () =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders,
      rows: [
        new TableRow({
          children: SYLLABUS_SIGNATURE_ROLES.map((s) =>
            makeCell(
              [
                makePara(s.label, false, AlignmentType.LEFT, 16),
                makePara(meta.sigs[s.key]?.name || "", true, AlignmentType.LEFT, 18),
                makePara(meta.sigs[s.key]?.title || s.role, false, AlignmentType.LEFT, 16),
              ],
              { widthPct: 33 }
            )
          ),
        }),
      ],
    });

  const children = [];

  // PAGE 1: Header + Title
  children.push(
    makePara(CICT_STATEMENTS.college, true, AlignmentType.LEFT, 22),
    makePara(`${CICT_STATEMENTS.address} | Tel. ${CICT_STATEMENTS.telephone}`, false, AlignmentType.LEFT, 17),
    makePara(isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY", true, AlignmentType.RIGHT, 16),
    makePara("LABORATORY MANUAL & COURSE SYLLABUS", true, AlignmentType.CENTER, 24)
  );

  if (includeVisionMission) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders,
        rows: [
          new TableRow({
            children: [
              makeCell(
                [
                  makePara("STI WNU VISION:", true, AlignmentType.LEFT, 17),
                  makePara(STI_VISION_MISSION.vision, false, AlignmentType.LEFT, 17),
                  makePara("STI WNU MISSION:", true, AlignmentType.LEFT, 17),
                  makePara(STI_VISION_MISSION.mission, false, AlignmentType.LEFT, 17),
                  makePara("STI WNU CORE VALUES:", true, AlignmentType.LEFT, 17),
                  makePara(STI_VISION_MISSION.coreValues, false, AlignmentType.LEFT, 17),
                ],
                { widthPct: 36 }
              ),
              makeCell(
                [
                  makePara("STI WNU INSTITUTIONAL OUTCOMES:", true, AlignmentType.LEFT, 17),
                  ...STI_VISION_MISSION.institutionalOutcomes.map((io) =>
                    makePara(`${io.title} (${io.code}): ${io.text}`, false, AlignmentType.LEFT, 17)
                  ),
                ],
                { widthPct: 64 }
              ),
            ],
          }),
        ],
      })
    );
  }

  // Course Header Info Table
  const coLines =
    meta.courseOutcomes.length > 0
      ? meta.courseOutcomes.map((co, idx) => (typeof co === "string" ? co : `${co.code || `CO${idx + 1}`}. ${co.text || co.description || ""}`))
      : [""];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders,
      rows: [
        new TableRow({
          children: [
            makeCell(`COURSE CODE: ${meta.courseCode}`, { bold: true, widthPct: 22 }),
            makeCell(`COURSE TITLE: ${meta.courseTitle}`, { bold: true, widthPct: 50 }),
            makeCell(meta.credit, { bold: true, widthPct: 28 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell("COURSE DESCRIPTION:", { bold: true, widthPct: 22 }),
            makeCell(meta.courseDescription, { colSpan: 2, widthPct: 78 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell("PRE-REQUISITE:", { bold: true, widthPct: 22 }),
            makeCell(meta.prerequisite, { colSpan: 2, widthPct: 78 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell(
              makeMultiPara([
                "COURSE OUTCOMES:",
                "Legend:",
                "I - Introduce (Concepts & Theories)",
                "E - Evaluation (Applications)",
                "D - Demonstrate (I+E)",
                "* - Refer to Attachment A",
              ], false, 16),
              { widthPct: 22 }
            ),
            makeCell(
              [
                makePara("At the end of the course, students should be able to:", true, AlignmentType.LEFT, 17),
                ...makeMultiPara(coLines, false, 17),
              ],
              { widthPct: 50 }
            ),
            makeCell(
              [
                makePara("BSCS Program Outcomes* (1–10)", true, AlignmentType.CENTER, 17),
                makePara(
                  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
                    .map((n) => `${n}:${meta.poMatrix?.[n] || meta.poMatrix?.[String(n)] || "-"}`)
                    .join("  "),
                  false,
                  AlignmentType.CENTER,
                  16
                ),
              ],
              { widthPct: 28 }
            ),
          ],
        }),
      ],
    })
  );

  // PAGE 2: References & Grading System
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders,
      rows: [
        new TableRow({
          children: [
            makeCell("MANDATED BOOK:", { bold: true, widthPct: 24 }),
            makeCell(meta.mandatedBook, { widthPct: 76 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell("COURSEWARE REFERENCES:", { bold: true, widthPct: 24 }),
            makeCell(makeMultiPara(meta.coursewareReferences.length ? meta.coursewareReferences : [""]), { widthPct: 76 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell("BOOK REFERENCES:", { bold: true, widthPct: 24 }),
            makeCell(makeMultiPara(meta.bookReferences.length ? meta.bookReferences : [""]), { widthPct: 76 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell("COURSE REQUIREMENTS:", { bold: true, widthPct: 24 }),
            makeCell(makeMultiPara(meta.courseRequirements.length ? meta.courseRequirements : [""]), { widthPct: 76 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell("GRADING SYSTEM:", { bold: true, widthPct: 24 }),
            makeCell(
              makeMultiPara([
                "The following percentage distribution shall be followed:",
                ...SYLLABUS_GRADING_DISTRIBUTION.terms.map((t) => `${t.label}: ${t.weight}`),
                "Total: 100%",
                "Lecture:",
                ...SYLLABUS_GRADING_DISTRIBUTION.lectureComponents.map((c) => `${c.label}: ${c.weight}`),
                "Laboratory:",
                ...SYLLABUS_GRADING_DISTRIBUTION.laboratoryComponents.map((c) => `${c.label}: ${c.weight}`),
              ]),
              { widthPct: 76 }
            ),
          ],
        }),
      ],
    })
  );

  // PAGE 3+: Course Content + Lab Activities
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(makePara("Course Content", true, AlignmentType.CENTER, 20));

  let objNum = 0;
  const ccRows = [
    new TableRow({
      children: [
        makeCell("LEARNING OBJECTIVES", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
        makeCell("Week", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
        makeCell("LEC Hrs", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
        makeCell("LAB Hrs", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
        makeCell("TOPICS", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
        makeCell("TEACHING AND LEARNING ACTIVITY", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
        makeCell("ASSESSMENT TASK", { shading: yellowShading, bold: true, align: AlignmentType.CENTER }),
      ],
    }),
    ...meta.contentRows.map((row) => {
      if (row.isPeriodHeader) {
        return new TableRow({
          children: [makeCell(String(row.period || "").toUpperCase(), { shading: periodShading, bold: true, colSpan: 7 })],
        });
      }
      const objs = (Array.isArray(row.learningObjectives) ? row.learningObjectives : []).map((o) => {
        objNum += 1;
        const txt = typeof o === "string" ? o : o.text || o.objective || "";
        return row.isExam ? txt : `${objNum}. ${txt}`;
      });
      const subs = Array.isArray(row.subtopics) ? row.subtopics.map((s) => `  ${s}`) : [];
      const topicLines = [row.topic || "", ...subs].filter(Boolean);
      const tlas = Array.isArray(row.teachingActivity) ? row.teachingActivity : row.teachingActivity ? [row.teachingActivity] : [""];
      const tasks = Array.isArray(row.assessmentTask) ? row.assessmentTask : row.assessmentTask ? [row.assessmentTask] : [""];
      return new TableRow({
        children: [
          makeCell(makeMultiPara(objs.length ? objs : [""])),
          makeCell(row.week || "", { align: AlignmentType.CENTER }),
          makeCell(fmtHrs(row.lecHrs), { align: AlignmentType.CENTER }),
          makeCell(fmtHrs(row.labHrs), { align: AlignmentType.CENTER }),
          makeCell(makeMultiPara(topicLines.length ? topicLines : [""])),
          makeCell(makeMultiPara(tlas)),
          makeCell(makeMultiPara(tasks)),
        ],
      });
    }),
  ];

  children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders, rows: ccRows }));

  if (includePre && preLab.length > 0) {
    children.push(
      makePara(`PART I: PRE-LABORATORY ACTIVITIES (${LAB_POINTS.PRE_LAB} pts)`, true, AlignmentType.LEFT, 19),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders,
        rows: [
          new TableRow({
            children: ["Item #", "Question / Conceptual Task", "CO", "Points", isInstructorCopy ? "Model Answer / Key" : "Student Response"].map(
              (h) => makeCell(h, { shading: yellowShading, bold: true })
            ),
          }),
          ...preLab.map((q, idx) =>
            new TableRow({
              children: [
                makeCell(`Q${idx + 1}`, { bold: true }),
                makeCell(q.question || q.task || ""),
                makeCell(q.co || "CO1"),
                makeCell(`${q.points || 5} pts`),
                makeCell(isInstructorCopy ? String(q.answer || "") : ""),
              ],
            })
          ),
        ],
      })
    );
  }

  if (includeIn && inLab.length > 0) {
    children.push(
      makePara(`PART II: IN-LABORATORY HANDS-ON PROCEDURES (${LAB_POINTS.IN_LAB} pts)`, true, AlignmentType.LEFT, 19),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders,
        rows: [
          new TableRow({
            children: ["Step #", "Task / Procedure Instructions", "Expected Verification", "CO", "Points", isInstructorCopy ? "Validation Criteria" : "Status"].map(
              (h) => makeCell(h, { shading: yellowShading, bold: true })
            ),
          }),
          ...inLab.map((s, idx) =>
            new TableRow({
              children: [
                makeCell(`Step ${s.step || idx + 1}`, { bold: true }),
                makeCell([s.t || s.task || "", s.i || s.instruction || ""].filter(Boolean).join("\n")),
                makeCell(s.g || s.expectedOutput || ""),
                makeCell(s.co || "CO1"),
                makeCell(`${s.pts || s.points || 10} pts`),
                makeCell(isInstructorCopy ? s.v || s.verificationCriteria || "" : "[  ] Verified"),
              ],
            })
          ),
        ],
      })
    );
  }

  if (includePost && postLab.length > 0) {
    children.push(
      makePara(`PART III: POST-LABORATORY EVALUATION & REFLECTION (${LAB_POINTS.POST_LAB} pts)`, true, AlignmentType.LEFT, 19),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders,
        rows: [
          new TableRow({
            children: ["Item #", "Analysis / Reflection Question", "CO", "Points", isInstructorCopy ? "Model Answer / Rubric" : "Student Response"].map(
              (h) => makeCell(h, { shading: yellowShading, bold: true })
            ),
          }),
          ...postLab.map((q, idx) =>
            new TableRow({
              children: [
                makeCell(`Item ${idx + 1}`, { bold: true }),
                makeCell(q.question || q.task || ""),
                makeCell(q.co || "CO1"),
                makeCell(`${q.points || 10} pts`),
                makeCell(isInstructorCopy ? String(q.answer || "") : ""),
              ],
            })
          ),
        ],
      })
    );
  }

  // LAST PAGE: Attachment A
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders,
      rows: [
        new TableRow({
          children: [makeCell("ATTACHMENT A — BSCS Program Outcomes", { shading: yellowShading, bold: true, colSpan: 2, align: AlignmentType.CENTER })],
        }),
        new TableRow({
          children: [
            makeCell("Code", { bold: true, widthPct: 14, align: AlignmentType.CENTER }),
            makeCell("Program Outcomes/Competencies", { bold: true, widthPct: 86, align: AlignmentType.CENTER }),
          ],
        }),
        ...BSCS_PROGRAM_OUTCOMES.map((po) =>
          new TableRow({
            children: [
              makeCell(po.code, { bold: true, widthPct: 14, align: AlignmentType.CENTER }),
              makeCell(po.description, { widthPct: 86 }),
            ],
          })
        ),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: { top: 540, bottom: 720, left: 540, right: 540 },
          },
        },
        footers: {
          default: new Footer({
            children: [makeSignatureTable()],
          }),
        },
        children,
      },
    ],
  });

  const filename = getExportFilename({
    courseCode: meta.courseCode || "LAB",
    assessmentTask: meta.assessmentTask,
    section,
    isInstructorCopy,
    extension: "docx",
    weekLabel: meta.weekLabel,
  });

  const blob = await Packer.toBlob(doc);
  if (typeof window !== "undefined" && window.document) {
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

export async function exportInstructorManualDocx(params) {
  return await exportLabToDocx({ ...params, isInstructorCopy: true });
}

export async function exportStudentManualDocx(params) {
  return await exportLabToDocx({ ...params, isInstructorCopy: false });
}

export async function exportBothManualVersionsDocx(params) {
  const instructorDoc = await exportInstructorManualDocx(params);
  await new Promise((resolve) => setTimeout(resolve, 800));
  const studentDoc = await exportStudentManualDocx(params);
  return { instructorDoc, studentDoc };
}

export async function exportInstructorManualPdf(params) {
  return await exportLabToPdf({ ...params, isInstructorCopy: true });
}

export async function exportStudentManualPdf(params) {
  return await exportLabToPdf({ ...params, isInstructorCopy: false });
}

export async function exportBothManualVersionsPdf(params) {
  const instructorPdf = await exportInstructorManualPdf(params);
  await new Promise((resolve) => setTimeout(resolve, 800));
  const studentPdf = await exportStudentManualPdf(params);
  return { instructorPdf, studentPdf };
}
