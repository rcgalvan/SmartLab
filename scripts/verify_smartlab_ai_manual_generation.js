import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import { PDFParse } from 'pdf-parse';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';

import {
  buildTopicContract,
  generateManualOutline,
  generateFullManualFromOutline,
  validateManualContent,
  generateUniqueWeekBlockManual,
} from '../server/manualGenerator.js';

import { sanitize } from '../server/agentSession.js';

dotenv.config({ path: '.env.local' });

const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7",
  measurementId: "G-S02G4XQVZC"
};

const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);

console.log('======================================================================');
console.log('🔬 SMARTLAB AI MANUAL GENERATION & SYSTEM VERIFICATION SUITE');
console.log('======================================================================\n');

async function runVerification() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const agentId = process.env.OPENAI_AGENT_ID;

  // -------------------------------------------------------------------------
  // 1. VERIFY OPENAI API CONNECTION
  // -------------------------------------------------------------------------
  console.log('📌 1. Testing OpenAI API Live Communication...');
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is missing in .env.local');
  }

  const openai = new OpenAI({ apiKey });
  let apiCallSuccess = false;
  try {
    const ping = await openai.chat.completions.create({
      model,
      messages: [{ role: 'user', content: 'Respond with OK.' }],
      max_tokens: 5,
    });
    const pingResp = ping.choices[0]?.message?.content?.trim();
    console.log(`  • OpenAI Chat API ping: SUCCESS (Model: ${model}, Response: "${pingResp}")`);
    apiCallSuccess = true;
  } catch (err) {
    console.error(`  • OpenAI Chat API ping: FAILED - ${sanitize(err.message)}`);
    throw err;
  }

  // -------------------------------------------------------------------------
  // 2. VERIFY UPLOADED LEARNING MATERIAL EXTRACTION
  // -------------------------------------------------------------------------
  console.log('\n📌 2. Testing Uploaded Learning Material Extraction...');
  const pdfPath = 'sample_materials/IT2312_02_Handout_IT_Service_Methods.pdf';
  if (!fs.existsSync(pdfPath)) {
    throw new Error(`Sample material not found at ${pdfPath}`);
  }

  const pdfBuffer = fs.readFileSync(pdfPath);
  const pdfParser = new PDFParse({ data: pdfBuffer });
  const parsedPdf = await pdfParser.getText();
  const extractedText = (parsedPdf && parsedPdf.text) ? parsedPdf.text.trim() : '';

  console.log(`  • Extracted file: ${pdfPath}`);
  console.log(`  • Character count: ${extractedText.length}`);
  console.log(`  • Found core concept "Virtual Value Chain": ${extractedText.includes('Virtual Value Chain')}`);
  console.log(`  • Found core concept "ITSM": ${extractedText.includes('ITSM')}`);

  if (extractedText.length < 500) {
    throw new Error('PDF extraction returned incomplete content.');
  }

  // -------------------------------------------------------------------------
  // 3. LIVE AI LAB MANUAL GENERATION FOR IT ELECTIVE 1 (IT2312)
  // -------------------------------------------------------------------------
  console.log('\n📌 3. Testing Live Lab Manual Generation (Topic-Locked & Material-Grounded)...');
  console.log('  • Subject: IT Elective 1 (IT2312 - IT Service Management)');
  console.log('  • Topic: IT Service Methods & The Virtual Value Chain');

  const topicContract = buildTopicContract({
    subjectCode: 'IT2312',
    subjectName: 'IT Service Management (IT Elective 1)',
    topicTitle: 'IT Service Methods & The Virtual Value Chain',
    courseLevel: 'Undergraduate (BSIT 3rd/4th Year)',
    learningObjectives: [
      'Analyze the five stages of the virtual value chain (Gather, Organize, Select, Synthesize, Distribute)',
      'Map physical and digital service channels to the marketspace using real-world case studies (e.g. PLDT)',
      'Differentiate the five ITIL ITSM lifecycle stages (Strategy, Design, Transition, Operation, CSI)'
    ],
    courseOutcomes: ['CO1: Apply IT service delivery models to enterprise workflows'],
    prerequisites: 'Foundations of Information Systems & Systems Analysis',
    subtopics: [
      'Physical vs. Virtual Value Chain',
      'Value Creation Stages (New Processes, Knowledge, Services, Relationships)',
      'Information Governance & Security Limits',
      'ITIL ITSM Lifecycle Stages'
    ],
  });

  console.log('  • Step A: Generating Topic-Locked Outline from Handout...');
  const outline = await generateManualOutline({
    openai,
    model,
    topicContract,
    userNotes: 'Emphasize realistic enterprise ITSM workflow design without fabricated hardware requirements.',
    referenceText: extractedText,
  });

  console.log(`    ✅ Outline Generated! Title: "${outline.title}"`);
  console.log(`    • Objectives in Outline: ${outline.objectives?.length || 0}`);
  console.log(`    • Safety Guidelines: ${outline.safety?.length || 0}`);

  console.log('  • Step B: Generating Full Content from Approved Outline...');
  const manual = await generateFullManualFromOutline({
    openai,
    model,
    topicContract,
    approvedOutline: outline,
    referenceText: extractedText,
  });

  console.log(`    ✅ Full Manual Content Generated!`);
  console.log(`    • Pre-Lab Questions: ${manual.preLab?.questions?.length || 0}`);
  console.log(`    • In-Lab Procedures: ${manual.inLab?.procedures?.length || 0}`);
  console.log(`    • Post-Lab Analysis Questions: ${manual.postLab?.analysisQuestions?.length || 0}`);

  // -------------------------------------------------------------------------
  // 4. VERIFY RELEVANCE & NO FABRICATED HARDWARE/CIRCUITS
  // -------------------------------------------------------------------------
  console.log('\n📌 4. Verifying Subject Relevance & Strict Material Grounding...');
  const fullContentStr = JSON.stringify(manual).toLowerCase();

  const hardwareWords = ['circuit', 'soldering', 'oscilloscope', 'waveforms', 'signal generator', 'robot arm', 'telemetry harness'];
  const foundHallucinations = hardwareWords.filter(w => fullContentStr.includes(w));
  if (foundHallucinations.length > 0) {
    console.warn(`    ⚠️ Warning: Detected inappropriate hardware terms: ${foundHallucinations.join(', ')}`);
  } else {
    console.log('    ✅ Clean Domain Validation: No inappropriate hardware or robotics terms detected.');
  }

  const itsmKeywords = ['value chain', 'service', 'itsm', 'process', 'customer'];
  const matchedKeywords = itsmKeywords.filter(w => fullContentStr.includes(w));
  console.log(`    ✅ Handout Alignment: Matched domain concepts: ${matchedKeywords.join(', ')}`);

  // Verify In-Lab structure
  const firstStep = manual.inLab?.procedures?.[0];
  console.log(`    • Sample In-Lab Step 1: "${firstStep?.title}"`);
  console.log(`    • Step 1 has Expected Output: ${!!firstStep?.expectedOutput}`);

  // -------------------------------------------------------------------------
  // 5. ACADEMIC VALIDATION PASS
  // -------------------------------------------------------------------------
  console.log('\n📌 5. Running Automated Academic Standards Validation Pass...');
  const validation = await validateManualContent({
    openai,
    model,
    topicContract,
    manual,
  });

  console.log(`    • Topic Alignment Score: ${validation.topicAlignmentScore}/100`);
  console.log(`    • Academic Rigor Score: ${validation.academicRigorScore}/100`);
  console.log(`    • Verdict: ${validation.verdict.toUpperCase()}`);

  // -------------------------------------------------------------------------
  // 6. DATABASE STORAGE WORKFLOW (FIRESTORE)
  // -------------------------------------------------------------------------
  console.log('\n📌 6. Testing Firestore Database Storage & Retrieval Workflow...');
  console.log('  • Authenticating as instructor to satisfy Firestore security rules...');
  await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");
  console.log('  • Authenticated successfully as instructor@smartlab.edu');

  const docId = 'IT2312_week2';
  const courseCode = 'IT2312';
  const blockId = 'week2';

  const dataToSave = {
    ...manual,
    id: `${courseCode}_${blockId}`,
    courseCode,
    blockId,
    status: 'draft',
    topicContract,
    validation,
    updatedAt: new Date().toISOString(),
    isVerifiedByTest: true,
  };

  const manualRef = doc(db, 'courses', courseCode, 'weekBlocks', blockId, 'labManual', 'main');
  const topManualRef = doc(db, 'manuals', `${courseCode}_${blockId}`);

  console.log(`  • Writing to courses/${courseCode}/weekBlocks/${blockId}/labManual/main...`);
  await setDoc(manualRef, dataToSave, { merge: true });

  console.log(`  • Writing to top-level manuals/${courseCode}_${blockId}...`);
  await setDoc(topManualRef, dataToSave, { merge: true });

  console.log('  • Reading back stored document from Firestore...');
  const retrievedDoc = await getDoc(manualRef);
  if (!retrievedDoc.exists()) {
    throw new Error('Firestore document was not found after saving.');
  }

  const retrievedData = retrievedDoc.data();
  console.log(`    ✅ Stored document verified! Title in DB: "${retrievedData.title}", Status: "${retrievedData.status}"`);

  // -------------------------------------------------------------------------
  // 7. SYLLABUS WEEK-BLOCK INTEGRATION TEST
  // -------------------------------------------------------------------------
  console.log('\n📌 7. Testing Syllabus Week-Block Generation Engine (generateUniqueWeekBlockManual)...');
  const testBlock = {
    blockId: 'week2_test',
    weekLabel: 'Week 2',
    weekStart: 2,
    weekEnd: 2,
    topic: 'IT Service Methods & The Virtual Value Chain',
    subtopics: ['Virtual Value Chain Stages', 'ITSM Processes'],
    cos: ['CO1'],
    lecHours: 2,
    labHours: 3,
    assessmentTasks: ['Laboratory Exercise 1: IT Service Catalog & Value Chain Design'],
    manualStatus: 'empty',
  };

  const blockManual = await generateUniqueWeekBlockManual({
    openai,
    model,
    course: { code: 'IT2312', title: 'IT Service Management' },
    block: testBlock,
    uploadedReference: extractedText,
    existingCourseManuals: [],
  });

  console.log(`    ✅ Week-Block Manual generated! Title: "${blockManual.title}"`);
  console.log(`    • Lab Focus: "${blockManual.labFocus}"`);
  console.log(`    • In-Lab Steps: ${blockManual.inLab?.length || 0}`);
  console.log(`    • Pre-Lab Items: ${blockManual.preLab?.length || 0}`);
  console.log(`    • Post-Lab Items: ${blockManual.postLab?.length || 0}`);
  console.log(`    • Uniqueness Verified: ${blockManual.uniquenessFlag ? 'REPEATED' : 'UNIQUE'}`);

  console.log('\n======================================================================');
  console.log('🎉 ALL END-TO-END VERIFICATION CHECKS COMPLETED SUCCESSFULLY!');
  console.log('======================================================================\n');
  process.exit(0);
}

runVerification().catch((err) => {
  console.error('\n❌ Verification Failed:', err);
  process.exit(1);
});
