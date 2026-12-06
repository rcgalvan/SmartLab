/**
 * STI West Negros University - CICT BSIT Syllabus Configuration
 * Configurable constants for laboratory exercise points, rubrics, and helpers.
 */

// Total points for each phase - change these constants to adjust grading weights
export const LAB_POINTS = {
  PRE_LAB: 20,
  IN_LAB: 50,
  POST_LAB: 30,
};

// Official STI WNU CICT Lab Rubrics (4/3/2/1/0 Scale)
export const OFFICIAL_RUBRICS = {
  // Hardware / Robotics labs (IT1919, INTE1051, ENGR1037, INTE1049)
  HARDWARE: [
    {
      criteria: "Task Completion",
      scale: {
        "4": "The student completed 100% of the laboratory activity and hands-on wiring/assembly tasks.",
        "3": "The student completed 75% of the laboratory activity.",
        "2": "The student completed about 50% of the laboratory activity.",
        "1": "The student completed less than 50% of the laboratory activity.",
        "0": "The student started the laboratory activity but did not make significant progress."
      }
    },
    {
      criteria: "Demonstration of Concepts",
      scale: {
        "4": "The student demonstrates mastery of the topic covered by the laboratory activity.",
        "3": "The student demonstrates strong knowledge of the topic covered by the laboratory activity.",
        "2": "The student demonstrates some understanding but does not make clear connections among ideas.",
        "1": "The student does not demonstrate understanding of the topic beyond a surface level.",
        "0": "The student does not demonstrate understanding of the topic covered by the laboratory activity."
      }
    }
  ],

  // Programming labs (INTE1027, Software Development, Web/Systems)
  PROGRAMMING: [
    {
      criteria: "Program Correctness",
      scale: {
        "4": "The program compiles cleanly and executes with 100% correct logic, passing all required test cases.",
        "3": "The program executes with minor logic discrepancies, meeting at least 75% of functional requirements.",
        "2": "The program compiles and runs partially, meeting approximately 50% of functional requirements.",
        "1": "The program has critical compile or runtime errors, or fulfills less than 50% of requirements.",
        "0": "No working code or functional solution submitted."
      }
    },
    {
      criteria: "Program Readability",
      scale: {
        "4": "Exemplary code structure, consistent indentation, descriptive variable/function names, and comprehensive commenting.",
        "3": "Well-structured code with mostly consistent naming conventions, clear indentation, and adequate commenting.",
        "2": "Developing readability: inconsistent indentation, unclear variable names, or minimal comments.",
        "1": "Poorly organized code, difficult to follow, lacking standard formatting and commenting conventions.",
        "0": "Unreadable or absent code."
      }
    }
  ]
};

/**
 * Strips markdown fences (```json ... ```) and extracts valid JSON string.
 */
export function cleanJsonString(raw) {
  if (!raw) return "";
  let clean = String(raw).trim();
  // Strip code block fences if present
  const match = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (match) {
    clean = match[1].trim();
  } else {
    clean = clean.replace(/```json/gi, "").replace(/```/g, "").trim();
  }
  // Find outermost curly braces
  const firstBrace = clean.indexOf("{");
  const lastBrace = clean.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    clean = clean.substring(firstBrace, lastBrace + 1);
  }
  return clean;
}

// Official STI WNU Signatories Configuration
export const OFFICIAL_SIGNATORIES = {
  preparedBy: { name: "Instructor", title: "Faculty, CICT" },
  reviewedBy: { name: "Winna F. Bucao", title: "BSIT Program Head" },
  verifiedBy: { name: "Dr. Mae B. Lodana", title: "Dean, CICT" },
  approvedBy: { name: "Dr. Frederick C. Berroya", title: "VP for Academic Affairs" }
};

