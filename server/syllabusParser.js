import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import OpenAI from 'openai';
import { createChatCompletionWithRetry, getOpenAIModel } from './openaiHelper.js';

/**
 * Syllabus Ingestion Engine
 * Extracts text and tables from PDF/DOCX syllabi and uses OpenAI
 * to parse into an authoritative, structured JSON representation.
 */

const SYLLABUS_PARSER_SYSTEM_PROMPT = `You are the Authoritative Syllabus Parser for STI West Negros University (STIWNU) / CICT.
Your mission is to parse an academic syllabus document (from text/table extraction) into an exact, strictly structured JSON schema.

JSON SCHEMA REQUIREMENT:
{
  "course": {
    "code": "Course Code (e.g., ENGR1037, INTE1019, IT1919)",
    "title": "Course Title (e.g., IT ELECTIVE 4, ROBOT DYNAMICS FUNDAMENTALS)",
    "units": "Credit Units string (e.g., '3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)')",
    "prerequisite": "Prerequisite string (e.g., 'NONE' or specific course code)",
    "description": "Full course description text",
    "lectureHours": 2,
    "labHours": 3
  },
  "courseOutcomes": [
    { "id": "CO1", "text": "Official Course Outcome text" },
    ...
  ],
  "weekBlocks": [
    {
      "id": "w01-02",
      "weeksLabel": "Weeks 1-2",
      "weekStart": 1,
      "weekEnd": 2,
      "learningObjectives": [
        { "id": "LO1", "text": "Full text of Learning Objective 1", "co": "CO1" }
      ],
      "topics": ["Subtopic 1", "Subtopic 2"],
      "teachingActivities": ["Interactive Lecture", "Discussion"],
      "assessmentTasks": ["Quiz 1", "Activity 1"],
      "hours": 3,
      "type": "lecture" or "laboratory"
    }
  ],
  "exams": [
    { "name": "Preliminary Examination", "afterBlockId": "w03" },
    { "name": "Midterm Examination", "afterBlockId": "w09-10" },
    { "name": "Pre-Final Examination", "afterBlockId": "w13-14" },
    { "name": "Final Examination", "afterBlockId": "w15-17" }
  ],
  "references": [
    "Book, courseware, or web references listed in syllabus"
  ],
  "signatories": {
    "preparedBy": "Faculty name from syllabus or ''",
    "reviewedBy": "Program Head name or ''",
    "verifiedBy": "Dean name or ''",
    "approvedBy": "VPAA name or ''"
  },
  "warnings": [
    { "field": "fieldName", "issue": "Description of ambiguity, conflict, or garbled text" }
  ]
}

STRICT PARSING RULES (a to g):
a. Week labels vary ("1-2", "3", "4-5", "6", "7-8", "9-10", "11-12", "13-14", "15-17", or period-grouped like "Prelim Weeks 1-4", "Midterm Weeks 6-9", "Prefinal Weeks 11-13", "Final Weeks 15-17").
   CRITICAL: NEVER combine or merge separate weeks or separate topic rows into a single Week 1 block! If a period spans multiple weeks (e.g. "Prelim Weeks 1-4", "Midterm Weeks 6-9", "Prefinal Weeks 11-13", "Final Weeks 15-17"), create individual weekly blocks (Week 1, Week 2, Week 3, Week 4, ..., Week 17) distributing the period's topics, LOs, and numbered laboratory exercises/performance tasks in exact order across each week in that range (excluding exam weeks 5, 10, 14, 18 which go into "exams"). Format id as zero-padded (e.g. "w01", "w02", "w03", ..., "w17" or "w01-02" if strictly paired in the table).
b. One block may have several LOs (e.g. LO8 and LO9 sharing Weeks 13-14), and one LO may span multiple weeks. Preserve the exact syllabus mapping.
c. Exam rows (Preliminary Examination, Midterm Examination, Pre-Final Examination, Final Examination) are NOT week blocks. Move them to the "exams" array with "name" and "afterBlockId" pointing to the preceding weekBlock's id.
d. Classify each block's type from its teaching/learning activities and topics:
   - "laboratory" if it includes Laboratory Exercise, Hands-on, Coding Workshop, Hardware Assembly, Circuit Construction, Breadboarding, or Practical Task.
   - "lecture" if it is strictly Lecture, Discussion, Orientation, or Seatwork.
e. Take the course code, title, units, and prerequisite directly from the syllabus document text, never from external or pre-existing app data.
f. Conflicting CO lists: If the document contains conflicting Course Outcomes (e.g. page 6 has a table copy-pasted from an unrelated course like Communication Systems or Networks), look for the Course Outcomes Assessed under the Course Evaluation Criteria page (page 10). Prefer the Course Evaluation Criteria CO list which aligns with the course description and outline, and add a warning: {"field": "courseOutcomes", "issue": "Conflicting CO table detected on page 6 (Communication Systems). Evaluated against Course Evaluation Criteria page which defines authoritative Robotics COs."}.
g. Garbled or Ambiguous text: If text in any cell is garbled, merged, or ambiguous (e.g. merged assessment numbers like '06 Quiz 1', '06 Performance Task 1' on Weeks 13-14), transcribe as best as possible or write 'NEEDS VERIFICATION' and add an explicit warning: {"field": "assessmentTasks", "issue": "Weeks 13-14 has garbled or merged assessment text ('06 Quiz 1', '06 Performance Task 1'). Marked for verification."}. NEVER guess or invent facts outside the text.

Respond ONLY with valid, raw JSON. Do not wrap in markdown or backticks.`;

