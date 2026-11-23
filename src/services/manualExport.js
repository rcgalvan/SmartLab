import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { STI_LETTERHEAD, STI_LETTERHEAD_RATIO } from "./stiLetterhead.js";

/**
 * Generates and downloads an academic laboratory manual PDF.
 * The STI WNU CICT letterhead is printed at the top of EVERY page.
 */
export function exportManualToPdf(manual, meta = {}) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Letterhead geometry
  const logoWidth = 105;
  const logoHeight = logoWidth * STI_LETTERHEAD_RATIO;
  const topOffset = 26; // where body content starts on every page (leaving 3.5mm padding below divider at 22.5mm)
  let y = topOffset;

  const primaryColor = [0, 51, 102];
  const accentColor = [220, 38, 38];
  const darkTextColor = [30, 41, 59];
  const mutedTextColor = [100, 116, 139];

  function checkPageBreak(needed = 20) {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = topOffset;
    }
  }
  y = topOffset + 4;

  // Title box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...darkTextColor);
  doc.text(doc.splitTextToSize(manual.title || "Laboratory Manual", contentWidth - 8), margin + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...primaryColor);
  doc.text(`Subject: ${manual.subject || ""} | Activity: ${manual.experimentTitle || "Laboratory Activity"}`, margin + 4, y + 15);
  doc.setFontSize(8);
  doc.setTextColor(...mutedTextColor);
  const instructor = meta.instructorName ? `Instructor: ${meta.instructorName} | ` : "";
  const dateStr = manual.createdAt ? `Published: ${manual.createdAt.slice(0, 10)}` : `Generated: ${new Date().toLocaleDateString()}`;
  doc.text(`${instructor}${dateStr}`, margin + 4, y + 20);
  y += 29;

  // Student info lines (for printed copies)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...darkTextColor);
  doc.text("Name: ______________________________", margin, y);
  doc.text("Section: ____________", margin + 100, y);
  doc.text("Date: ____________", margin + 140, y);
  y += 8;

  function addSectionTitle(title) {
    checkPageBreak(15);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 4, contentWidth, 7.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...primaryColor);
    doc.text(title, margin + 2, y + 1);
    y += 7.5;
  }

  function label(text) {
    checkPageBreak(10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...darkTextColor);
    doc.text(text, margin, y);
    y += 5;
  }

  function addBulletList(items, lbl = "") {
    if (!items || items.length === 0) return;
    if (lbl) label(lbl);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...darkTextColor);
    for (const item of items) {
      const lines = doc.splitTextToSize(`•  ${item}`, contentWidth - 4);
      for (const ln of lines) {
        checkPageBreak(6);
        doc.text(ln, margin + 2, y);
        y += 4.2;
      }
    }
    y += 2;
  }

  function addParagraph(text, lbl = "") {
    if (!text) return;
    if (lbl) label(lbl);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...darkTextColor);
    for (const line of doc.splitTextToSize(text, contentWidth)) {
      checkPageBreak(6);
      doc.text(line, margin, y);
      y += 4.5;
    }
    y += 2;
  }

  // 1. Objectives & Outcomes
  addSectionTitle("1. LEARNING OBJECTIVES & EXPECTED OUTCOMES");
  addBulletList(manual.objectives, "Learning Objectives:");
  addBulletList(manual.outcomes, "Expected Learning Outcomes:");

  // 2. Materials
  addSectionTitle("2. REQUIRED MATERIALS, TOOLS & PREREQUISITES");
  addBulletList(manual.materials, "Tools and Software:");
  if (manual.prerequisites?.length) addBulletList(manual.prerequisites, "Prerequisites & Environment Setup:");

  // 3. Pre-Lab
  addSectionTitle("3. PRE-LABORATORY ACTIVITIES & THEORY");
  if (manual.preLab?.background) addParagraph(manual.preLab.background, "Theoretical Background & Principles:");
  if (manual.preLab?.preparationInstructions?.length)
    addBulletList(manual.preLab.preparationInstructions, "Preparation Instructions Before Arrival:");
  if (manual.preLab?.questions?.length) {
    label("Pre-Lab Conceptual Questions:");
    manual.preLab.questions.forEach((q, idx) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...primaryColor);
      const qLines = doc.splitTextToSize(`Q${idx + 1}. (${q.points || 5} pts) ${q.question}`, contentWidth);
      for (const ln of qLines) { checkPageBreak(8); doc.text(ln, margin, y); y += 4.5; }
      if (q.type === "multiple_choice" && q.options) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...darkTextColor);
        Object.entries(q.options).forEach(([k, v]) => {
          checkPageBreak(6);
          doc.text(doc.splitTextToSize(`    ${k.toUpperCase()}. ${v}`, contentWidth - 6), margin + 2, y);
          y += 4;
        });
      }
      y += 2;
    });
  }

  // 4. In-Lab
  addSectionTitle("4. IN-LABORATORY HANDS-ON PROCEDURES");
  if (manual.inLab?.instructions) addParagraph(manual.inLab.instructions, "General Instructions:");
  if (manual.inLab?.procedures?.length) {
    checkPageBreak(25);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, top: topOffset, bottom: 18 },
      head: [["Step", "Action / Procedure Instructions", "Expected Output", "Notes / Tips"]],
      body: manual.inLab.procedures.map((p, idx) => [
        `Step ${p.stepNumber || idx + 1}\n${p.title || ""}`.trim(),
        p.instruction || "",
        p.expectedOutput || "Normal completion without errors",
        p.notes || "—",
      ]),
      theme: "grid",
      headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.5 },
      styles: { fontSize: 8, textColor: darkTextColor, cellPadding: 3, overflow: "linebreak" },
      columnStyles: { 0: { cellWidth: 28, fontStyle: "bold" }, 1: { cellWidth: "auto" }, 2: { cellWidth: 42 }, 3: { cellWidth: 32 } },
    });
    y = doc.lastAutoTable.finalY + 6;
  }
  if (manual.inLab?.assessmentActivities?.length) {
    label("In-Lab Assessment & Verification Activities:");
    manual.inLab.assessmentActivities.forEach((act, idx) => {
      checkPageBreak(10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...primaryColor);
      doc.text(`${idx + 1}. ${act.activity} (${act.points || 10} pts)`, margin + 2, y);
      y += 4.5;
      if (act.description) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...darkTextColor);
        for (const ln of doc.splitTextToSize(act.description, contentWidth - 4)) {
          checkPageBreak(6); doc.text(ln, margin + 4, y); y += 4;
        }
      }
    });
  }

  // 5. Post-Lab
  addSectionTitle("5. POST-LABORATORY ANALYSIS & REFLECTION");
  if (manual.postLab?.analysisQuestions?.length) {
    label("Analysis Questions:");
    manual.postLab.analysisQuestions.forEach((q, idx) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...darkTextColor);
      for (const ln of doc.splitTextToSize(`${idx + 1}. (${q.points || 5} pts) ${q.question}`, contentWidth - 4)) {
        checkPageBreak(6); doc.text(ln, margin + 2, y); y += 4.5;
      }
      y += 1;
    });
  }
  if (manual.postLab?.reflection) addParagraph(manual.postLab.reflection, "Reflection & Synthesis Prompt:");
  if (manual.postLab?.conclusion) addParagraph(manual.postLab.conclusion, "Laboratory Conclusion Guidelines:");
  if (manual.postLab?.submissionRequirements) addParagraph(manual.postLab.submissionRequirements, "Deliverables & Submission Guidelines:");

  // 6. References
  if (manual.references?.length) {
    addSectionTitle("6. REFERENCES & ACADEMIC SOURCES");
    addBulletList(manual.references);
  }

  // Instructor flags: shown on screen only would be ideal; kept here as text (no emoji: jsPDF fonts can't render it)
  if (manual.flags?.length && meta.includeFlags !== false) {
    checkPageBreak(15 + manual.flags.length * 5);
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(252, 165, 165);
    doc.roundedRect(margin, y, contentWidth, 6 + manual.flags.length * 5, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...accentColor);
    doc.text("INSTRUCTOR REVIEW FLAGS:", margin + 3, y + 4.5);
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    manual.flags.forEach((f) => { doc.text(`• ${f}`, margin + 4, y); y += 4.5; });
  }

  // Header and Footer stamped on EVERY page (1 to totalPages)
  const totalPages = doc.internal.getNumberOfPages();
  const courseCode = (manual.courseCode || manual.subject || meta.subjectCode || "BSIT").toUpperCase();
  const isInstructorCopy = meta.isInstructorCopy !== undefined ? Boolean(meta.isInstructorCopy) : true;

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // 1. Official STI CICT Letterhead Header
    let renderedLogo = false;
    if (STI_LETTERHEAD) {
      try {
        doc.addImage(STI_LETTERHEAD, "PNG", margin, 5, logoWidth, logoHeight);
        renderedLogo = true;
      } catch (err) {
        console.warn("Could not render STI letterhead image:", err);
      }
    }
    if (!renderedLogo) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...primaryColor);
      doc.text("College of Information and Communications Technology", margin, 9);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text("Burgos Street, Bacolod City,", margin, 13);
      doc.text("Negros Occidental, Philippines 6100", margin, 16.5);
      doc.text("Tel. (034) 434 4561 local (157)", margin, 20);
    }

    // Right: Document title & Course Code & Copy Designation
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...primaryColor);
    doc.text("LABORATORY MANUAL", pageWidth - margin, 11, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(courseCode, pageWidth - margin, 15.5, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY", pageWidth - margin, 19.5, { align: "right" });

    // Blue horizontal divider line
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.4);
    doc.line(margin, 22.5, pageWidth - margin, 22.5);

    // 2. Running Footer
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...mutedTextColor);
    doc.text(`STI West Negros University | SmartLab Laboratory Manual — Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 8, { align: "center" });
  }

  const safe = (s, d) =>
    String(s || d)
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .replace(/_+/g, "_");

  const weekLabel = manual.weekLabel || meta.weekLabel || "";
  let filename = "";
  if (weekLabel) {
    const rangeMatch = String(weekLabel).match(/(?:week|w)?\s*(\d+)\s*[-_]\s*(\d+)/i);
    const singleMatch = String(weekLabel).match(/(?:week|w)?\s*(\d+)/i);
    let fWeek = String(weekLabel).replace(/\s+/g, "");
    if (rangeMatch) fWeek = `Week${rangeMatch[1].padStart(2, "0")}-${rangeMatch[2].padStart(2, "0")}`;
    else if (singleMatch) fWeek = `Week${singleMatch[1].padStart(2, "0")}`;

    const code = safe(manual.courseCode || manual.subject || "BSIT", "BSIT");
    filename = `${code}_${fWeek}_LabManual.pdf`;
  } else {
    filename = `${safe(manual.subject, "Manual")}_${safe(manual.experimentTitle || manual.title, "Lab")}.pdf`;
  }

  // Set document properties for PDF reader toolbar title
  doc.setDocumentProperties({
    title: filename.replace(/\.pdf$/i, ""),
    subject: manual.subject || "Laboratory Manual",
    author: "STI West Negros University",
    creator: "SmartLab STI WNU CICT",
  });

  if (meta.autoPrint && typeof doc.autoPrint === "function") {
    try {
      doc.autoPrint();
    } catch (e) {
      console.warn("doc.autoPrint warning:", e);
    }
  }

  if (meta.autoDownload !== false && typeof window !== "undefined" && window.document) {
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