// Official STI WNU Vision & Mission
export const STI_VISION_MISSION = {
  vision: "A leading University in the Negros Island in 2025 driven by passion for academic excellence through innovation.",
  mission: "We are committed to produce excellent quality graduates who are able to meet and uphold the standards of the industry in pursuit of a better Filipino family and nation.",
  coreValues: "Excellence, Respect, Service, Malasakit, Teamwork, Meritocracy & Entrepreneurship.",
  institutionalOutcomes: [
    { code: "IO1", title: "Character", text: "An STIWesnecan is a person of character. His response regardless of circumstances is consistently virtuous." },
    { code: "IO2", title: "Critical Thinker", text: "An STIWesnecan is a critical thinker. He discerns through open-minded analysis and challenges one's beliefs to further improve creative ideas." },
    { code: "IO3", title: "Communicator", text: "An STIWesnecan communicates to understand and be understood. He recognizes the emotion behind the information read or heard and expresses his/her own emotion when giving information, may it be verbal or written." },
    { code: "IO4", title: "Change-Adept", text: "An STIWesnecan is change-adept. He utilizes such ability to manage when a need for transformation or transition arises to uplift his/her capabilities and build the capacity of the community where he belongs." },
    { code: "IO5", title: "Christ-centered", text: "An STIWesnecan starts and ends his day with God. He accepts that everything is anchored in Jesus Christ and his labor an offering for his glory." },
  ]
};

// Official CICT Vision, Mission, Goals, and Objectives
export const CICT_STATEMENTS = {
  college: "College of Information and Communications Technology",
  address: "Burgos Street, Bacolod City, Negros Occidental, Philippines 6100",
  telephone: "(034) 434 4561 local 157",
  fax: "(034) 433-3688",
  website: "www.stiwnu.com",
  email: "stiwnu@wnu.sti.edu.ph",
  program: "BACHELOR OF SCIENCE IN INFORMATION TECHNOLOGY",
  vision: "To be the leader in innovative and relevant education that will address the needs in the field of Information and Communications Technology (ICT) and the demands in the changing global development.",
  mission: "The College of Information and Communications Technology is committed to provide quality instruction and knowledge through the development and delivery of learning systems.",
  goals: "Provide quality instruction so as to produce graduates who are equipped with the competencies required for professional in Information and Communications Technology.",
  objectives: [
    "Proficient in computer programming and multi-media applications;",
    "Proficient in Personal Computer operation and hardware servicing;",
    "Proficient in software design and development;",
    "Proficient in written and verbal communication;",
    "Able to exhibit positive moral and spiritual values;",
    "Able to pass any local and foreign licensure and standard examinations; and",
    "Able to meet the demands of ICT industries."
  ]
};

// Official BSIT Program Outcomes (ITO1 - ITO13)
export const BSIT_PROGRAM_OUTCOMES = [
  { code: "ITO1", text: "Apply knowledge of computing science and mathematics appropriate to the discipline." },
  { code: "ITO2", text: "Understand the best practices and standards and their applications." },
  { code: "ITO3", text: "Analyze complex problems and identify and define the computing requirements appropriate to its solution." },
  { code: "ITO4", text: "Identify and analyze user needs and take them into account in the selection, creation, evaluation and administration of computer-based systems." },
  { code: "ITO5", text: "Design, implement and evaluate computer-based systems, processes, components, or programs to meet desired needs and requirements under various constraints." },
  { code: "ITO6", text: "Integrate IT-based solutions into the user environment effectively." },
  { code: "ITO7", text: "Apply knowledge through the use of current techniques, skills, tools and practices necessary for IT profession." },
  { code: "ITO8", text: "Functions effectively as a member or leader of a development team recognizing the different roles within a team to accomplish a common goal." },
  { code: "ITO9", text: "Assist in the creation of an effective IT project plan." },
  { code: "ITO10", text: "Communicate effectively with the computing community and with society at large about complex computing activities through logical writing, presentation and clear instructions." },
  { code: "ITO11", text: "Analyze the local and global impact of computing information technology on individuals, organizations, and society." },
  { code: "ITO12", text: "Understand professional, ethical, legal, security and social issues and responsibilities in the utilization of information technology." },
  { code: "ITO13", text: "Recognize the need for and engage in planning self-learning and improving performance as a foundation for continuing professional development." },
];

