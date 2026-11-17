import fs from "fs";
import {
  getAllCourses,
  getCourseByCode,
  getWeekBlock,
  checkManualUniqueness,
  detectWeekBlockFromReference,
} from "../src/constants/courseSyllabusData.js";
import { generateAlignedManualForBlock } from "../src/services/manualTemplateGenerator.js";
import { getExportFilename, formatWeekLabelForFilename } from "../src/services/labExportService.js";

console.log("=========================================================");
console.log("   SMARTLAB SYLLABUS & LAB MANUAL VERIFICATION TEST");
console.log("=========================================================\n");

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

// TEST 1: Course & Week-Blocks Validation
console.log("Test Suite 1: Course & Week-Block Integrity");
const courses = getAllCourses();
assert(courses.length === 7, `Expected exactly 7 syllabus courses, found ${courses.length}`);

const expectedCodes = ["INTE1015", "INTE1019", "INTE1027", "INTE1049", "IT1919", "ENGR1037", "INTE1051"];
for (const code of expectedCodes) {
  const c = getCourseByCode(code);
  assert(!!c, `Course [${code}] is present`);
  assert(c.weekBlocks && c.weekBlocks.length > 0, `Course [${code}] has ${c?.weekBlocks?.length} week blocks`);
}

// TEST 2: Fixed and Zero-Padded Block IDs
console.log("\nTest Suite 2: Fixed and Zero-Padded Block IDs");
const zeroPadRegex = /^w\d{2}(-\d{2})?$/;
let allBlocksPadded = true;
let anyExamsFound = false;

for (const c of courses) {
  for (const b of c.weekBlocks) {
    if (!zeroPadRegex.test(b.blockId)) {
      allBlocksPadded = false;
      console.error(`Block ID not zero-padded: ${b.blockId} in course ${c.code}`);
    }
    // Check no exams are mentioned in topics
    const topicLower = b.topic.toLowerCase();
    if (
      topicLower.includes("prelim") ||
      topicLower.includes("midterm") ||
      topicLower.includes("pre-final") ||
      topicLower.includes("final exam")
    ) {
      anyExamsFound = true;
      console.error(`Exam found in topic: "${b.topic}" in course ${c.code}`);
    }
  }
}
assert(allBlocksPadded, "All block IDs are strictly zero-padded (e.g., w01-02, w03, w06-07, w15-17)");
assert(!anyExamsFound, "Zero exam rows seeded or displayed (scope strictly lab manuals only)");

// TEST 3: Scaling & Multi-Week Partitioning & Alignment
console.log("\nTest Suite 3: Alignment, labFocus & Multi-Week Partitioning");
const inte1015 = getCourseByCode("INTE1015");
const blockW0102 = getWeekBlock("INTE1015", "w01-02");
const manualW0102 = generateAlignedManualForBlock(inte1015, blockW0102, { status: "draft" });

assert(!!manualW0102.labFocus, `Generated specific labFocus: "${manualW0102.labFocus}"`);
assert(manualW0102.preLab.length >= 3, `Pre-Lab has ${manualW0102.preLab.length} readiness questions`);

// Check multi-week parts in In-Lab
const inLabParts = new Set(manualW0102.inLab.map((t) => t.part));
assert(inLabParts.has("Part 1 (Week 1)") && inLabParts.has("Part 2 (Week 2)"), "Multi-week block split into 'Part 1 (Week 1)' and 'Part 2 (Week 2)'");

// Check alignment on all questions & tasks
let allAligned = true;
[...manualW0102.preLab, ...manualW0102.inLab, ...manualW0102.postLab].forEach((item) => {
  if (!item.subtopic || !item.co || !item.assessmentTask) {
    allAligned = false;
  }
});
assert(allAligned, "All Pre-Lab, In-Lab, and Post-Lab items store { subtopic, co, assessmentTask }");

