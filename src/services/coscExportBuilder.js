import { buildCourseManualModel } from "./coscManualBuilder.js";
import { STI_LETTERHEAD } from "./stiLetterhead.js";
import { CICT_STATEMENTS } from "../constants/syllabusConfig.js";
import campusUrl from "../assets/stiwnu-campus.jpg";
import refIconUrl from "../assets/ref-icon.png";

async function loadImageBytes(urlOrData) {
  if (!urlOrData) return null;
  try {
    if (typeof urlOrData === "string" && urlOrData.startsWith("data:")) {
      const base64 = urlOrData.split(",")[1];
      if (!base64) return null;
      const bin = atob(base64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }
    if (typeof fetch !== "undefined" && typeof window !== "undefined") {
      const res = await fetch(urlOrData);
      if (!res.ok) return null;
      return new Uint8Array(await res.arrayBuffer());
    }
  } catch {
    return null;
  }
  return null;
}

function uint8ToBase64(bytes) {
  if (!bytes) return null;
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  if (typeof btoa !== "undefined") return btoa(binary);
  return Buffer.from(bytes).toString("base64");
}

// ============================================================================
// COSC1003 DOCX EXPORT (US Letter, 0.94" top, 0.81" right, 0.75" bottom, 1.375" left)
// ============================================================================
export async function exportCos1003ToDocx({
  topic,
  subject,
  questions,
  activities = null,
  isInstructorCopy = false,
  signatories = null,
  filename = "Lab_Manual.docx",
  autoDownload = true,
  assetOverrides = null,
}) {
  const docx = await import("docx");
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
    ShadingType,
    PageBreak,
    Footer,
    PageNumber,
    ImageRun,
  } = docx;

  // Merge questions into topic if passed separately
  const mergedTopic = { ...(topic || {}) };
  if (questions && !Array.isArray(questions)) {
    if (Array.isArray(questions.prelab) && questions.prelab.length > 0 && !mergedTopic.preLabQuestions) {
      mergedTopic.preLab = questions.prelab;
    }
    if (Array.isArray(questions.inlab) && questions.inlab.length > 0 && !mergedTopic.inLabDetails) {
      mergedTopic.inLab = questions.inlab;
    }
    if (Array.isArray(questions.postlab) && questions.postlab.length > 0) {
      mergedTopic.postLab = questions.postlab;
    }
  }

  const model = buildCourseManualModel({
    subject: subject || {},
    topic: mergedTopic,
    activities,
    signatories,
  });

  const { sti, cict, programOutcomes, frontMatter, activities: acts } = model;
  const poCodes = programOutcomes.map((p) => p.code);

  const [logoBytes, campusBytes, refIconBytes] = await Promise.all([
    assetOverrides?.logoBytes || loadImageBytes(STI_LETTERHEAD),
    assetOverrides?.campusBytes || loadImageBytes(campusUrl),
    assetOverrides?.refIconBytes || loadImageBytes(refIconUrl),
  ]);

  const TNR = "Times New Roman";
  const ARIAL = "Arial";
  const DARK_BLUE = "1F4E79";
  const MED_BLUE = "2E75B6";
  const BODY_COLOR = "222222";
  const RED_ACCENT = "C00000";
  const BORDER_GRAY = "4B5563";

  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_GRAY },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: BORDER_GRAY },
    left: { style: BorderStyle.SINGLE, size: 6, color: BORDER_GRAY },
    right: { style: BorderStyle.SINGLE, size: 6, color: BORDER_GRAY },
  };

  const makeAnswerBox = (answerText) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          height: { value: isInstructorCopy ? 700 : 1200, rule: "atLeast" },
          children: [
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 6, color: "4B6A88" },
                bottom: { style: BorderStyle.SINGLE, size: 6, color: "4B6A88" },
                left: { style: BorderStyle.SINGLE, size: 6, color: "4B6A88" },
                right: { style: BorderStyle.SINGLE, size: 6, color: "4B6A88" },
              },
              shading: isInstructorCopy
                ? { type: ShadingType.CLEAR, fill: "F8FAFC" }
                : undefined,
              margins: { top: 100, bottom: 100, left: 140, right: 140 },
              children: [
                new Paragraph({
                  children: isInstructorCopy
                    ? [
                        new TextRun({ text: "MODEL ANSWER: ", bold: true, font: ARIAL, size: 19, color: DARK_BLUE }),
                        new TextRun({ text: answerText || "[Instructor Answer Key]", font: ARIAL, size: 19, color: BODY_COLOR }),
                      ]
                    : [new TextRun({ text: "", font: ARIAL, size: 20 })],
                }),
              ],
            }),
          ],
        }),
      ],
    });

  const children = [];

  // 1. OFFICIAL STI CICT HEADER ON PAGE 1
  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const headerBottomBorder = { style: BorderStyle.SINGLE, size: 12, color: "1E293B" };
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 18, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              children: logoBytes
                ? [
                    new Paragraph({
                      children: [
                        new ImageRun({
                          data: logoBytes,
                          transformation: { width: 88, height: 48 },
                        }),
                      ],
                    }),
                  ]
                : [new Paragraph({ children: [new TextRun({ text: "STI WNU", bold: true, font: ARIAL, size: 22, color: DARK_BLUE })] })],
            }),
            new TableCell({
              width: { size: 54, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: CICT_STATEMENTS.college, bold: true, font: ARIAL, size: 22, color: DARK_BLUE })],
                }),
                new Paragraph({
                  children: [new TextRun({ text: CICT_STATEMENTS.address, font: ARIAL, size: 17, color: DARK_BLUE })],
                }),
                new Paragraph({
                  children: [new TextRun({ text: `Tel. ${CICT_STATEMENTS.telephone}`, font: ARIAL, size: 17, color: DARK_BLUE })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 28, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({
                      text: String(frontMatter.courseCode || "").toUpperCase(),
                      bold: true,
                      font: ARIAL,
                      size: 20,
                      color: "000000",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({
                      text: isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY",
                      bold: true,
                      font: ARIAL,
                      size: 16,
                      color: isInstructorCopy ? RED_ACCENT : MED_BLUE,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 160 },
      border: { bottom: headerBottomBorder },
      children: [
        new TextRun({
          text: "LABORATORY MANUAL",
          bold: true,
          font: ARIAL,
          size: 26,
          color: "000000",
        }),
      ],
    })
  );

  // 2. TITLE PAGE + STIWNU + CICT + PROGRAM OUTCOMES (Times New Roman)
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: frontMatter.program,
          bold: true,
          font: TNR,
          size: 28,
          color: DARK_BLUE,
        }),
      ],
    })
  );

  if (campusBytes) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 220 },
        children: [
          new ImageRun({
            data: campusBytes,
            transformation: { width: 420, height: 220 },
          }),
        ],
      })
    );
  }

  const metaLines = [
    ["Course Name and Course Code", `${frontMatter.courseTitle}${frontMatter.courseCode ? ` (${frontMatter.courseCode})` : ""}`],
    ["Year and Semester", frontMatter.yearAndSemester],
    ["Prepared and Compiled by", frontMatter.preparedBy],
  ];
  for (const [lbl, val] of metaLines) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${lbl} : `, bold: true, font: TNR, size: 22, color: DARK_BLUE }),
          new TextRun({ text: val, underline: {}, font: TNR, size: 22, color: DARK_BLUE }),
        ],
      })
    );
  }

  const addCenteredUnderlined = (text) =>
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 100 },
        children: [new TextRun({ text, bold: true, underline: {}, font: TNR, size: 24, color: "111111" })],
      })
    );
  const addBlueSub = (text, underline = false) =>
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 160, after: 80 },
        children: [new TextRun({ text, bold: true, underline: underline ? {} : undefined, font: TNR, size: 23, color: MED_BLUE })],
      })
    );
  const addTnrBody = (text) =>
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [new TextRun({ text, font: TNR, size: 22, color: BODY_COLOR })],
      })
    );

  addCenteredUnderlined("STIWNU VISION AND MISSION");
  addBlueSub("STIWNU VISION");
  addTnrBody(sti.vision);
  addBlueSub("STIWNU MISSION");
  addTnrBody(sti.mission);
  addBlueSub("STI WNU INSTITUTIONAL OUTCOMES");
  for (const io of sti.institutionalOutcomes) {
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({ text: `${io.title} (${io.code}): `, bold: true, font: TNR, size: 22, color: BODY_COLOR }),
          new TextRun({ text: io.text, font: TNR, size: 22, color: BODY_COLOR }),
        ],
      })
    );
  }

  addCenteredUnderlined("CICT VISION AND MISSION");
  addBlueSub("CICT VISION");
  addTnrBody(cict.vision);
  addBlueSub("CICT MISSION");
  addTnrBody(cict.mission);
  addBlueSub("CICT GOALS");
  addTnrBody(cict.goals);
  addBlueSub("CICT OBJECTIVES");
  addTnrBody("To produce graduates who are:");
  for (const obj of cict.objectives) {
    children.push(
      new Paragraph({
        bullet: { level: 0 },
        spacing: { after: 40 },
        children: [new TextRun({ text: obj, font: TNR, size: 22, color: BODY_COLOR })],
      })
    );
  }
  addBlueSub("BSIT PROGRAM OUTCOMES", true);
  for (const po of programOutcomes) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: `${po.code}. `, bold: true, font: TNR, size: 22, color: BODY_COLOR }),
          new TextRun({ text: po.text, font: TNR, size: 22, color: BODY_COLOR }),
        ],
      })
    );
  }

  // 4. COURSE INFORMATION SHEET
  addCenteredUnderlined("COURSE INFORMATION SHEET");
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              columnSpan: 2,
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: `PROGRAM: ${frontMatter.program}`, bold: true, font: TNR, size: 21 })],
                }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: 68, type: WidthType.PERCENTAGE },
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [new Paragraph({ children: [new TextRun({ text: `COURSE TITLE: ${frontMatter.courseTitle.toUpperCase()}`, bold: true, font: TNR, size: 21 })] })],
            }),
            new TableCell({
              width: { size: 32, type: WidthType.PERCENTAGE },
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [new Paragraph({ children: [new TextRun({ text: `COURSE CODE: ${frontMatter.courseCode}`, bold: true, font: TNR, size: 21 })] })],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [new Paragraph({ children: [new TextRun({ text: `COURSE TYPE: ${frontMatter.courseType}`, bold: true, font: TNR, size: 21 })] })],
            }),
            new TableCell({
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [new Paragraph({ children: [new TextRun({ text: `CONTACT HOURS: ${frontMatter.contactHours}`, bold: true, font: TNR, size: 21 })] })],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [
                new Paragraph({ children: [new TextRun({ text: "COURSE DESCRIPTION:", bold: true, font: TNR, size: 21 })] }),
                new Paragraph({ children: [new TextRun({ text: frontMatter.courseDescription || "Laboratory course covering core concepts and hands-on exercises.", font: TNR, size: 21 })] }),
              ],
            }),
            new TableCell({
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [
                new Paragraph({
                  spacing: { after: 120 },
                  children: [
                    new TextRun({ text: "CREDIT: ", bold: true, font: TNR, size: 21 }),
                    new TextRun({ text: frontMatter.credit, font: TNR, size: 21 }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: "PRE-REQUISITE: ", bold: true, font: TNR, size: 21 }),
                    new TextRun({ text: frontMatter.prerequisite, font: TNR, size: 21 }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // 5. COURSE OUTCOMES + MAPPING MATRIX
  addCenteredUnderlined("COURSE OUTCOMES");
  const coList = frontMatter.courseOutcomes.length > 0
    ? frontMatter.courseOutcomes
    : [{ code: "CO1", text: "Apply laboratory skills and domain concepts to solve practical problems." }];
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [
                new Paragraph({ children: [new TextRun({ text: "COURSE OUTCOMES:", bold: true, font: TNR, size: 21 })] }),
                ...coList.map(
                  (co) =>
                    new Paragraph({
                      children: [
                        new TextRun({ text: `${co.code}. `, bold: true, font: TNR, size: 21 }),
                        new TextRun({ text: co.text, font: TNR, size: 21 }),
                      ],
                    })
                ),
              ],
            }),
          ],
        }),
      ],
    })
  );

  addCenteredUnderlined("MAPPING OF LO'S WITH PO'S");
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({ rowSpan: 2, borders: cellBorders, children: [new Paragraph("")] }),
            new TableCell({
              columnSpan: poCodes.length,
              borders: cellBorders,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: "BSIT Program Outcomes", bold: true, font: TNR, size: 18 })],
                }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: poCodes.map(
            (po) =>
              new TableCell({
                borders: cellBorders,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: po, bold: true, font: TNR, size: 14 })],
                  }),
                ],
              })
          ),
        }),
        ...coList.map(
          (co) =>
            new TableRow({
              children: [
                new TableCell({
                  borders: cellBorders,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: co.code, bold: true, font: TNR, size: 18 })],
                    }),
                  ],
                }),
                ...poCodes.map(
                  (po) =>
                    new TableCell({
                      borders: cellBorders,
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: String(frontMatter.poMatrix?.[co.code]?.[po] || ""),
                              bold: true,
                              font: TNR,
                              size: 18,
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              ],
            })
        ),
      ],
    }),
    new Paragraph({
      spacing: { before: 60, after: 140 },
      children: [
        new TextRun({
          text: "Legend: I-Introduce (Concepts & Theories), E-Evaluation (Applications), D-Demonstrate (I+E)",
          font: TNR,
          size: 19,
        }),
      ],
    })
  );

  // 6. TEXTBOOKS + LIST OF LABORATORY ACTIVITIES
  children.push(
    new Paragraph({
      spacing: { before: 120, after: 60 },
      children: [new TextRun({ text: "TEXTBOOKS:", bold: true, font: TNR, size: 22 })],
    })
  );
  const tbs = frontMatter.textbooks.length > 0 ? frontMatter.textbooks : ["Course syllabus textbooks and official references."];
  for (const tb of tbs) {
    addTnrBody(tb);
  }

  addCenteredUnderlined("LIST OF LABORATORY ACTIVITIES");
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 12, type: WidthType.PERCENTAGE },
              borders: cellBorders,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "LA No.", bold: true, font: TNR, size: 20 })] })],
            }),
            new TableCell({
              width: { size: 70, type: WidthType.PERCENTAGE },
              borders: cellBorders,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Title of Laboratory Activity", bold: true, font: TNR, size: 20 })] })],
            }),
            new TableCell({
              width: { size: 18, type: WidthType.PERCENTAGE },
              borders: cellBorders,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "SCORE", bold: true, font: TNR, size: 20 })] })],
            }),
          ],
        }),
        ...acts.map(
          (act, idx) =>
            new TableRow({
              children: [
                new TableCell({
                  borders: cellBorders,
                  margins: { top: 60, bottom: 60, left: 80, right: 80 },
                  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(idx + 1), bold: true, font: TNR, size: 21 })] })],
                }),
                new TableCell({
                  borders: cellBorders,
                  margins: { top: 60, bottom: 60, left: 100, right: 100 },
                  children: [
                    new Paragraph({ children: [new TextRun({ text: act.title, font: TNR, size: 21 })] }),
                    ...(act.objectives[0]
                      ? [
                          new Paragraph({
                            children: [
                              new TextRun({ text: `Objective: ${act.objectives[0]} `, italics: true, font: TNR, size: 19 }),
                              new TextRun({ text: `(${act.cos.join(", ")})`, font: TNR, size: 19 }),
                            ],
                          }),
                        ]
                      : []),
                  ],
                }),
                new TableCell({
                  borders: cellBorders,
                  children: [new Paragraph("")],
                }),
              ],
            })
        ),
      ],
    })
  );

  // 7. EACH LAB ACTIVITY (starts on new page, Arial)
  const addActHeading = (text) =>
    children.push(
      new Paragraph({
        spacing: { before: 180, after: 80 },
        children: [new TextRun({ text, bold: true, font: ARIAL, size: 24, color: MED_BLUE })],
      })
    );

  for (const act of acts) {
    children.push(new Paragraph({ children: [new PageBreak()] }));

    // Header: LAB ACTIVITY 01 (left) | 3 HOURS (right) with bottom rule
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 70, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.NONE },
                  left: { style: BorderStyle.NONE },
                  right: { style: BorderStyle.NONE },
                  bottom: { style: BorderStyle.SINGLE, size: 10, color: DARK_BLUE },
                },
                children: [new Paragraph({ children: [new TextRun({ text: `LAB ACTIVITY ${act.laNo}`, bold: true, font: ARIAL, size: 22, color: DARK_BLUE })] })],
              }),
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.NONE },
                  left: { style: BorderStyle.NONE },
                  right: { style: BorderStyle.NONE },
                  bottom: { style: BorderStyle.SINGLE, size: 10, color: DARK_BLUE },
                },
                children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${act.labHours} HOURS`, bold: true, font: ARIAL, size: 22, color: DARK_BLUE })] })],
              }),
            ],
          }),
        ],
      })
    );

    // Description
    addActHeading("Description");
    children.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 100 },
        children: [new TextRun({ text: act.description, font: ARIAL, size: 21, color: BODY_COLOR })],
      })
    );

    // Objectives
    addActHeading("Objectives");
    children.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 40 },
        children: [new TextRun({ text: "In this activity, you should be able to:", font: ARIAL, size: 21, color: BODY_COLOR })],
      })
    );
    for (const obj of act.objectives) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          indent: { left: 720 },
          spacing: { after: 40 },
          children: [new TextRun({ text: obj, font: ARIAL, size: 21, color: BODY_COLOR })],
        })
      );
    }

    // Pre-Lab Activity
    addActHeading("Pre-Lab Activity");
    children.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 80 },
        children: [new TextRun({ text: act.preLabInstructions, font: ARIAL, size: 21, color: BODY_COLOR })],
      })
    );
    act.preLabQuestions.forEach((q, qi) => {
      const qTxt = /^\d+\./.test(q.question) ? q.question : `${qi + 1}. ${q.question}`;
      children.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { before: 80, after: 60 },
          children: [new TextRun({ text: qTxt, font: ARIAL, size: 21, color: BODY_COLOR })],
        }),
        makeAnswerBox(q.answer)
      );
    });

    // In-Lab Activity
    addActHeading("In-Lab Activity");
    children.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 80 },
        children: [new TextRun({ text: act.softwareRequirement, font: ARIAL, size: 21, color: BODY_COLOR })],
      })
    );

    act.tasks.forEach((task, ti) => {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 60 },
          children: [
            new TextRun({ text: `Task #${ti + 1}: `, bold: true, font: ARIAL, size: 24, color: RED_ACCENT }),
            new TextRun({ text: task.title, bold: true, font: ARIAL, size: 24, color: "111111" }),
          ],
        }),
        new Paragraph({
          spacing: { after: 40 },
          children: [new TextRun({ text: "Procedure:", bold: true, font: ARIAL, size: 21, color: BODY_COLOR })],
        })
      );

      task.procedure.forEach((step, si) => {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 40 },
            children: [new TextRun({ text: `${si + 1}. ${step.text}`, font: ARIAL, size: 21, color: BODY_COLOR })],
          })
        );
        if (Array.isArray(step.subSteps)) {
          for (const sub of step.subSteps) {
            children.push(
              new Paragraph({
                indent: { left: 720 },
                spacing: { after: 30 },
                children: [new TextRun({ text: sub, font: ARIAL, size: 21, color: BODY_COLOR })],
              })
            );
          }
        }
      });

      if (Array.isArray(task.sampleSyntaxTable) && task.sampleSyntaxTable.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 28, type: WidthType.PERCENTAGE },
                    borders: cellBorders,
                    children: [new Paragraph({ children: [new TextRun({ text: "Task", bold: true, font: ARIAL, size: 19 })] })],
                  }),
                  new TableCell({
                    width: { size: 42, type: WidthType.PERCENTAGE },
                    borders: cellBorders,
                    children: [new Paragraph({ children: [new TextRun({ text: "Sample Syntax", bold: true, font: ARIAL, size: 19 })] })],
                  }),
                  new TableCell({
                    width: { size: 30, type: WidthType.PERCENTAGE },
                    borders: cellBorders,
                    children: [new Paragraph({ children: [new TextRun({ text: "Remarks", bold: true, font: ARIAL, size: 19 })] })],
                  }),
                ],
              }),
              ...task.sampleSyntaxTable.map(
                (row) =>
                  new TableRow({
                    children: [
                      new TableCell({
                        borders: cellBorders,
                        margins: { top: 40, bottom: 40, left: 70, right: 70 },
                        children: [new Paragraph({ children: [new TextRun({ text: row.task, font: ARIAL, size: 19 })] })],
                      }),
                      new TableCell({
                        borders: cellBorders,
                        margins: { top: 40, bottom: 40, left: 70, right: 70 },
                        children: [new Paragraph({ children: [new TextRun({ text: row.sampleSyntax, font: "Courier New", size: 18 })] })],
                      }),
                      new TableCell({
                        borders: cellBorders,
                        margins: { top: 40, bottom: 40, left: 70, right: 70 },
                        children: [new Paragraph({ children: [new TextRun({ text: row.remarks, font: ARIAL, size: 19 })] })],
                      }),
                    ],
                  })
              ),
            ],
          })
        );
      }

      if (isInstructorCopy && task.expectedOutput) {
        children.push(makeAnswerBox(task.expectedOutput));
      }
    });

    // Post-lab Activity
    addActHeading("Post-lab Activity");
    act.postLabQuestions.forEach((q) => {
      children.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { before: 60, after: 60 },
          children: [new TextRun({ text: q.question, font: ARIAL, size: 21, color: BODY_COLOR })],
        }),
        makeAnswerBox(q.answer)
      );
    });

    // Knowledge Check
    addActHeading("Knowledge Check");
    act.knowledgeCheck.forEach((q, qi) => {
      const qTxt = /^\d+\./.test(q.question) ? q.question : `${qi + 1}. ${q.question}`;
      children.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { before: 60, after: 60 },
          children: [new TextRun({ text: qTxt, font: ARIAL, size: 21, color: BODY_COLOR })],
        }),
        makeAnswerBox(q.answer)
      );
    });

    // Rubrics
    addActHeading("Rubrics:");
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 24, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Criterion", bold: true, font: ARIAL, size: 20 })] })],
              }),
              new TableCell({
                width: { size: 54, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Description", bold: true, font: ARIAL, size: 20 })] })],
              }),
              new TableCell({
                width: { size: 22, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Max points", bold: true, font: ARIAL, size: 20 })] })],
              }),
            ],
          }),
          ...act.rubric.map(
            (r) =>
              new TableRow({
                children: [
                  new TableCell({
                    borders: cellBorders,
                    margins: { top: 60, bottom: 60, left: 80, right: 80 },
                    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: r.criterion, font: ARIAL, size: 20 })] })],
                  }),
                  new TableCell({
                    borders: cellBorders,
                    margins: { top: 60, bottom: 60, left: 80, right: 80 },
                    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: r.description, font: ARIAL, size: 20 })] })],
                  }),
                  new TableCell({
                    borders: cellBorders,
                    margins: { top: 60, bottom: 60, left: 80, right: 80 },
                    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(r.maxPoints), font: ARIAL, size: 20 })] })],
                  }),
                ],
              })
          ),
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 2,
                borders: cellBorders,
                margins: { top: 60, bottom: 60, left: 80, right: 80 },
                children: [new Paragraph({ children: [new TextRun({ text: "TOTAL", bold: true, font: ARIAL, size: 20 })] })],
              }),
              new TableCell({
                borders: cellBorders,
                margins: { top: 60, bottom: 60, left: 80, right: 80 },
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(act.rubricTotal), bold: true, font: ARIAL, size: 20 })] })],
              }),
            ],
          }),
        ],
      })
    );

    // References
    children.push(
      new Paragraph({
        spacing: { before: 180, after: 80 },
        children: [
          ...(refIconBytes
            ? [new ImageRun({ data: refIconBytes, transformation: { width: 16, height: 16 } }), new TextRun({ text: "  " })]
            : []),
          new TextRun({ text: "References", bold: true, font: ARIAL, size: 24, color: MED_BLUE }),
        ],
      })
    );
    for (const ref of act.references) {
      children.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { after: 40 },
          children: [new TextRun({ text: ref, font: ARIAL, size: 20, color: BODY_COLOR })],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 }, // US Letter
            margin: { top: 1350, right: 1170, bottom: 1080, left: 1980 }, // 0.94", 0.81", 0.75", 1.375"
            pageNumbers: { start: 0 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: ARIAL,
                    size: 18,
                    color: MED_BLUE,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  if (autoDownload && typeof document !== "undefined") {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return { blob, doc };
}

// ============================================================================
// COSC1003 PDF EXPORT (US Letter, 0.94" top, 0.81" right, 0.75" bottom, 1.375" left)
// ============================================================================
export async function exportCos1003ToPdf({
  topic,
  subject,
  questions,
  activities = null,
  isInstructorCopy = false,
  signatories = null,
  filename = "Lab_Manual.pdf",
  autoDownload = true,
  autoPrint = false,
  assetOverrides = null,
}) {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default || autoTableModule;

  const mergedTopic = { ...(topic || {}) };
  if (questions && !Array.isArray(questions)) {
    if (Array.isArray(questions.prelab) && questions.prelab.length > 0 && !mergedTopic.preLabQuestions) {
      mergedTopic.preLab = questions.prelab;
    }
    if (Array.isArray(questions.inlab) && questions.inlab.length > 0 && !mergedTopic.inLabDetails) {
      mergedTopic.inLab = questions.inlab;
    }
    if (Array.isArray(questions.postlab) && questions.postlab.length > 0) {
      mergedTopic.postLab = questions.postlab;
    }
  }

  const model = buildCourseManualModel({
    subject: subject || {},
    topic: mergedTopic,
    activities,
    signatories,
  });

  const { sti, cict, programOutcomes, frontMatter, activities: acts } = model;
  const poCodes = programOutcomes.map((p) => p.code);

  const [logoBytes, campusBytes] = await Promise.all([
    assetOverrides?.logoBytes || loadImageBytes(STI_LETTERHEAD),
    assetOverrides?.campusBytes || loadImageBytes(campusUrl),
  ]);
  const logoB64 = uint8ToBase64(logoBytes);
  const campusB64 = uint8ToBase64(campusBytes);

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "letter" });
  const pageW = 612;
  const pageH = 792;
  const mTop = 67.68; // 0.94"
  const mRight = 58.32; // 0.81"
  const mBottom = 54; // 0.75"
  const mLeft = 99; // 1.375"
  const contentW = pageW - mLeft - mRight;
  const maxY = pageH - mBottom - 16;

  // 1. OFFICIAL STI CICT HEADER ON PAGE 1
  let y = mTop;
  if (logoB64) {
    try {
      doc.addImage(logoB64, "PNG", mLeft, y - 8, 72, 39);
    } catch { /* ignore */ }
  }
  const textX = mLeft + 82;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(31, 78, 121);
  doc.text(CICT_STATEMENTS.college, textX, y + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(CICT_STATEMENTS.address, textX, y + 16);
  doc.text(`Tel. ${CICT_STATEMENTS.telephone}`, textX, y + 27);

  // Top right course code & copy version
  if (frontMatter.courseCode) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(17, 17, 17);
    doc.text(String(frontMatter.courseCode).toUpperCase(), pageW - mRight, y + 4, { align: "right" });
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(isInstructorCopy ? 192 : 46, isInstructorCopy ? 0 : 117, isInstructorCopy ? 0 : 182);
  doc.text(
    isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY",
    pageW - mRight,
    y + 16,
    { align: "right" }
  );

  y += 46;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(17, 17, 17);
  doc.text("LABORATORY MANUAL", pageW / 2, y, { align: "center" });
  y += 8;
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(1.2);
  doc.line(mLeft, y, pageW - mRight, y);
  y += 18;

  // 2. FRONT MATTER (Times New Roman)
  const ensureSpace = (needed, fontName = "times") => {
    if (y + needed > maxY) {
      doc.addPage();
      y = mTop;
      doc.setFont(fontName, "normal");
    }
  };

  doc.setFont("times", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(31, 78, 121);
  doc.text(frontMatter.program, pageW / 2, y, { align: "center" });
  y += 18;

  if (campusB64) {
    try {
      doc.addImage(campusB64, "JPEG", mLeft + 25, y, contentW - 50, 175);
      y += 192;
    } catch { /* ignore */ }
  }

  const metaRows = [
    ["Course Name and Course Code", `${frontMatter.courseTitle}${frontMatter.courseCode ? ` (${frontMatter.courseCode})` : ""}`],
    ["Year and Semester", frontMatter.yearAndSemester],
    ["Prepared and Compiled by", frontMatter.preparedBy],
  ];
  doc.setFontSize(11);
  for (const [lbl, val] of metaRows) {
    doc.setFont("times", "bold");
    doc.setTextColor(31, 78, 121);
    doc.text(`${lbl} :`, mLeft, y);
    doc.setFont("times", "normal");
    doc.text(val, mLeft + 160, y);
    const vw = doc.getTextWidth(val);
    doc.setDrawColor(31, 78, 121);
    doc.setLineWidth(0.5);
    doc.line(mLeft + 160, y + 2, mLeft + 160 + vw, y + 2);
    y += 16;
  }
  y += 10;

  const pdfCenteredSection = (txt) => {
    ensureSpace(26, "times");
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(17, 17, 17);
    doc.text(txt, pageW / 2, y, { align: "center" });
    const w = doc.getTextWidth(txt);
    doc.setDrawColor(17, 17, 17);
    doc.line(pageW / 2 - w / 2, y + 2, pageW / 2 + w / 2, y + 2);
    y += 18;
  };
  const pdfBlueSub = (txt) => {
    ensureSpace(22, "times");
    doc.setFont("times", "bold");
    doc.setFontSize(11);
    doc.setTextColor(46, 117, 182);
    doc.text(txt, pageW / 2, y, { align: "center" });
    y += 15;
  };
  const pdfPara = (txt, fontName = "times", size = 10.5, indent = 0) => {
    doc.setFont(fontName, "normal");
    doc.setFontSize(size);
    doc.setTextColor(34, 34, 34);
    const lines = doc.splitTextToSize(String(txt || ""), contentW - indent);
    for (const line of lines) {
      ensureSpace(14, fontName);
      doc.text(line, mLeft + indent, y);
      y += 13.5;
    }
    y += 4;
  };

  pdfCenteredSection("STIWNU VISION AND MISSION");
  pdfBlueSub("STIWNU VISION");
  pdfPara(sti.vision);
  pdfBlueSub("STIWNU MISSION");
  pdfPara(sti.mission);
  pdfBlueSub("STI WNU INSTITUTIONAL OUTCOMES");
  for (const io of sti.institutionalOutcomes) {
    pdfPara(`${io.title} (${io.code}): ${io.text}`);
  }
  pdfCenteredSection("CICT VISION AND MISSION");
  pdfBlueSub("CICT VISION");
  pdfPara(cict.vision);
  pdfBlueSub("CICT MISSION");
  pdfPara(cict.mission);
  pdfBlueSub("CICT GOALS");
  pdfPara(cict.goals);
  pdfBlueSub("CICT OBJECTIVES");
  pdfPara("To produce graduates who are:");
  for (const obj of cict.objectives) {
    pdfPara(`•  ${obj}`, "times", 10.5, 18);
  }
  pdfBlueSub("BSIT PROGRAM OUTCOMES");
  for (const po of programOutcomes) {
    pdfPara(`${po.code}. ${po.text}`);
  }

  // Course Information Sheet
  pdfCenteredSection("COURSE INFORMATION SHEET");
  autoTable(doc, {
    startY: y,
    margin: { left: mLeft, right: mRight, top: mTop, bottom: mBottom },
    theme: "grid",
    styles: { font: "times", fontSize: 9.5, textColor: [34, 34, 34], lineColor: [75, 85, 99], lineWidth: 0.6 },
    body: [
      [{ content: `PROGRAM: ${frontMatter.program}`, colSpan: 2, styles: { halign: "center", fontStyle: "bold" } }],
      [
        { content: `COURSE TITLE: ${frontMatter.courseTitle.toUpperCase()}`, styles: { fontStyle: "bold" } },
        { content: `COURSE CODE: ${frontMatter.courseCode}`, styles: { fontStyle: "bold" } },
      ],
      [
        { content: `COURSE TYPE: ${frontMatter.courseType}`, styles: { fontStyle: "bold" } },
        { content: `CONTACT HOURS: ${frontMatter.contactHours}`, styles: { fontStyle: "bold" } },
      ],
      [
        `COURSE DESCRIPTION:\n${frontMatter.courseDescription || "Laboratory course covering core concepts and hands-on exercises."}`,
        `CREDIT: ${frontMatter.credit}\n\nPRE-REQUISITE: ${frontMatter.prerequisite}`,
      ],
    ],
  });
  y = doc.lastAutoTable.finalY + 16;

  // Course Outcomes
  pdfCenteredSection("COURSE OUTCOMES");
  const coList = frontMatter.courseOutcomes.length > 0
    ? frontMatter.courseOutcomes
    : [{ code: "CO1", text: "Apply laboratory skills and domain concepts to solve practical problems." }];
  autoTable(doc, {
    startY: y,
    margin: { left: mLeft, right: mRight, top: mTop, bottom: mBottom },
    theme: "grid",
    styles: { font: "times", fontSize: 9.5, textColor: [34, 34, 34], lineColor: [75, 85, 99], lineWidth: 0.6 },
    body: [[`COURSE OUTCOMES:\n${coList.map((c) => `${c.code}. ${c.text}`).join("\n")}`]],
  });
  y = doc.lastAutoTable.finalY + 16;

  // Mapping Matrix
  pdfCenteredSection("MAPPING OF LO'S WITH PO'S");
  autoTable(doc, {
    startY: y,
    margin: { left: mLeft, right: mRight, top: mTop, bottom: mBottom },
    theme: "grid",
    styles: { font: "times", fontSize: 7.5, halign: "center", textColor: [34, 34, 34], lineColor: [75, 85, 99], lineWidth: 0.5, cellPadding: 3 },
    head: [
      [{ content: "", rowSpan: 2 }, { content: "BSIT Program Outcomes", colSpan: poCodes.length, styles: { fontStyle: "bold" } }],
      poCodes,
    ],
    body: coList.map((co) => [
      { content: co.code, styles: { fontStyle: "bold" } },
      ...poCodes.map((po) => frontMatter.poMatrix?.[co.code]?.[po] || ""),
    ]),
  });
  y = doc.lastAutoTable.finalY + 10;
  pdfPara("Legend: I-Introduce (Concepts & Theories), E-Evaluation (Applications), D-Demonstrate (I+E)", "times", 9);

  // List of Laboratory Activities
  pdfCenteredSection("LIST OF LABORATORY ACTIVITIES");
  autoTable(doc, {
    startY: y,
    margin: { left: mLeft, right: mRight, top: mTop, bottom: mBottom },
    theme: "grid",
    styles: { font: "times", fontSize: 9.5, textColor: [34, 34, 34], lineColor: [75, 85, 99], lineWidth: 0.6 },
    head: [["LA No.", "Title of Laboratory Activity", "SCORE"]],
    headStyles: { fillColor: [255, 255, 255], textColor: [17, 17, 17], fontStyle: "bold", halign: "center" },
    columnStyles: { 0: { halign: "center", cellWidth: 46 }, 2: { cellWidth: 68 } },
    body: acts.map((act, idx) => [
      String(idx + 1),
      `${act.title}${act.objectives[0] ? `\nObjective: ${act.objectives[0]} (${act.cos.join(", ")})` : ""}`,
      "",
    ]),
  });

  // 3. LAB ACTIVITIES (Arial / Helvetica, each starts on new page)
  const addPdfActHeading = (txt) => {
    ensureSpace(22, "helvetica");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(46, 117, 182);
    doc.text(txt, mLeft, y);
    y += 15;
  };

  const drawPdfAnswerBox = (answerText) => {
    const boxH = isInstructorCopy ? 38 : 54;
    ensureSpace(boxH + 8, "helvetica");
    doc.setDrawColor(75, 106, 136);
    doc.setLineWidth(0.75);
    if (isInstructorCopy) {
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(mLeft + 18, y, contentW - 18, boxH, 4, 4, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(31, 78, 121);
      doc.text("MODEL ANSWER:", mLeft + 26, y + 13);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(34, 34, 34);
      const ansLines = doc.splitTextToSize(answerText || "[Instructor Answer Key]", contentW - 36).slice(0, 2);
      doc.text(ansLines, mLeft + 26, y + 25);
    } else {
      doc.roundedRect(mLeft + 18, y, contentW - 18, boxH, 4, 4, "S");
    }
    y += boxH + 10;
  };

  for (const act of acts) {
    doc.addPage();
    y = mTop;

    // Header: LAB ACTIVITY 01 | 3 HOURS + bottom line
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(31, 78, 121);
    doc.text(`LAB ACTIVITY ${act.laNo}`, mLeft, y);
    doc.text(`${act.labHours} HOURS`, pageW - mRight, y, { align: "right" });
    doc.setDrawColor(31, 78, 121);
    doc.setLineWidth(1);
    doc.line(mLeft, y + 4, pageW - mRight, y + 4);
    y += 20;

    addPdfActHeading("Description");
    pdfPara(act.description, "helvetica", 10, 18);

    addPdfActHeading("Objectives");
    pdfPara("In this activity, you should be able to:", "helvetica", 10, 18);
    for (const obj of act.objectives) {
      pdfPara(`•  ${obj}`, "helvetica", 10, 30);
    }

    addPdfActHeading("Pre-Lab Activity");
    pdfPara(act.preLabInstructions, "helvetica", 10, 18);
    act.preLabQuestions.forEach((q, qi) => {
      const qTxt = /^\d+\./.test(q.question) ? q.question : `${qi + 1}. ${q.question}`;
      pdfPara(qTxt, "helvetica", 10, 18);
      drawPdfAnswerBox(q.answer);
    });

    addPdfActHeading("In-Lab Activity");
    pdfPara(act.softwareRequirement, "helvetica", 10, 18);
    act.tasks.forEach((task, ti) => {
      ensureSpace(24, "helvetica");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11.5);
      doc.setTextColor(192, 0, 0);
      const prefix = `Task #${ti + 1}: `;
      doc.text(prefix, mLeft + 8, y);
      const pw = doc.getTextWidth(prefix);
      doc.setTextColor(17, 17, 17);
      doc.text(task.title, mLeft + 8 + pw, y);
      y += 15;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(34, 34, 34);
      doc.text("Procedure:", mLeft, y);
      y += 13;

      task.procedure.forEach((step, si) => {
        pdfPara(`${si + 1}. ${step.text}`, "helvetica", 10, 18);
        if (Array.isArray(step.subSteps)) {
          for (const sub of step.subSteps) {
            pdfPara(sub, "helvetica", 10, 34);
          }
        }
      });

      if (Array.isArray(task.sampleSyntaxTable) && task.sampleSyntaxTable.length > 0) {
        autoTable(doc, {
          startY: y,
          margin: { left: mLeft, right: mRight, top: mTop, bottom: mBottom },
          theme: "grid",
          styles: { font: "helvetica", fontSize: 8.5, textColor: [34, 34, 34], lineColor: [34, 34, 34], lineWidth: 0.5 },
          head: [["Task", "Sample Syntax", "Remarks"]],
          headStyles: { fillColor: [248, 250, 252], textColor: [17, 17, 17], fontStyle: "bold" },
          columnStyles: { 1: { font: "courier" } },
          body: task.sampleSyntaxTable.map((r) => [r.task, r.sampleSyntax, r.remarks]),
        });
        y = doc.lastAutoTable.finalY + 12;
      }

      if (isInstructorCopy && task.expectedOutput) {
        drawPdfAnswerBox(task.expectedOutput);
      }
    });

    addPdfActHeading("Post-lab Activity");
    act.postLabQuestions.forEach((q) => {
      pdfPara(q.question, "helvetica", 10, 18);
      drawPdfAnswerBox(q.answer);
    });

    addPdfActHeading("Knowledge Check");
    act.knowledgeCheck.forEach((q, qi) => {
      const qTxt = /^\d+\./.test(q.question) ? q.question : `${qi + 1}. ${q.question}`;
      pdfPara(qTxt, "helvetica", 10, 18);
      drawPdfAnswerBox(q.answer);
    });

    addPdfActHeading("Rubrics:");
    autoTable(doc, {
      startY: y,
      margin: { left: mLeft, right: mRight, top: mTop, bottom: mBottom },
      theme: "grid",
      styles: { font: "helvetica", fontSize: 9.5, textColor: [34, 34, 34], lineColor: [34, 34, 34], lineWidth: 0.6 },
      head: [["Criterion", "Description", "Max points"]],
      headStyles: { fillColor: [255, 255, 255], textColor: [17, 17, 17], fontStyle: "bold", halign: "center" },
      columnStyles: { 0: { halign: "center", cellWidth: 100 }, 1: { halign: "center" }, 2: { halign: "center", cellWidth: 80 } },
      body: [
        ...act.rubric.map((r) => [r.criterion, r.description, String(r.maxPoints)]),
        [
          { content: "TOTAL", colSpan: 2, styles: { fontStyle: "bold", halign: "left" } },
          { content: String(act.rubricTotal), styles: { fontStyle: "bold", halign: "center" } },
        ],
      ],
    });
    y = doc.lastAutoTable.finalY + 16;

    addPdfActHeading("References");
    for (const ref of act.references) {
      pdfPara(ref, "helvetica", 9.5, 18);
    }
  }

  // Footer page numbers centered in #2E75B6 starting at 1
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(46, 117, 182);
    doc.text(String(p), pageW / 2, pageH - 28, { align: "center" });
  }

  if (autoPrint && typeof window !== "undefined") {
    doc.autoPrint();
    window.open(doc.output("bloburl"), "_blank");
  } else if (autoDownload) {
    doc.save(filename);
  }
  return doc;
}