export const PRE_LAB_INSTRUCTIONS = (activityNo = "01") =>
  `Instructions: Before performing Laboratory Activity ${activityNo}, answer these pre-lab questions. Avoid plagiarism and cheating. Be prepared to hand in your responses at the start of lab.`;

export const OFFICIAL_ACTIVITY_RUBRICS = [
  { criterion: "Correctness", description: "The code produces the expected result.", maxPoints: 40 },
  { criterion: "Logic", description: "The code meets the specifications of the problem.", maxPoints: 40 },
  { criterion: "Efficiency", description: "The code is concise without sacrificing correctness and logic.", maxPoints: 10 },
  { criterion: "Syntax", description: "The code adheres to the rules of the programming language.", maxPoints: 10 },
];

/**
 * Normalizes multiple-choice options:
 * - Orders items strictly A, B, C, D
 * - Forces 'All of the above' and 'None of the above' to the end
 * - Re-letters options and preserves the correct answer mapping
 */
export function sortAndNormalizeChoices(options, answer = "") {
  if (!options) {
    return { options: null, choices: [], answer: answer || "" };
  }

  let items = [];
  const cleanAns = String(answer || "").trim().toLowerCase();

  if (Array.isArray(options)) {
    items = options.map((opt, idx) => {
      const str = String(opt).trim();
      const match = str.match(/^([a-zA-Z0-9])[\.\)]\s*(.*)$/);
      const key = match ? match[1].toLowerCase() : String.fromCharCode(97 + idx);
      const text = match ? match[2].trim() : str;
      return { origKey: key, text };
    });
  } else if (typeof options === "object") {
    const sortedKeys = Object.keys(options).sort((k1, k2) => k1.localeCompare(k2, undefined, { numeric: true }));
    items = sortedKeys.map(k => ({
      origKey: k.toLowerCase().replace(/[^a-z0-9]/g, ""),
      text: String(options[k] || "").trim()
    }));
  }

  if (items.length === 0) {
    return { options: {}, choices: [], answer: answer || "" };
  }

  // Identify correct choice
  items.forEach(item => {
    const kMatch = item.origKey === cleanAns;
    const textMatch = item.text.toLowerCase() === cleanAns;
    const prefixMatch = cleanAns.startsWith(item.origKey + ".") || cleanAns.startsWith(item.origKey + ")");
    item.isCorrect = kMatch || textMatch || prefixMatch;
  });

  if (!items.some(i => i.isCorrect) && cleanAns.length === 1) {
    const found = items.find(i => i.origKey === cleanAns);
    if (found) found.isCorrect = true;
  }

  // Push 'All of the above' and 'None of the above' to the end
  const allAbove = items.find(i => /all\s+of\s+the\s+above/i.test(i.text));
  const noneAbove = items.find(i => /none\s+of\s+the\s+above/i.test(i.text));
  const regulars = items.filter(i => i !== allAbove && i !== noneAbove);

  const reordered = [...regulars];
  if (allAbove) reordered.push(allAbove);
  if (noneAbove) reordered.push(noneAbove);

  const letters = ["a", "b", "c", "d", "e", "f", "g"];
  const newOptions = {};
  const newChoices = [];
  let newAnswer = "";

  reordered.forEach((item, idx) => {
    const k = letters[idx] || String(idx);
    newOptions[k] = item.text;
    newChoices.push(`${k.toUpperCase()}. ${item.text}`);
    if (item.isCorrect) {
      newAnswer = k;
    }
  });

  if (!newAnswer && cleanAns) {
    newAnswer = cleanAns;
  }

  return {
    options: newOptions,
    choices: newChoices,
    answer: newAnswer
  };
}

/**
 * Header, LabMeta, and Question validation
 */
