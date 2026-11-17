import { exportLabToPdf, exportLabToDocx, getExportFilename } from '../src/services/labExportService.js';
import { OFFICIAL_SIGNATORIES } from '../src/constants/syllabusConfig.js';
import fs from 'fs';
import { Packer } from 'docx';

const mockSubject = {
  id: "sub-1",
  code: "IT2312",
  name: "IT Service Management"
};

const mockTopic = {
  id: "top-1",
  title: "Incident Prioritization and Service Level Management",
  header: {
    courseCode: "IT2312",
    courseTitle: "IT Service Management",
    credit: "2 units lec, 1 unit lab",
    prerequisite: "None"
  },
  labMeta: {
    assessmentTask: "01 Laboratory Exercise 1",
    week: "1-2",
    labHours: 3,
    topic: "Incident Prioritization and Service Level Management",
    subtopics: ["Service Desk Lifecycle", "Incident Classification", "SLA Calculations"],
    teachingActivity: "Lecture-Demonstration and Hands-on Simulation",
    learningObjectives: [
      { objective: "Understand incident impact, urgency, and priority classification", bloomLevel: "Understanding", co: "CO1" },
      { objective: "Implement service desk escalation procedures and SLA metrics", bloomLevel: "Applying", co: "CO2" },
      { objective: "Evaluate Mean Time to Resolve (MTTR) and service breach patterns", bloomLevel: "Evaluating", co: "CO3" }
    ]
  }
};

const mockQuestions = {
  prelab: [
    {
      id: "pre-1",
      question: "Which component of ITIL defines the stages of Service Strategy through CSI?",
      type: "multiple_choice",
      options: {
        a: "Service Lifecycle",
        b: "Network Topology",
        c: "Agile Sprint",
        d: "All of the above"
      },
      answer: "a",
      co: "CO1",
      points: 5
    }
  ],
  inlab: [
    {
      id: "in-1",
      step: 1,
      task: "Configure incident priority matrix based on Impact (High/Med/Low) and Urgency (High/Normal).",
      expectedOutput: "Completed priority routing table with assigned P1, P2, and P3 classifications.",
      answer: "Priority matrix configured according to standard SLA targets.",
      co: "CO2",
      points: 10
    }
  ],
  postlab: [
    {
      id: "post-1",
      question: "Discuss the root causes leading to service level agreement breaches during peak load.",
      type: "essay",
      answer: "Inadequate staff capacity, inaccurate incident routing, and delay in escalation response.",
      co: "CO3",
      points: 10
    }
  ]
};

async function testExport() {
  console.log("Testing export filename generation...");
  const fn1 = getExportFilename({ courseCode: "IT2312", assessmentTask: "01 Laboratory Exercise 1", section: "Complete", isInstructorCopy: true, extension: "docx" });
  console.log("Filename 1:", fn1);
  const fn2 = getExportFilename({ courseCode: "IT2312", assessmentTask: "01 Laboratory Exercise 1", section: "PreLab", isInstructorCopy: false, extension: "pdf" });
  console.log("Filename 2:", fn2);

  console.log("\nTesting PDF export...");
  const pdfDoc = exportLabToPdf({
    topic: mockTopic,
    subject: mockSubject,
    questions: mockQuestions,
    section: "complete",
    isInstructorCopy: true,
    includeVisionMission: true
  });
  console.log("✅ PDF generated successfully.");

  console.log("\nTesting DOCX export...");
  const docxDoc = await exportLabToDocx({
    topic: mockTopic,
    subject: mockSubject,
    questions: mockQuestions,
    section: "complete",
    isInstructorCopy: true,
    includeVisionMission: true
  });
  console.log("✅ DOCX generated successfully.");
}

testExport().catch(console.error);