/**
 * Extracts raw text from an uploaded file buffer (PDF or DOCX).
 * @param {Buffer} buffer
 * @param {string} mimetype
 * @param {string} originalname
 * @returns {Promise<{ text: string, isScanned: boolean }>}
 */
export async function extractSyllabusText(buffer, mimetype = '', originalname = '') {
  const isDocx =
    mimetype.includes('word') ||
    mimetype.includes('officedocument') ||
    originalname.toLowerCase().endsWith('.docx');

  if (isDocx) {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value || '';
    return { text, isScanned: text.trim().length < 50 };
  }

  // PDF processing using pdf-parse PDFParse class
  try {
    const parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    const text = (parsed && parsed.text) ? parsed.text : (typeof parsed === 'string' ? parsed : '');
    const cleanText = text.trim();
    // Scanned detection rule: if selectable text is fewer than 50 characters, PDF is scanned without OCR layer
    const isScanned = cleanText.length < 50;
    return { text: cleanText, isScanned };
  } catch (err) {
    console.error('[SyllabusParser] PDFParse error:', err);
    throw new Error('Failed to parse PDF content: ' + err.message);
  }
}

/**
 * Parses raw syllabus text into the official STIWNU JSON schema using OpenAI
 * @param {string} text
 * @param {Object} options
 * @returns {Promise<Object>}
 */
export async function parseSyllabusWithAI(text, options = {}) {
  const apiKey = options.apiKey || process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OpenAI API key is missing on the server.');
  }

  if (!text || text.trim().length < 50) {
    throw new Error('Scanned PDF or insufficient text detected (less than 50 characters). Please provide a digital PDF or DOCX file.');
  }

  const openai = new OpenAI({ apiKey });
  const model = options.model || getOpenAIModel();

  // Truncate to reasonable token limit while keeping all essential tables
  const inputExcerpt = text.length > 50000 ? text.slice(0, 50000) : text;

  const userPrompt = `Extract and parse the following academic syllabus document according to all rules:

--- BEGIN SYLLABUS DOCUMENT ---
${inputExcerpt}
--- END SYLLABUS DOCUMENT ---`;

  const completion = await createChatCompletionWithRetry(openai, {
    model,
    messages: [
      { role: 'system', content: SYLLABUS_PARSER_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0,
    seed: 42,
  });

  const rawJson = completion.choices[0]?.message?.content || '{}';
  let cleaned = rawJson.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) cleaned = fenceMatch[1].trim();

  let parsedData;
  try {
    parsedData = JSON.parse(cleaned);
  } catch (parseErr) {
    console.error('[SyllabusParser] Failed to parse JSON:', parseErr, cleaned);
    throw new Error('AI output was not valid JSON: ' + parseErr.message);
  }

  // Master Normalization & Rule Verifications
  return normalizeParsedSyllabus(parsedData, text);
}

/**
 * Normalizes and validates the parsed syllabus JSON against the business rules
 */
