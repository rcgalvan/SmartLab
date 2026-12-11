import {
  STI_VISION_MISSION,
  CICT_STATEMENTS,
  BSIT_PROGRAM_OUTCOMES,
  PRE_LAB_INSTRUCTIONS,
  OFFICIAL_ACTIVITY_RUBRICS,
} from "../constants/syllabusConfig.js";

function normalizeStringArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          return String(item.text || item.title || item.description || item.name || "").trim();
        }
        return "";
      })
      .filter(Boolean);
  }
  return String(val)
    .split(/\r?\n/)
    .map((s) => s.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean);
}

function normalizeProcedureSteps(rawInstruction, rawSubSteps) {
  const lines = String(rawInstruction || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const steps = [];
  for (const line of lines) {
    const subMatch = line.match(/^(\d+\.\d+\.?)\s*(.+)$/);
    if (subMatch && steps.length > 0) {
      steps[steps.length - 1].subSteps.push(`${subMatch[1]} ${subMatch[2]}`);
    } else {
      const cleaned = line.replace(/^(?:Step\s*\d+[:.]?\s*|\d+[.)]\s*)/i, "").trim();
      if (cleaned) {
        steps.push({ text: cleaned, subSteps: [] });
      }
    }
  }

  if (Array.isArray(rawSubSteps) && rawSubSteps.length > 0 && steps.length > 0) {
    steps[0].subSteps = [
      ...steps[0].subSteps,
      ...rawSubSteps.map((s) => String(s || "").trim()).filter(Boolean),
    ];
  }

  return steps;
}

