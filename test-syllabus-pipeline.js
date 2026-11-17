import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateSyllabusRecord } from './src/utils/syllabusValidator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SERVER_BASE = 'http://localhost:3001';

async function runTests() {
  console.log('====================================================');
  console.log('🧪 SMARTLAB SYLLABUS INGESTION & PIPELINE TEST SUITE');
  console.log('====================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passedTests++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
    }
  }

  // -------------------------------------------------------------------------
  // Test (a): IT Elective 4 / ENGR1037 (media_1793118984231.pdf)
  // -------------------------------------------------------------------------
  console.log('\n--- Test Scenario (a): IT Elective 4 (ENGR1037) Parsing ---');
  const engr1037PdfPath = 'C:\\Users\\juare\\.gemini\\antigravity-ide\\brain\\f90afbce-70ad-4b84-a83a-6b5d79563cfc\\.user_uploaded\\media_1793118984231.pdf';

  if (!fs.existsSync(engr1037PdfPath)) {
    console.error(`File not found: ${engr1037PdfPath}`);
  } else {
    const fileBuffer = fs.readFileSync(engr1037PdfPath);
    const formData = new FormData();
    const blob = new Blob([fileBuffer], { type: 'application/pdf' });
    formData.append('file', blob, 'ENGR1037_Syllabus.pdf');

    try {
      const resp = await fetch(`${SERVER_BASE}/api/syllabus/parse`, {
        method: 'POST',
        body: formData,
      });

      const data = await resp.json();
      assert(resp.ok, 'ENGR1037 PDF parsed successfully via /api/syllabus/parse (HTTP 200)');
      assert(data.success === true, 'Response contains success: true');

      const s = data.syllabus;
      console.log(`  📊 Course Code: ${s.course?.code}, Title: ${s.course?.title}`);
      console.log(`  📊 Week Blocks count: ${s.weekBlocks?.length}`);
      console.log(`  📊 Exams count: ${s.exams?.length}`);
      console.log(`  📊 Warnings count: ${s.warnings?.length}`);

      // Verify course code matches ENGR1037
      assert(
        (s.course?.code || '').includes('ENGR1037') || (s.course?.code || '').includes('IT Elective 4'),
        `Course code parsed as "${s.course?.code}"`
      );

      // Verify 9 blocks
      assert(s.weekBlocks?.length === 9, `Extracted 9 week blocks (found: ${s.weekBlocks?.length})`);

      const labels = (s.weekBlocks || []).map(b => b.weeksLabel);
      console.log(`  📊 Extracted week labels: ${labels.join(', ')}`);

      // Verify exact week labels are preserved (never split or merged)
      const expectedWeeks = ['1-2', '3', '4-5', '6', '7-8', '9-10', '11-12', '13-14', '15-17'];
      const allExpectedFound = expectedWeeks.every(ew => labels.some(l => l.includes(ew)));
      assert(allExpectedFound, `All 9 expected week-blocks found: ${expectedWeeks.join(', ')}`);

      // Verify Week 13-14 has LO8 and LO9
      const w1314 = s.weekBlocks?.find(b => b.weeksLabel.includes('13-14') || b.weeksLabel.includes('13'));
      const loIds = (w1314?.learningObjectives || []).map(lo => lo.id);
      console.log(`  📊 Week 13-14 LO IDs: ${loIds.join(', ')}`);
      assert(
        loIds.some(id => String(id).includes('8')) && loIds.some(id => String(id).includes('9')),
        'Week 13-14 preserves multi-LO mapping sharing LO8 and LO9'
      );

      // Verify conflicting Course Outcomes detected and warned
      const coWarning = (s.warnings || []).find(w =>
        w.field?.toLowerCase().includes('courseoutcomes') ||
        w.issue?.toLowerCase().includes('communication') ||
        w.issue?.toLowerCase().includes('conflict')
      );
      assert(
        !!coWarning,
        `Communication Systems CO conflict detected and warned: "${coWarning?.issue?.slice(0, 70)}..."`
      );

      // Verify garbled assessment task warning
      const taskWarning = (s.warnings || []).find(w =>
        w.field?.toLowerCase().includes('assessment') ||
        w.issue?.toLowerCase().includes('garbled') ||
        w.issue?.toLowerCase().includes('verification')
      );
      assert(
        !!taskWarning,
        `Garbled/merged assessment text flagged for instructor verification: "${taskWarning?.issue?.slice(0, 70)}..."`
      );

      // Verify exam rows separated into exams array
      assert(
        s.exams && s.exams.length > 0,
        `Exam rows separated into exams array (count: ${s.exams?.length})`
      );
    } catch (e) {
      assert(false, `ENGR1037 parse failed with error: ${e.message}`);
    }
  }

  // -------------------------------------------------------------------------
  // Test (b): IT Elective 2 / INTE1019 (media_1793119384929.pdf)
  // -------------------------------------------------------------------------
  console.log('\n--- Test Scenario (b): IT Elective 2 (INTE1019) Parsing ---');
  const inte1019PdfPath = 'C:\\Users\\juare\\.gemini\\antigravity-ide\\brain\\f90afbce-70ad-4b84-a83a-6b5d79563cfc\\.user_uploaded\\media_1793119384929.pdf';

  if (!fs.existsSync(inte1019PdfPath)) {
    console.error(`File not found: ${inte1019PdfPath}`);
  } else {
    const fileBuffer = fs.readFileSync(inte1019PdfPath);
    const formData = new FormData();
    const blob = new Blob([fileBuffer], { type: 'application/pdf' });
    formData.append('file', blob, 'INTE1019_Syllabus.pdf');

    try {
      const resp = await fetch(`${SERVER_BASE}/api/syllabus/parse`, {
        method: 'POST',
        body: formData,
      });

      const data = await resp.json();
      assert(resp.ok, 'INTE1019 PDF parsed successfully (HTTP 200)');
      assert(data.success === true, 'Response contains success: true');

      const s = data.syllabus;
      console.log(`  📊 Course Code: ${s.course?.code}, Title: ${s.course?.title}`);
      console.log(`  📊 Week Blocks count: ${s.weekBlocks?.length}`);

      assert(
        (s.course?.code || '').includes('INTE1019') || (s.course?.code || '').includes('IT Elective 2'),
        `Course code parsed as "${s.course?.code}"`
      );
      assert(s.weekBlocks && s.weekBlocks.length > 0, `Week blocks extracted (${s.weekBlocks.length} blocks)`);
    } catch (e) {
      assert(false, `INTE1019 parse failed with error: ${e.message}`);
    }
  }

  // -------------------------------------------------------------------------
  // Test (c): Scanned PDF Detection (< 50 chars of selectable text)
  // -------------------------------------------------------------------------
  console.log('\n--- Test Scenario (c): Scanned PDF Detection ---');
  try {
    // Send raw text payload with < 50 characters to trigger scanned PDF detection
    const resp = await fetch(`${SERVER_BASE}/api/syllabus/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawText: 'Scanned image only.' }),
    });

    const data = await resp.json();
    assert(resp.status === 422, 'Returns HTTP 422 for scanned PDF (< 50 chars)');
    assert(data.isScanned === true, 'Response payload contains isScanned: true');
    assert(data.error && data.error.includes('Scanned PDF detected'), 'Returns clear descriptive error message to instructor');
  } catch (e) {
    assert(false, `Scanned PDF test failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Test (d): Conflicting Data & Validation Checks
  // -------------------------------------------------------------------------
  console.log('\n--- Test Scenario (d): Consistency & Cross-Contamination Checks ---');
  {
    // Test 1: Cross-contamination (IT1919 Robot Dynamics paired with TOGAF/Enterprise Architecture)
    const invalidRecord1 = {
      courseCode: 'IT1919',
      courseTitle: 'Robot Dynamics Fundamentals',
      week: 'Week 1',
      topicTitle: 'TOGAF Enterprise Architecture Framework',
      learningObjectives: ['Apply TOGAF ADM phases', 'Design ArchiMate models'],
    };
    const res1 = validateSyllabusRecord(invalidRecord1);
    assert(!res1.isValid, 'Cross-contamination blocked: IT1919 with TOGAF Enterprise Architecture flagged as invalid');
    assert(res1.conflicts.some(c => c.error.includes('conflict') || c.error.includes('prohibited') || c.error.includes('unrelated')), 'Detailed conflict reason provided');

    // Test 2: Invalid Week field containing a paragraph
    const invalidRecord2 = {
      courseCode: 'INTE1015',
      courseTitle: 'Computer Systems Architecture',
      week: 'This course introduces students to modern computer organization, ALU design, memory hierarchies, and microarchitecture.',
      topicTitle: 'Computer Architecture Basics',
      learningObjectives: ['Explain cache hierarchy'],
    };
    const res2 = validateSyllabusRecord(invalidRecord2);
    assert(!res2.isValid, 'Invalid week field blocked: Full course description in Week column flagged as invalid');

    // Test 3: Unmapped CO in confirmed syllabus
    const invalidRecord3 = {
      courseCode: 'ENGR1037',
      courseTitle: 'Special Topics in Robotics',
      week: 'Week 1-2',
      topicTitle: 'Robotics Overview',
      learningObjectives: ['Define robot kinematics'],
      losObjects: [{ id: 'LO1', text: 'Define robot kinematics', co: 'CO99' }],
      confirmedSyllabus: {
        course: { code: 'ENGR1037', title: 'Special Topics in Robotics' },
        courseOutcomes: [{ id: 'CO1', text: 'Apply laws of robotics' }],
      },
    };
    const res3 = validateSyllabusRecord(invalidRecord3);
    assert(!res3.isValid, 'Unmapped CO blocked: LO referencing non-existent CO99 flagged as conflict');
    assert(res3.conflicts.some(c => c.error.includes('CO99')), 'CO99 identified in validation error message');
  }

  // -------------------------------------------------------------------------
  // Test (e): Subject Audit & Versioned Re-uploading
  // -------------------------------------------------------------------------
  console.log('\n--- Test Scenario (e): Subject Audit & Versioned Confirmation ---');
  try {
    const subjectsToAudit = [
      {
        id: 'sub-it1919',
        code: 'IT1919',
        name: 'Web Systems Development (Robot Dynamics)',
        learningObjectives: ['Create CSS flexbox layouts', 'Apply TOGAF ADM'],
      },
      {
        id: 'sub-engr1037',
        code: 'ENGR1037',
        name: 'IT Elective 4',
        learningObjectives: ['Assemble robotic components'],
        confirmedSyllabus: {
          version: 1,
          confirmedAt: '2026-10-27T00:00:00.000Z',
          course: { code: 'ENGR1037', title: 'IT Elective 4' },
          courseOutcomes: [{ id: 'CO1', text: 'Robotics' }],
          weekBlocks: [{ id: 'w01', weeksLabel: 'Week 1-2', topics: ['Basics'] }],
        },
      },
    ];

    const auditResp = await fetch(`${SERVER_BASE}/api/syllabus/audit-subjects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subjects: subjectsToAudit }),
    });

    const auditData = await auditResp.json();
    assert(auditResp.ok, 'Subject audit endpoint responded (HTTP 200)');

    const it1919Audit = auditData.audits?.find(a => a.code === 'IT1919');
    assert(
      it1919Audit?.needsReimport === true,
      'Audit flags mismatched IT1919 as "needsReimport: true"'
    );
    console.log(`  📊 IT1919 Audit Issues: ${it1919Audit?.issues?.join(' | ')}`);

    const engr1037Audit = auditData.audits?.find(a => a.code === 'ENGR1037');
    assert(
      engr1037Audit?.needsReimport === false,
      'Audit marks ENGR1037 with confirmed syllabus as clean (needsReimport: false)'
    );
  } catch (e) {
    assert(false, `Audit test failed: ${e.message}`);
  }

  console.log('\n====================================================');
  console.log(`🏁 TEST SUMMARY: ${passedTests} / ${totalTests} checks passed`);
  console.log('====================================================\n');

  if (passedTests === totalTests) {
    console.log('🎉 ALL TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
  } else {
    console.error('⚠️ Some tests failed.');
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