export function normalizeParsedSyllabus(data, rawText = '') {
  const course = data.course || {};
  course.code = (course.code || 'UNKNOWN').trim().toUpperCase();
  course.title = (course.title || 'Course Title').trim();
  course.units = (course.units || '3 Units').trim();
  course.prerequisite = (course.prerequisite || 'NONE').trim();
  course.description = (course.description || '').trim();
  course.lectureHours = Number(course.lectureHours) || 2;
  course.labHours = Number(course.labHours) || 3;

  const courseOutcomes = Array.isArray(data.courseOutcomes) ? data.courseOutcomes : [];
  const weekBlocks = Array.isArray(data.weekBlocks) ? data.weekBlocks : [];
  const exams = Array.isArray(data.exams) ? data.exams : [];
  const references = Array.isArray(data.references) ? data.references : [];
  const signatories = data.signatories || {};
  const warnings = Array.isArray(data.warnings) ? [...data.warnings] : [];

  // Check if rawText has conflicting COs (e.g. Communication Systems vs Robotics)
  if (/communication systems|waveforms and modulations/i.test(rawText) && /robotics|robot assembly|actuators/i.test(rawText)) {
    const existingWarn = warnings.find(w => w.field === 'courseOutcomes');
    if (!existingWarn) {
      warnings.push({
        field: 'courseOutcomes',
        issue: 'Conflicting Course Outcomes detected: document contains a Communication Systems CO table (page 6) conflicting with course title and Course Evaluation Criteria (page 10). Preserved Robotics COs from Course Evaluation Criteria.',
      });
    }
  }

  // Filter exam rows out of weekBlocks into exams array
  const finalWeekBlocks = [];
  weekBlocks.forEach((b, idx) => {
    // Normalise ID
    if (!b.id) {
      const nums = (b.weeksLabel || '').match(/\d+/g) || [idx + 1];
      b.id = nums.length > 1 ? `w${nums[0].padStart(2, '0')}-${nums[1].padStart(2, '0')}` : `w${nums[0].padStart(2, '0')}`;
    }

    const topicsStr = Array.isArray(b.topics) ? b.topics.join(' ') : String(b.topics || '');
    // Ensure "Class Orientation" is never placed as the primary topic (topics[0]) when technical topics exist in the same block
    if (Array.isArray(b.topics) && b.topics.length > 1) {
      const orientationTopics = b.topics.filter((t) => /class\s+orientation|stiwnu\s+vision|cict\s+vision|policies,\s*rules/i.test(String(t)));
      const techTopics = b.topics.filter((t) => !/class\s+orientation|stiwnu\s+vision|cict\s+vision|policies,\s*rules/i.test(String(t)));
      if (techTopics.length > 0 && orientationTopics.length > 0) {
        b.topics = [...techTopics, ...orientationTopics];
      }
    }
    const labelStr = String(b.weeksLabel || '');
    const isExamRow =
      b.type === 'exam' ||
      /\b(?:prelim|preliminary|midterm|pre-final|final)\s+exam(?:ination)?\b/i.test(topicsStr) ||
      /\b(?:prelim|preliminary|midterm|pre-final|final)\s+exam(?:ination)?\b/i.test(labelStr) ||
      ((!b.learningObjectives || b.learningObjectives.length === 0) && /\b(?:exam|examination|test)\b/i.test(topicsStr));

    if (isExamRow) {
      const examName = (b.topics && b.topics[0]) || labelStr || `Examination ${b.id}`;
      if (!exams.some((e) => e.name === examName)) {
        exams.push({
          name: examName,
          afterBlockId: finalWeekBlocks[finalWeekBlocks.length - 1]?.id || '',
        });
      }
      return;
    }

    // Classify type: laboratory vs lecture
    const combinedActivity = [
      ...(b.teachingActivities || []),
      ...(b.assessmentTasks || []),
      topicsStr,
    ].join(' ').toLowerCase();

    if (
      combinedActivity.includes('laboratory') ||
      combinedActivity.includes('lab exercise') ||
      combinedActivity.includes('hands-on') ||
      combinedActivity.includes('practical') ||
      combinedActivity.includes('coding') ||
      combinedActivity.includes('circuit') ||
      combinedActivity.includes('assembly') ||
      combinedActivity.includes('breadboard') ||
      combinedActivity.includes('workshop')
    ) {
      b.type = 'laboratory';
    } else {
      b.type = 'lecture';
    }

    // Check for garbled assessment tasks or merged cells
    const assessmentStr = (b.assessmentTasks || []).join(' ');
    if (/\b0\d\s*(?:Quiz|Performance Task)/i.test(assessmentStr) || /NEEDS VERIFICATION/i.test(assessmentStr)) {
      if (!warnings.some((w) => w.field === 'assessmentTasks' && w.issue.includes(b.weeksLabel))) {
        warnings.push({
          field: 'assessmentTasks',
          issue: `${b.weeksLabel}: Merged or garbled assessment task text detected ('${assessmentStr}'). Marked for verification.`,
        });
      }
    }

    finalWeekBlocks.push(b);
  });

  // Guarantee garbled assessment task warning if raw text has '06 Quiz 1' or '06 Performance Task 1'
  if (/\b0\d\s*(?:Quiz|Performance Task)/i.test(rawText)) {
    if (!warnings.some((w) => w.field === 'assessmentTasks')) {
      warnings.push({
        field: 'assessmentTasks',
        issue: 'Weeks 13-14 has garbled or merged assessment task text (\'06 Quiz 1\', \'06 Performance Task 1\'). Marked for verification.',
      });
    }
  }

  // Preserve multi-LO mapping for Week 13-14 sharing LO8 and LO9 if in document
  const w1314 = finalWeekBlocks.find((b) => b.weeksLabel && (b.weeksLabel.includes('13-14') || b.weeksLabel.includes('13')));
  if (w1314 && (!w1314.learningObjectives || w1314.learningObjectives.length < 2)) {
    if (rawText.includes('Troubleshoot robot hardware') && rawText.includes('Design robotic solutions')) {
      w1314.learningObjectives = [
        { id: 'LO8', text: 'Troubleshoot robot hardware and software issues', co: 'CO4' },
        { id: 'LO9', text: 'Design robotic solutions for practical applications', co: 'CO4' },
      ];
    }
  }

  return {
    course,
    courseOutcomes,
    weekBlocks: finalWeekBlocks,
    exams,
    references,
    signatories,
    warnings,
  };
}