export function normalizeCos1003Activity(rawActivity = {}, index = 0, courseMeta = {}) {
  const laNo = String(index + 1).padStart(2, "0");
  const courseCode = courseMeta.courseCode || rawActivity.courseCode || "";
  const topicTitle =
    rawActivity.topic ||
    rawActivity.title ||
    rawActivity.assessmentTask ||
    `Laboratory Activity ${laNo}`;

  const labHours = Number(rawActivity.labHours) || 3;
  const description =
    String(rawActivity.description || rawActivity.background || rawActivity.labFocus || "").trim() ||
    `In this activity, students will apply the concepts of ${topicTitle} through structured hands-on laboratory exercises.`;

  let objectives = normalizeStringArray(rawActivity.objectives || rawActivity.learningObjectives);
  if (objectives.length === 0) {
    objectives = [`Demonstrate practical competency in ${topicTitle}.`];
  }

  // Pre-Lab Questions
  const rawPreLab = Array.isArray(rawActivity.preLabQuestions) && rawActivity.preLabQuestions.length > 0
    ? rawActivity.preLabQuestions
    : Array.isArray(rawActivity.preLab)
    ? rawActivity.preLab
    : [];

  const preLabQuestions = rawPreLab.map((q, qi) => {
    if (typeof q === "string") {
      return { id: `pre-${qi + 1}`, question: q, answer: "" };
    }
    return {
      id: q.id || `pre-${qi + 1}`,
      question: String(q.question || q.prompt || `Pre-Lab Question ${qi + 1}`).trim(),
      answer: String(q.answer || q.modelAnswer || "").trim(),
      options: q.options || null,
      choices: Array.isArray(q.choices) ? q.choices : [],
    };
  });

  // In-Lab Tasks
  const rawInLabDetails = rawActivity.inLabDetails || (rawActivity.inLab && !Array.isArray(rawActivity.inLab) ? rawActivity.inLab : null);
  const softwareRequirement =
    String(
      rawInLabDetails?.softwareRequirement ||
        rawActivity.softwareRequirement ||
        `This is a hands-on activity that involves using the required ${courseCode || "course"} software tools or IDE.`
    ).trim();

  let tasks = [];
  if (rawInLabDetails && Array.isArray(rawInLabDetails.tasks) && rawInLabDetails.tasks.length > 0) {
    tasks = rawInLabDetails.tasks.map((t, ti) => ({
      title: String(t.title || `Task #${ti + 1}`).trim(),
      procedure: Array.isArray(t.procedure)
        ? t.procedure.map((p) =>
            typeof p === "string"
              ? { text: p, subSteps: [] }
              : {
                  text: String(p.text || "").trim(),
                  subSteps: Array.isArray(p.subSteps) ? p.subSteps.map((s) => String(s).trim()).filter(Boolean) : [],
                }
          )
        : normalizeProcedureSteps(t.instruction || "", []),
      sampleSyntaxTable: Array.isArray(t.sampleSyntaxTable)
        ? t.sampleSyntaxTable.map((row) => ({
            task: String(row.task || "").trim(),
            sampleSyntax: String(row.sampleSyntax || row.syntax || "").trim(),
            remarks: String(row.remarks || "").trim(),
          }))
        : [],
      expectedOutput: String(t.expectedOutput || "").trim(),
    }));
  } else if (Array.isArray(rawActivity.inLab) && rawActivity.inLab.length > 0) {
    tasks = rawActivity.inLab.map((step, si) => {
      const cleanTitle = String(step.task || step.title || `${topicTitle} Part ${si + 1}`)
        .replace(/^Task\s*#?\d+\s*[:.-]?\s*/i, "")
        .trim();
      const proc = normalizeProcedureSteps(step.instruction || step.procedure || "");
      if (step.expectedOutput) {
        proc.push({ text: `Expected Output: ${step.expectedOutput}`, subSteps: [] });
      }
      return {
        title: cleanTitle || `Hands-on Activity ${si + 1}`,
        procedure: proc,
        sampleSyntaxTable: Array.isArray(step.sampleSyntaxTable) ? step.sampleSyntaxTable : [],
        expectedOutput: String(step.expectedOutput || step.answer || "").trim(),
      };
    });
  }

  // Post-Lab
  const rawPostLab = rawActivity.postLab;
  let postLabQuestions = [];
  if (Array.isArray(rawPostLab)) {
    postLabQuestions = rawPostLab.map((q, qi) =>
      typeof q === "string"
        ? { id: `post-${qi + 1}`, question: q, answer: "" }
        : {
            id: q.id || `post-${qi + 1}`,
            question: String(q.question || q.prompt || "").trim(),
            answer: String(q.answer || q.modelAnswer || "").trim(),
          }
    );
  } else if (typeof rawPostLab === "string" && rawPostLab.trim()) {
    postLabQuestions = [{ id: "post-1", question: rawPostLab.trim(), answer: "" }];
  } else if (rawPostLab && typeof rawPostLab === "object") {
    postLabQuestions = [
      {
        id: "post-1",
        question: String(rawPostLab.question || rawPostLab.reflection || rawPostLab.prompt || "").trim(),
        answer: String(rawPostLab.answer || rawPostLab.modelAnswer || "").trim(),
      },
    ];
  }

  // Knowledge Check
  const rawKC =
    Array.isArray(rawActivity.knowledgeCheck) && rawActivity.knowledgeCheck.length > 0
      ? rawActivity.knowledgeCheck
      : Array.isArray(rawActivity.theory?.quickCheck)
      ? rawActivity.theory.quickCheck
      : [];
  const knowledgeCheck = rawKC.map((q, qi) =>
    typeof q === "string"
      ? { id: `kc-${qi + 1}`, question: q, answer: "" }
      : {
          id: q.id || `kc-${qi + 1}`,
          question: String(q.question || q.prompt || "").trim(),
          answer: String(q.answer || q.modelAnswer || "").trim(),
        }
  );

  // Rubrics (default: Correctness 40, Logic 40, Efficiency 10, Syntax 10; total = 100)
  let rubric = [];
  if (Array.isArray(rawActivity.rubric) && rawActivity.rubric.length > 0) {
    rubric = rawActivity.rubric.map((r) => ({
      criterion: String(r.criterion || r.criteria || "Criterion").trim(),
      description: String(
        r.description || r.scale?.["4"] || r.descriptors?.exemplary || "Meets activity requirements."
      ).trim(),
      maxPoints: Number(r.maxPoints ?? r.points ?? r.percentage ?? 25) || 0,
    }));
  } else {
    rubric = OFFICIAL_ACTIVITY_RUBRICS.map((r) => ({ ...r }));
  }
  const rubricTotal = rubric.reduce((sum, r) => sum + (Number(r.maxPoints) || 0), 0) || 100;

  // References
  const references = normalizeStringArray(rawActivity.references);

  return {
    laNo,
    labHours,
    title: topicTitle,
    cos: Array.isArray(rawActivity.cos) && rawActivity.cos.length > 0 ? rawActivity.cos : ["CO1"],
    description,
    objectives,
    preLabInstructions: PRE_LAB_INSTRUCTIONS(laNo),
    preLabQuestions,
    softwareRequirement,
    tasks,
    postLabQuestions,
    knowledgeCheck,
    rubric,
    rubricTotal,
    references:
      references.length > 0
        ? references
        : [`${courseCode || "BSIT"} Course Syllabus & Official Documentation`],
  };
}

export function buildCourseManualModel({
  subject = {},
  topic = {},
  activities = null,
  signatories = null,
}) {
  const syllabus = topic?.syllabus || subject?.parsedSyllabus || subject?.syllabus || {};
  const headerMeta = topic?.header || topic?.syllabusLab?.header || {};

  const courseCode = String(
    headerMeta.courseCode || subject?.code || syllabus?.courseCode || topic?.courseCode || ""
  ).trim();
  const courseTitle = String(
    headerMeta.courseTitle || subject?.title || subject?.name || syllabus?.courseTitle || topic?.courseTitle || ""
  ).trim();

  const yearLevel = subject?.yearLevel || syllabus?.yearLevel || "";
  const semester = subject?.semester || syllabus?.semester || "";
  const yearAndSemester =
    subject?.yearAndSemester ||
    syllabus?.yearAndSemester ||
    [yearLevel, semester].filter(Boolean).join(", ") ||
    topic?.weekLabel ||
    "1st Semester";

  const preparedBy =
    signatories?.preparedBy?.name ||
    topic?.generatedBy ||
    topic?.instructorName ||
    subject?.instructorName ||
    "CICT Faculty";

  const courseType = subject?.courseType || syllabus?.courseType || "PROFESSIONAL";
  const contactHours = String(
    subject?.contactHours ||
      syllabus?.contactHours ||
      (topic?.lecHours || topic?.labHours
        ? `${Number(topic.lecHours || 0) + Number(topic.labHours || 0)} hrs/wk`
        : "90")
  );
  const credit = String(
    headerMeta.credit || subject?.credit || subject?.units || syllabus?.credit || "2 units lec, 1 unit lab"
  );
  const prerequisite = String(
    headerMeta.prerequisite || subject?.prerequisite || subject?.prerequisites || syllabus?.prerequisite || "None"
  );
  const courseDescription = String(
    headerMeta.courseDescription ||
      subject?.description ||
      syllabus?.courseDescription ||
      topic?.background ||
      ""
  ).trim();

  // Course Outcomes
  const rawCOs =
    Array.isArray(syllabus?.courseOutcomes) && syllabus.courseOutcomes.length > 0
      ? syllabus.courseOutcomes
      : Array.isArray(subject?.courseOutcomes) && subject.courseOutcomes.length > 0
      ? subject.courseOutcomes
      : Array.isArray(topic?.courseOutcomes) && topic.courseOutcomes.length > 0
      ? topic.courseOutcomes
      : [];

  const courseOutcomes = rawCOs.map((co, idx) => {
    if (typeof co === "string") {
      const m = co.match(/^(CO\d+)\s*[:.-]?\s*(.*)$/i);
      return m ? { code: m[1].toUpperCase(), text: m[2] } : { code: `CO${idx + 1}`, text: co };
    }
    return {
      code: String(co.code || `CO${idx + 1}`).toUpperCase(),
      text: String(co.text || co.description || "").trim(),
    };
  });

  // Normalize PO Matrix keys (IT01 -> ITO1)
  const rawMatrix = syllabus?.poMatrix || topic?.poMatrix || {};
  const poMatrix = {};
  for (const [coKey, row] of Object.entries(rawMatrix)) {
    const normRow = {};
    if (row && typeof row === "object") {
      for (const [poKey, val] of Object.entries(row)) {
        const normPo = poKey.toUpperCase().replace(/^IT0?(\d+)$/, "ITO$1");
        normRow[normPo] = val;
      }
    }
    poMatrix[coKey.toUpperCase()] = normRow;
  }

  // Textbooks
  const textbooks = [
    ...(syllabus?.mandatedBook ? [syllabus.mandatedBook] : []),
    ...normalizeStringArray(syllabus?.bookReferences),
    ...normalizeStringArray(syllabus?.coursewareReferences),
    ...normalizeStringArray(topic?.references),
  ].filter((v, i, arr) => v && arr.indexOf(v) === i);

  // Activities
  const rawList = Array.isArray(activities) && activities.length > 0 ? activities : [topic];
  const normalizedActivities = rawList.map((act, idx) =>
    normalizeCos1003Activity(act, idx, { courseCode, courseTitle })
  );

  return {
    sti: STI_VISION_MISSION,
    cict: CICT_STATEMENTS,
    programOutcomes: BSIT_PROGRAM_OUTCOMES,
    frontMatter: {
      program: CICT_STATEMENTS.program,
      courseCode,
      courseTitle,
      yearAndSemester,
      preparedBy,
      courseType,
      contactHours,
      credit,
      prerequisite,
      courseDescription,
      courseOutcomes,
      poMatrix,
      textbooks,
    },
    activities: normalizedActivities,
  };
}