// Check every subtopic is covered
const coveredSubtopics = new Set([
  ...manualW0102.preLab.map((q) => q.subtopic),
  ...manualW0102.inLab.map((t) => t.subtopic),
  ...manualW0102.postLab.map((q) => q.subtopic),
]);
const allSubtopicsCovered = blockW0102.subtopics.every((s) => coveredSubtopics.has(s));
assert(allSubtopicsCovered, `Every subtopic in [w01-02] is covered at least once (${coveredSubtopics.size} covered)`);

// TEST 4: 3-Week Block Scaling (9 lab hours)
console.log("\nTest Suite 4: 3-Week Block Scaling (e.g. INTE1049 w15-17 RFID, 9 lab hrs)");
const inte1049 = getCourseByCode("INTE1049");
const blockW1517 = getWeekBlock("INTE1049", "w15-17");
const manualW1517 = generateAlignedManualForBlock(inte1049, blockW1517);

assert(manualW1517.labHours === 9, "Block has 9 lab hours");
const rfidParts = new Set(manualW1517.inLab.map((t) => t.part));
assert(
  rfidParts.has("Part 1 (Week 15)") && rfidParts.has("Part 2 (Week 16)") && rfidParts.has("Part 3 (Week 17)"),
  "3-week block partitioned into Part 1 (Week 15), Part 2 (Week 16), and Part 3 (Week 17)"
);

// TEST 5: Uniqueness Comparison Algorithm
console.log("\nTest Suite 5: Uniqueness & Overlap Detection (30% threshold)");
// Comparing distinct manuals across blocks
const uniquenessDiff = checkManualUniqueness(manualW0102, [manualW1517]);
assert(uniquenessDiff.isUnique, `Distinct manuals return isUnique=true (overlap: ${(uniquenessDiff.overlapRatio * 100).toFixed(1)}%)`);

// Comparing manual against a duplicate copy
const dupManual = JSON.parse(JSON.stringify(manualW0102));
const uniquenessDup = checkManualUniqueness(dupManual, [manualW0102]);
assert(!uniquenessDup.isUnique, `Duplicate manual detected as overlapping (overlap: ${(uniquenessDup.overlapRatio * 100).toFixed(1)}%)`);
assert(uniquenessDup.overlapRatio > 0.30 || uniquenessDup.titleOverlap, "Triggers uniqueness flag when overlap > 30% or title matches");

// TEST 6: Filename and Title Formatting
console.log("\nTest Suite 6: Standardized Filename & Week Label Formatting");
const fn1 = getExportFilename({ courseCode: "INTE1015", weekLabel: "Week 6-7", extension: "pdf" });
assert(fn1 === "INTE1015_Week06-07_LabManual.pdf", `Filename for Week 6-7 is "${fn1}"`);

const fn2 = getExportFilename({ courseCode: "ENGR1037", weekLabel: "Week 15-17", extension: "docx" });
assert(fn2 === "ENGR1037_Week15-17_LabManual.docx", `Filename for Week 15-17 is "${fn2}"`);

const fn3 = getExportFilename({ courseCode: "INTE1019", weekLabel: "Week 1-2", extension: "pdf" });
assert(fn3 === "INTE1019_Week01-02_LabManual.pdf", `Filename for Week 1-2 is "${fn3}"`);

const fn4 = getExportFilename({ courseCode: "INTE1049", weekLabel: "Week 11", extension: "pdf" });
assert(fn4 === "INTE1049_Week11_LabManual.pdf", `Filename for Week 11 is "${fn4}"`);

// TEST 7: Seed.js TODO Comments & Idempotency Rules
console.log("\nTest Suite 7: Seed.js Requirements Check");
const seedCode = fs.readFileSync("./seed.js", "utf8");
assert(seedCode.includes("// TODO: INTE1027 IT Elective 3 - Programming Languages: Weeks 11-18 pending source syllabus completion"), "TODO comment for INTE1027 weeks 11-18 present in seed.js");
assert(seedCode.includes("// TODO: IT1919 Robot Dynamics Fundamentals: Weeks 15-18 pending source syllabus completion"), "TODO comment for IT1919 weeks 15-18 present in seed.js");
assert(seedCode.includes('currentData.status === "draft" || currentData.status === "published"'), "Protection rule preventing overwrite of draft/published manuals present in seed.js");