export function validateSyllabusLabJson(raw, fallbackSubject = null, fallbackTopic = null) {
  let data = raw;
  if (typeof raw === "string") {
    const cleaned = cleanJsonString(raw);
    data = JSON.parse(cleaned);
  }

  if (!data || typeof data !== "object") {
    throw new Error("Invalid syllabus JSON: Root must be an object.");
  }

  // Header normalization
  const header = data.header || {};
  header.courseCode = header.courseCode || (fallbackSubject ? fallbackSubject.code : "BSIT-LAB");
  header.courseTitle = header.courseTitle || (fallbackSubject ? fallbackSubject.name : "Laboratory Course");
  header.credit = header.credit || "2 units lec, 1 unit lab";
  header.prerequisite = header.prerequisite || "None";

  // LabMeta normalization
  const labMeta = data.labMeta || {};
  labMeta.assessmentTask = labMeta.assessmentTask || "01 Laboratory Exercise 1";
  labMeta.week = labMeta.week || "1-2";
  labMeta.labHours = Number(labMeta.labHours) || 3;
  labMeta.topic = labMeta.topic || (fallbackTopic ? fallbackTopic.title : "Laboratory Exercise");
  labMeta.subtopics = Array.isArray(labMeta.subtopics) ? labMeta.subtopics : [];
  labMeta.teachingActivity = labMeta.teachingActivity || "Lecture-Demonstration";
  labMeta.learningObjectives = Array.isArray(labMeta.learningObjectives) ? labMeta.learningObjectives : [];
  labMeta.programOutcomes = Array.isArray(labMeta.programOutcomes) ? labMeta.programOutcomes : ["IT01", "IT05", "IT07"];

  // Pre-Lab normalization (checks prior knowledge)
  const preLab = Array.isArray(data.preLab) ? data.preLab.map((q, idx) => {
    let choices = Array.isArray(q.choices) ? q.choices : [];
    let options = q.options || null;
    let answer = q.answer || "";

    if (options || choices.length > 0) {
      const normalized = sortAndNormalizeChoices(options || choices, answer);
      options = normalized.options;
      choices = normalized.choices;
      answer = normalized.answer;
    }

    return {
      id: q.id || `pre-${idx + 1}`,
      type: q.type || (options ? "multiple_choice" : "short_answer"),
      question: q.question || "Conceptual question",
      choices,
      options,
      answer,
      co: q.co || (labMeta.learningObjectives[0]?.co || "CO1"),
      mappedLO: q.mappedLO || "",
      points: Number(q.points) || (LAB_POINTS.PRE_LAB / Math.max(1, data.preLab.length)),
    };
  }) : [];

  // In-Lab normalization (hands-on step-by-step procedures)
  const inLab = Array.isArray(data.inLab) ? data.inLab.map((step, idx) => ({
    id: step.id || `in-${idx + 1}`,
    step: Number(step.step) || (idx + 1),
    task: step.task || step.question || `Step ${idx + 1} Procedure`,
    question: step.task || step.question || `Step ${idx + 1} Procedure`,
    deliverable: step.deliverable || "",
    inputData: step.inputData || "",
    expectedOutput: step.expectedOutput || "",
    answer: step.expectedOutput || step.answer || "",
    co: step.co || (labMeta.learningObjectives[1]?.co || labMeta.learningObjectives[0]?.co || "CO2"),
    mappedLO: step.mappedLO || "",
    points: Number(step.points) || (LAB_POINTS.IN_LAB / Math.max(1, data.inLab.length)),
  })) : [];

  // Post-Lab normalization (analysis & reflection at Evaluation level)
  const postLab = Array.isArray(data.postLab) ? data.postLab.map((q, idx) => {
    let choices = Array.isArray(q.choices) ? q.choices : [];
    let options = q.options || null;
    let answer = q.answer || "";

    if (options || choices.length > 0) {
      const normalized = sortAndNormalizeChoices(options || choices, answer);
      options = normalized.options;
      choices = normalized.choices;
      answer = normalized.answer;
    }

    return {
      id: q.id || `post-${idx + 1}`,
      type: q.type || "essay",
      question: q.question || "Analysis and reflection question",
      choices,
      options,
      answer,
      co: q.co || (labMeta.learningObjectives[labMeta.learningObjectives.length - 1]?.co || "CO3"),
      mappedLO: q.mappedLO || "",
      points: Number(q.points) || (LAB_POINTS.POST_LAB / Math.max(1, data.postLab.length)),
    };
  }) : [];

  // Rubric normalization
  let rubric = Array.isArray(data.rubric) && data.rubric.length > 0 ? data.rubric : null;
  if (!rubric) {
    const isHardware = /robot|hardware|circuit|sensor|arduino|microcontroller|embedded/i.test(
      `${header.courseCode} ${header.courseTitle} ${labMeta.topic}`
    );
    rubric = isHardware ? OFFICIAL_RUBRICS.HARDWARE : OFFICIAL_RUBRICS.PROGRAMMING;
  }

  return {
    header,
    labMeta,
    preLab,
    inLab,
    postLab,
    rubric,
  };
}

// Fixed Attachment A: BSCS Program Outcomes (CSO1–CSO10)
export const BSCS_PROGRAM_OUTCOMES = [
  {
    code: "CSO1",
    description:
      "Apply knowledge of computing fundamentals, knowledge of a computing specialization, and mathematics, science, and domain knowledge appropriate for the computing specialization to the abstraction and conceptualization of computing models from defined problems and requirements.",
  },
  {
    code: "CSO2",
    description:
      "Identify, analyze, formulate, research literature, and solve complex computing problems and requirements reaching substantiated conclusions using fundamental principles of mathematics, computing sciences, and relevant domain disciplines.",
  },
  {
    code: "CSO3",
    description:
      "An ability to apply mathematical foundations, algorithmic principles and computer science theory in the modeling and design of computer-based systems in a way that demonstrates comprehension of the tradeoffs involved in design choices.",
  },
  {
    code: "CSO4",
    description:
      "Knowledge and understanding of information security issues in relation to the design, development and use of information systems.",
  },
  {
    code: "CSO5",
    description:
      "Design and evaluate solutions for complex computing problems, and design and evaluate systems, components, or processes that meet specified needs with appropriate consideration for public health and safety, cultural, societal, and environmental considerations.",
  },
  {
    code: "CSO6",
    description:
      "Create, select, adapt and apply appropriate techniques, resources and modern computing tools to complex computing activities, with an understanding of the limitations to accomplish a common goal.",
  },
  {
    code: "CSO7",
    description:
      "Function effectively as an individual and as a member or leader in diverse teams and in multidisciplinary settings.",
  },
  {
    code: "CSO8",
    description:
      "Communicate effectively with the computing community and with society at large about complex computing activities by being able to comprehend and write effective reports, design documentation, make effective presentations, and give and understand clear instructions.",
  },
  {
    code: "CSO9",
    description:
      "The ability to recognize the legal, social, ethical and professional issues involved in the utilization of computer technology and be guided by the adoption of appropriate professional, ethical and legal practices.",
  },
  {
    code: "CSO10",
    description:
      "Recognize the need, and have the ability, to engage in independent learning for continual development as a computing professional.",
  },
];

// Fixed Grading Distribution Table (stays the same in every manual)
export const SYLLABUS_GRADING_DISTRIBUTION = {
  terms: [
    { label: "Prelims", weight: "20%" },
    { label: "Midterms", weight: "20%" },
    { label: "Pre-finals", weight: "20%" },
    { label: "Finals", weight: "40%" },
  ],
  lectureComponents: [
    { label: "Other Requirements", weight: "10%" },
    { label: "Task Performance", weight: "40%" },
    { label: "Major Examinations", weight: "50%" },
  ],
  laboratoryComponents: [
    { label: "Laboratory Exercises, Machine Problems", weight: "100%" },
  ],
};

// Fixed 3-cell signature row labels (names come dynamically from syllabus/manual, blank if missing)
export const SYLLABUS_SIGNATURE_ROLES = [
  { key: "preparedBy", label: "Prepared by:", role: "Faculty" },
  { key: "reviewedBy", label: "Reviewed by:", role: "Program Head" },
  { key: "verifiedBy", label: "Verified by:", role: "Dean" },
];