// TEST 8: Firestore Security Rules Check
console.log("\nTest Suite 8: Firestore Security Rules Check");
const rulesContent = fs.readFileSync("./firestore.rules", "utf8");
assert(rulesContent.includes("match /courses/{code}"), "Security rule for /courses/{code} present");
assert(rulesContent.includes("match /weekBlocks/{blockId}"), "Security rule for /weekBlocks/{blockId} present");
assert(rulesContent.includes("match /labManual/{manualDoc}"), "Security rule for /labManual/{manualDoc} present");
assert(rulesContent.includes("resource.data.status == 'published'"), "Student access restricted to published manuals only in security rules");

// TEST 9: Week-Block Selector & Single-Topic Exception
console.log("\nTest Suite 9: Week-Block Selector & Single-Topic Auto-Detection");
const inte1015Blocks = getCourseByCode("INTE1015").weekBlocks;
const inte1027Blocks = getCourseByCode("INTE1027").weekBlocks;

// 1. Course weekBlocks count equals Course Content table
assert(inte1015Blocks.length === 8, `INTE1015 has exactly 8 weekBlocks (found ${inte1015Blocks.length}), never generic 1..18`);
assert(inte1027Blocks.length === 5, `INTE1027 has exactly 5 weekBlocks (found ${inte1027Blocks.length}), never generic 1..18`);

// 2. Options labels formatted strictly as "Week X-Y - Topic Title"
const formattedLabels = inte1015Blocks.map(b => `${b.weekLabel} - ${b.topic}`);
assert(formattedLabels[0].startsWith("Week 1-2 - "), `Block 1 labeled "${formattedLabels[0]}"`);
assert(formattedLabels[3].startsWith("Week 8-9 - "), `Block 4 labeled "${formattedLabels[3]}"`);
assert(formattedLabels[4].startsWith("Week 11 - "), `Block 5 labeled "${formattedLabels[4]}"`);

// 3. Single-topic reference file detection
const match1 = detectWeekBlockFromReference(
  inte1015Blocks,
  "INTE1015_Week08-09_Memory_Hierarchy.pdf",
  "Semiconductor Memory, RAM & ROM, Memory Hierarchy, Memory Partitioning"
);
assert(!!match1 && match1.block && match1.block.blockId === "w08-09", `Single-topic reference file detected and bound to w08-09 (${match1?.block?.weekLabel} - ${match1?.block?.topic})`);

const match2 = detectWeekBlockFromReference(
  inte1015Blocks,
  "Lab_Computer_Bus_Transmission.docx",
  "Methods of Data Transmission, Bus Communications Protocols, Bus Arbitration, Motherboard Chipset"
);
assert(!!match2 && match2.block && match2.block.blockId === "w11", `Bus reference text detected and bound to w11 (${match2?.block?.weekLabel} - ${match2?.block?.topic})`);

// 4. Multi-topic reference file does NOT auto-bind to a single block
const multiTopicMatch = detectWeekBlockFromReference(
  inte1015Blocks,
  "Comprehensive_Final_Course_Notes.pdf",
  "Architecture Basics, Data Formats, Hardware Architecture, Memory, Computer Bus, I/O Architecture, Computer Storage"
);
assert(!multiTopicMatch || multiTopicMatch.isMultiTopic || !multiTopicMatch.block, "Multi-topic reference file detected as multi-topic (shows selector as normal)");

// 5. Preselect if course has only 1 block
const singleBlockTest = [{ blockId: "w01", weekLabel: "Week 1", topic: "Intro", subtopics: ["Basics"] }];
const singleMatch = detectWeekBlockFromReference(singleBlockTest, "anything.txt", "content");
assert(singleMatch?.block?.blockId === "w01", "Preselects automatically when course has only 1 block");

console.log("\n=========================================================");
console.log(`RESULTS: ${passedTests} of ${totalTests} tests passed.`);
console.log("=========================================================");

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
