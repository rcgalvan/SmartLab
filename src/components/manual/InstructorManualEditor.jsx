import { useState, useEffect, useRef } from "react";
import "./manualStyles.css";
import { saveLabManual, publishLabManual, unpublishLabManual } from "../../services/courseWeekBlocksService";
import {
  exportInstructorManualDocx,
  exportStudentManualDocx,
  exportBothManualVersionsDocx,
  exportInstructorManualPdf,
  exportStudentManualPdf,
} from "../../services/labExportService";
import { buildProgressiveInLabTasks } from "../../services/manualTemplateGenerator";
import LabSheetHeader from "../LabSheetHeader";
import GradingRubricCard from "../GradingRubricCard";
import STILabManualHeader from "../common/STILabManualHeader";
import OfficialLabManualTableDoc from "./OfficialLabManualTableDoc";

const DEFAULT_STEPS = [
  {
    t: "Task 1: Workspace & Toolchain Configuration",
    task: "Task 1: Workspace & Toolchain Configuration",
    i: "Step 1: Verify that required compiler/interpreter/modeling software versions are installed and accessible on the workstation PATH.\nStep 2: Create the designated project directory structure under 'C:/SmartLab/' with dedicated subfolders for source, test fixtures, and documentation.\nStep 3: Initialize configuration/manifest files and execute an initial toolchain diagnostics check to confirm environment readiness.\n[CHECKPOINT]: Terminal/tool dashboard displays successful diagnostic verification with zero configuration errors.",
    instruction: "Step 1: Verify that required compiler/interpreter/modeling software versions are installed and accessible on the workstation PATH.\nStep 2: Create the designated project directory structure under 'C:/SmartLab/' with dedicated subfolders for source, test fixtures, and documentation.\nStep 3: Initialize configuration/manifest files and execute an initial toolchain diagnostics check to confirm environment readiness.\n[CHECKPOINT]: Terminal/tool dashboard displays successful diagnostic verification with zero configuration errors.",
    g: "Verified project workspace initialized with operational toolchain diagnostics and clean directory structure.",
    expectedOutput: "Verified project workspace initialized with operational toolchain diagnostics and clean directory structure.",
    v: "• Workstation toolchain verified on system PATH\n• Project directory structure created according to course specifications\n• Initial diagnostics test passes without errors",
    verificationCriteria: "• Workstation toolchain verified on system PATH\n• Project directory structure created according to course specifications\n• Initial diagnostics test passes without errors",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Task 2: Core Specification & Implementation",
    task: "Task 2: Core Specification & Implementation",
    i: "Step 1: Analyze formal syntax, data models, or architectural requirements for the laboratory exercise.\nStep 2: Construct foundational source code, grammar rules, or architectural entities adhering to standard conventions.\nStep 3: Implement internal data validation and mapping logic linking the core elements.\n[CHECKPOINT]: Core module compiles/renders cleanly without syntax violations or structural defects.",
    instruction: "Step 1: Analyze formal syntax, data models, or architectural requirements for the laboratory exercise.\nStep 2: Construct foundational source code, grammar rules, or architectural entities adhering to standard conventions.\nStep 3: Implement internal data validation and mapping logic linking the core elements.\n[CHECKPOINT]: Core module compiles/renders cleanly without syntax violations or structural defects.",
    g: "Functional core implementation passing syntax verification and baseline checks.",
    expectedOutput: "Functional core implementation passing syntax verification and baseline checks.",
    v: "• Core logic/model strictly conforms to technical specification\n• Source code/model compiles or parses with zero syntax errors\n• Structural relationships and data types correctly bound",
    verificationCriteria: "• Core logic/model strictly conforms to technical specification\n• Source code/model compiles or parses with zero syntax errors\n• Structural relationships and data types correctly bound",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Task 3: Operational Analysis & Comparative Benchmarking",
    task: "Task 3: Operational Analysis & Comparative Benchmarking",
    i: "Step 1: Develop operational test cases and driver routines exercising required functional operations.\nStep 2: Execute the test scenarios and observe runtime execution paths, state transitions, or abstract syntax tree generation.\nStep 3: Tabulate analytical measurements, behavioral differences, and paradigm trade-offs in the laboratory log.\n[CHECKPOINT]: Runtime execution logs confirm correct state flow and analytical results table is fully populated.",
    instruction: "Step 1: Develop operational test cases and driver routines exercising required functional operations.\nStep 2: Execute the test scenarios and observe runtime execution paths, state transitions, or abstract syntax tree generation.\nStep 3: Tabulate analytical measurements, behavioral differences, and paradigm trade-offs in the laboratory log.\n[CHECKPOINT]: Runtime execution logs confirm correct state flow and analytical results table is fully populated.",
    g: "Verified execution logs, populated evaluation matrix, and analytical findings.",
    expectedOutput: "Verified execution logs, populated evaluation matrix, and analytical findings.",
    v: "• Execution routines successfully process valid inputs\n• Analytical metrics and observations accurately recorded\n• Comparative findings reflect sound technical analysis",
    verificationCriteria: "• Execution routines successfully process valid inputs\n• Analytical metrics and observations accurately recorded\n• Comparative findings reflect sound technical analysis",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Task 4: Error Handling, Boundary Testing & Fault Injection",
    task: "Task 4: Error Handling, Boundary Testing & Fault Injection",
    i: "Step 1: Formulate negative test vectors containing malformed syntax, boundary overflow conditions, or invalid configuration parameters.\nStep 2: Execute the fault injection suite and monitor system response, panic recovery, or exception trap handling.\nStep 3: Verify that diagnostics produce clear, meaningful error messages and prevent system crash or memory corruption.\n[CHECKPOINT]: All fault conditions are gracefully trapped with accurate line/type diagnostic reporting.",
    instruction: "Step 1: Formulate negative test vectors containing malformed syntax, boundary overflow conditions, or invalid configuration parameters.\nStep 2: Execute the fault injection suite and monitor system response, panic recovery, or exception trap handling.\nStep 3: Verify that diagnostics produce clear, meaningful error messages and prevent system crash or memory corruption.\n[CHECKPOINT]: All fault conditions are gracefully trapped with accurate line/type diagnostic reporting.",
    g: "Error diagnostic trace verifying robust exception handling across all boundary conditions.",
    expectedOutput: "Error diagnostic trace verifying robust exception handling across all boundary conditions.",
    v: "• Negative test inputs trigger proper diagnostic reporting\n• System recovers gracefully without unhandled crashes\n• Error logs document expected failure states accurately",
    verificationCriteria: "• Negative test inputs trigger proper diagnostic reporting\n• System recovers gracefully without unhandled crashes\n• Error logs document expected failure states accurately",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
  {
    t: "Task 5: Deliverable Compilation, Quality Self-Check & Portal Submission",
    task: "Task 5: Deliverable Compilation, Quality Self-Check & Portal Submission",
    i: "Step 1: Consolidate verified source code, execution transcripts, analytical tables, and visual models into the final laboratory deliverable.\nStep 2: Execute student self-check checklist verifying all requirements and naming conventions are satisfied.\nStep 3: Export formatted deliverable and submit via SmartLab portal.\n[CHECKPOINT]: Deliverable file exported successfully, confirmed under 10MB, and verified readable.\n\n[SELF-CHECK CHECKLIST]:\n• Checked: All required laboratory tasks (Tasks 1 through 4) completed with documented evidence.\n• Checked: Deliverable naming format adheres strictly to course submission standards.\n• Checked: Student verification confirmation completed prior to submission.",
    instruction: "Step 1: Consolidate verified source code, execution transcripts, analytical tables, and visual models into the final laboratory deliverable.\nStep 2: Execute student self-check checklist verifying all requirements and naming conventions are satisfied.\nStep 3: Export formatted deliverable and submit via SmartLab portal.\n[CHECKPOINT]: Deliverable file exported successfully, confirmed under 10MB, and verified readable.\n\n[SELF-CHECK CHECKLIST]:\n• Checked: All required laboratory tasks (Tasks 1 through 4) completed with documented evidence.\n• Checked: Deliverable naming format adheres strictly to course submission standards.\n• Checked: Student verification confirmation completed prior to submission.",
    g: "Submitted final deliverable containing complete verified outputs ready for evaluation.",
    expectedOutput: "Submitted final deliverable containing complete verified outputs ready for evaluation.",
    v: "• Complete laboratory deliverable exported in designated PDF format\n• Filename adheres strictly to required naming convention\n• All self-check checklist items confirmed by student\n• Uploaded to SmartLab assessment portal",
    verificationCriteria: "• Complete laboratory deliverable exported in designated PDF format\n• Filename adheres strictly to required naming convention\n• All self-check checklist items confirmed by student\n• Uploaded to SmartLab assessment portal",
    a: "",
    instructorNotes: "",
    part: "Part 1 (Week 1)",
    type: "Hands-on Exercise",
    activityType: "Hands-on Exercise",
    pts: 10,
    points: 10,
  },
];

function gr(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}

function cleanStepTitle(rawTitle, idx) {
  if (!rawTitle) return `Task ${idx + 1}: Core Procedure`;
  let t = String(rawTitle).trim();
  // Strip redundant parenthetical repetition
  t = t.replace(/\s*\([^)]*(?:benchmark|criteria|investigation|tracing|architecture|evaluation|paradigm)[^)]*\)/gi, "");
  // Clean redundant nested prefixes
  t = t.replace(/^Part\s*\d+\s*(?:\([^)]+\))?\s*(?:Task\s*\d+\s*)?:\s*/gi, "");
  t = t.replace(/^Step\s*\d+(?:\.\d+)?\s*[-:]\s*/gi, "");
  t = t.replace(/^Task\s*\d+\s*[-:]\s*/gi, "");
  t = t.replace(/Execute hands-on investigation of\s*/gi, "Investigation of ");
  t = t.replace(/Hands-on investigation of\s*/gi, "Investigation of ");
  t = t.replace(/[:\-]\s*$/, "").trim();
  if (!t) return `Task ${idx + 1}: Core Procedure`;
  return `Task ${idx + 1}: ${t}`;
}

function cleanStepInstruction(rawInst, subtopic, stepNum, totalSteps = 5, courseCode = "", topic = "") {
  let inst = String(rawInst || "").trim();
  const isRedundant =
    inst.includes("Configure test harness and parameters") ||
    inst.includes("Carry out physical or software actions") ||
    inst.includes("signal waveforms") ||
    inst.includes("milestone telemetry") ||
    inst.includes("Write context-free production rules in BNF/EBNF for") ||
    inst.includes("Implement and evaluate") ||
    !inst;

  if (isRedundant) {
    if (stepNum === 1) {
      return `Step 1: Verify required software toolchain, compilers, or modeling utilities on system PATH.\nStep 2: Initialize project directory 'C:/SmartLab/${courseCode || "INTE"}/' with required starter assets.\nStep 3: Run environment diagnostics test to verify operational readiness.\n[CHECKPOINT]: Diagnostics report clean status with zero missing dependencies.`;
    }
    if (stepNum === 2) {
      return `Step 1: Analyze formal syntax, data models, or architectural requirements for '${subtopic || topic}'.\nStep 2: Construct foundational source code, grammar rules, or architectural entities adhering to standard conventions.\nStep 3: Implement internal data validation and mapping logic linking the core elements.\n[CHECKPOINT]: Core module compiles/renders cleanly without syntax violations or structural defects.`;
    }
    if (stepNum === 3) {
      return `Step 1: Develop operational test cases and driver routines exercising '${subtopic || topic}'.\nStep 2: Execute the test scenarios and observe runtime execution paths, state transitions, or abstract syntax tree generation.\nStep 3: Tabulate analytical measurements, behavioral differences, and paradigm trade-offs in the laboratory log.\n[CHECKPOINT]: Runtime execution logs confirm correct state flow and analytical results table is fully populated.`;
    }
    if (stepNum === 4 || (stepNum < totalSteps && stepNum >= 4)) {
      return `Step 1: Formulate negative test vectors containing malformed syntax, boundary overflow conditions, or invalid configuration parameters for '${subtopic || topic}'.\nStep 2: Execute the fault injection suite and monitor system response, panic recovery, or exception trap handling.\nStep 3: Verify that diagnostics produce clear, meaningful error messages and prevent system crash or memory corruption.\n[CHECKPOINT]: All fault conditions are gracefully trapped with accurate line/type diagnostic reporting.`;
    }
    return `Step 1: Consolidate verified source code, execution transcripts, analytical tables, and visual models into the final laboratory deliverable.\nStep 2: Execute student self-check checklist verifying all requirements and naming conventions are satisfied.\nStep 3: Export formatted deliverable and submit via SmartLab portal.\n[CHECKPOINT]: Deliverable file exported successfully, confirmed under 10MB, and verified readable.\n\n[SELF-CHECK CHECKLIST]:\n• Checked: All required laboratory tasks completed with documented evidence.\n• Checked: Deliverable naming format adheres strictly to course submission standards.\n• Checked: Student verification confirmation completed prior to submission.`;
  }
  return inst;
}

function cleanExpectedOutput(rawOutput, subtopic, stepNum) {
  let out = String(rawOutput || "").trim();
  if (!out || out.includes("showing compliant operation of") || out.includes("zero configuration faults") || out.includes("matching specifications")) {
    if (stepNum === 1) return "Verified project workspace initialized with operational toolchain diagnostics.";
    if (stepNum === 2) return `Functional core implementation of ${subtopic || "core module"} passing baseline checks.`;
    if (stepNum === 3) return `Verified execution logs, populated evaluation matrix, or AST for ${subtopic || "the task"}.`;
    if (stepNum === 4) return "Error diagnostic trace verifying robust exception handling across all boundary conditions.";
    return "Submitted final laboratory deliverable containing complete verified outputs ready for evaluation.";
  }
  return out;
}

function cleanCriteria(rawCriteria, subtopic, stepNum) {
  let crit = String(rawCriteria || "").trim();
  if (!crit || crit.includes("Practical implementation completed for this procedure")) {
    if (stepNum === 1) return "• Toolchain verified on system PATH\n• Workspace directory tree properly structured\n• Baseline diagnostics pass with zero errors";
    if (stepNum === 2) return `• Core logic/model strictly conforms to technical specification\n• Implementation compiles or renders with zero syntax errors\n• Structural relationships and data types correctly bound`;
    if (stepNum === 3) return "• Execution routines successfully process valid inputs\n• Analytical metrics and observations accurately recorded\n• Comparative findings reflect sound technical analysis";
    if (stepNum === 4) return "• Negative test inputs trigger proper diagnostic reporting\n• System recovers gracefully without unhandled crashes\n• Error logs document expected failure states accurately";
    return "• Complete laboratory deliverable exported in designated PDF format\n• Filename adheres strictly to required naming convention\n• All self-check checklist items confirmed by student";
  }
  return crit;
}

export default function InstructorManualEditor({
  manual: initialManual,
  activeCourse,
  block: initialBlock,
  onClose,
  onRegenerate,
}) {
  const [manual, setManual] = useState(initialManual);
  const blk = manual._block || initialBlock;

  const normalizeInitialSteps = (sourceManual = manual) => {
    const raw = sourceManual?.inLab;
    const courseCode = activeCourse?.code || sourceManual?.courseCode || blk?.courseCode || "";
    const topic = blk?.topic || sourceManual?.topic || "";
    const subtopics = blk?.subtopics || sourceManual?.subtopics || [];
    const blockId = blk?.id || blk?.blockId || sourceManual?.blockId || "block";

    // Detect if raw steps are empty OR if they suffer from the redundant copy-paste pattern
    const isRedundantSet = (() => {
      if (!Array.isArray(raw) || raw.length === 0) return true;
      if (raw.length > 1) {
        const inst0 = String(raw[0]?.i || raw[0]?.instruction || "").trim();
        const inst1 = String(raw[1]?.i || raw[1]?.instruction || "").trim();
        if (inst0 && inst0 === inst1) return true;
      }
      return raw.some((s) => {
        const text = String(s.i || s.instruction || "");
        return (
          text.includes("Write context-free production rules in BNF/EBNF for") ||
          text.includes("Implement and evaluate") ||
          text.includes("Configure test harness and parameters") ||
          text.includes("signal waveforms")
        );
      });
    })();

    if (isRedundantSet) {
      const progressiveTasks = buildProgressiveInLabTasks({
        courseCode,
        blockId,
        topic,
        subtopics,
        cos: blk?.cos || sourceManual?.cos || ["CO1", "CO2", "CO3"],
        primaryAssessmentTask: blk?.assessmentTasks?.[0] || sourceManual?.assessmentTask || "Laboratory Exercise",
        weekList: blk?.weekList || [1],
        numWeeks: blk?.numWeeks || 1,
      });
      return progressiveTasks.map((s, idx) => ({
        id: s.id || idx + 1,
        t: s.task || s.t,
        task: s.task || s.t,
        i: s.instruction || s.i,
        instruction: s.instruction || s.i,
        g: s.expectedOutput || s.g,
        expectedOutput: s.expectedOutput || s.g,
        v: s.verificationCriteria || s.v,
        verificationCriteria: s.verificationCriteria || s.v,
        a: s.instructorNotes || s.a || "",
        instructorNotes: s.instructorNotes || s.a || "",
        part: s.part || "Part 1 (Week 1)",
        type: s.activityType || s.type || "Hands-on Exercise",
        activityType: s.activityType || s.type || "Hands-on Exercise",
        pts: Number(s.pts !== undefined ? s.pts : s.points) || 10,
        points: Number(s.points !== undefined ? s.points : s.pts) || 10,
        subtopic: s.subtopic || subtopics[idx % (subtopics.length || 1)] || topic,
        co: s.co || "CO2",
      }));
    }

    return raw.map((s, idx) => {
      const sub = s.subtopic || blk?.subtopics?.[idx % (blk?.subtopics?.length || 1)] || blk?.topic || "";
      const cleanedTitle = cleanStepTitle(s.t || s.task, idx);
      const cleanedInst = cleanStepInstruction(s.i || s.instruction, sub, idx + 1, raw.length, courseCode, topic);
      const cleanedOut = cleanExpectedOutput(s.g || s.expectedOutput, sub, idx + 1);
      const cleanedCrit = cleanCriteria(s.v || s.verificationCriteria, sub, idx + 1);

      return {
        id: s.id || idx + 1,
        t: cleanedTitle,
        task: cleanedTitle,
        i: cleanedInst,
        instruction: cleanedInst,
        g: cleanedOut,
        expectedOutput: cleanedOut,
        v: cleanedCrit,
        verificationCriteria: cleanedCrit,
        a: s.a || s.instructorNotes || "",
        instructorNotes: s.instructorNotes || s.a || "",
        part: s.part || "Part 1 (Week 1)",
        type: s.type || s.activityType || "Hands-on Exercise",
        activityType: s.activityType || s.type || "Hands-on Exercise",
        pts: Number(s.pts !== undefined ? s.pts : s.points) || 10,
        points: Number(s.points !== undefined ? s.points : s.pts) || 10,
        subtopic: sub,
        co: s.co || "CO2",
      };
    });
  };

  const normalizeQuestionList = (arr, prefix = "q") => {
    if (!Array.isArray(arr)) return [];
    return arr.map((item, idx) =>
      typeof item === "string"
        ? { id: `${prefix}-${idx + 1}`, question: item, answer: "", points: 5 }
        : {
            ...item,
            id: item.id || `${prefix}-${idx + 1}`,
            question: item.question || item.prompt || "",
            answer: item.answer || item.modelAnswer || "",
            points: Number(item.points) || 5,
          }
    );
  };

  const [steps, setSteps] = useState(() => normalizeInitialSteps(initialManual));
  const [preLabItems, setPreLabItems] = useState(() =>
    normalizeQuestionList(
      initialManual?.preLab?.length ? initialManual.preLab : initialManual?.preLabQuestions,
      "pre"
    )
  );
  const [postLabItems, setPostLabItems] = useState(() =>
    normalizeQuestionList(
      Array.isArray(initialManual?.postLab)
        ? initialManual.postLab
        : initialManual?.postLab
        ? [{ question: String(initialManual.postLab), answer: "" }]
        : [],
      "post"
    )
  );
  const [knowledgeCheckItems, setKnowledgeCheckItems] = useState(() =>
    normalizeQuestionList(
      initialManual?.knowledgeCheck?.length
        ? initialManual.knowledgeCheck
        : initialManual?.theory?.quickCheck,
      "kc"
    )
  );
  const [referencesText, setReferencesText] = useState(() =>
    Array.isArray(initialManual?.references) ? initialManual.references.join("\n") : ""
  );

  // Sync internal state if initialManual updates from parent (e.g. after Re-gen)
  useEffect(() => {
    if (initialManual) {
      setManual(initialManual);
      const raw = initialManual.inLab;
      if (Array.isArray(raw) && raw.length > 0) {
        setSteps(normalizeInitialSteps(initialManual));
      }
      setPreLabItems(
        normalizeQuestionList(
          initialManual?.preLab?.length ? initialManual.preLab : initialManual?.preLabQuestions,
          "pre"
        )
      );
      setPostLabItems(
        normalizeQuestionList(
          Array.isArray(initialManual?.postLab)
            ? initialManual.postLab
            : initialManual?.postLab
            ? [{ question: String(initialManual.postLab), answer: "" }]
            : [],
          "post"
        )
      );
      setKnowledgeCheckItems(
        normalizeQuestionList(
          initialManual?.knowledgeCheck?.length
            ? initialManual.knowledgeCheck
            : initialManual?.theory?.quickCheck,
          "kc"
        )
      );
      setReferencesText(
        Array.isArray(initialManual?.references) ? initialManual.references.join("\n") : ""
      );
      if (initialManual.labFocus) setLabFocus(initialManual.labFocus);
      if (initialManual.labHours) setLabHours(initialManual.labHours);
      if (initialManual.assessmentTask) setAssessmentTask(initialManual.assessmentTask);
    }
  }, [initialManual]);
  const [sel, setSel] = useState(0);
  const [selSecItem, setSelSecItem] = useState(0);
  const [activeSec, setActiveSec] = useState(0);
  const [rightTab, setRightTab] = useState("s"); // "s" | "m"

  const [labFocus, setLabFocus] = useState(
    manual.labFocus ||
      "Von Neumann architectural tracing and CPU clock frequency vs transistor density Moore’s Law benchmarking"
  );
  const [labHours, setLabHours] = useState(manual.labHours || blk?.labHours || 6);
  const [assessmentTask, setAssessmentTask] = useState(
    manual.assessmentTask || blk?.assessmentTasks?.[0] || "Laboratory Exercise 1"
  );

  const [saveStatus, setSaveStatus] = useState("Saved");
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(null); // null | "instructor" | "student"

  const saveTimerRef = useRef(null);

  const triggerSaved = () => {
    setSaveStatus("Saving…");
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setSaveStatus("Saved");
    }, 700);
  };

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".dd")) {
        setPreviewOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // Auto-resize active textareas
  useEffect(() => {
    const textareas = document.querySelectorAll(".cms-editor-root textarea");
    textareas.forEach((ta) => gr(ta));
  }, [sel, rightTab, activeSec, steps.length, previewMode]);

  const sectionsList = [
    ["Pre-Lab Readiness", preLabItems.length],
    ["In-Lab Procedures", steps.length],
    ["Post-Lab Reflections", postLabItems.length],
    ["Knowledge Check", knowledgeCheckItems.length || 1],
  ];

  const curStep = steps[sel] || steps[0] || {};

  const handleStepChange = (k, field, val) => {
    setSteps((prev) => {
      const copy = [...prev];
      const target = { ...copy[k] };
      target[field] = val;
      if (field === "t") target.task = val;
      if (field === "i") target.instruction = val;
      if (field === "g") target.expectedOutput = val;
      if (field === "v") target.verificationCriteria = val;
      if (field === "a") target.instructorNotes = val;
      if (field === "type") target.activityType = val;
      if (field === "pts") target.points = Number(val) || 0;
      copy[k] = target;
      return copy;
    });
    triggerSaved();
  };

  const pick = (k) => {
    setSel(k);
    triggerSaved();
  };

  const moveStep = (k, dir) => {
    const targetIdx = k + dir;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      const temp = copy[k];
      copy[k] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
    setSel(targetIdx);
    triggerSaved();
  };

  const duplicateStep = (k) => {
    setSteps((prev) => {
      const copy = [...prev];
      const cloned = JSON.parse(JSON.stringify(copy[k]));
      cloned.id = Date.now();
      copy.splice(k + 1, 0, cloned);
      return copy;
    });
    setSel(k + 1);
    triggerSaved();
  };

  const deleteStep = (k) => {
    if (steps.length <= 1) return;
    setSteps((prev) => {
      const copy = [...prev];
      copy.splice(k, 1);
      return copy;
    });
    setSel((prev) => Math.min(prev, steps.length - 2));
    triggerSaved();
  };

  const addStep = () => {
    const newStep = {
      id: Date.now(),
      t: `Task ${steps.length + 1}: New Task`,
      task: `Task ${steps.length + 1}: New Task`,
      i: "Step 1: Define task objectives and procedural steps.\nStep 2: Carry out hands-on implementation.\nStep 3: Verify execution outputs.\n[CHECKPOINT]: Verified execution output displays compliant results.",
      instruction: "Step 1: Define task objectives and procedural steps.\nStep 2: Carry out hands-on implementation.\nStep 3: Verify execution outputs.\n[CHECKPOINT]: Verified execution output displays compliant results.",
      g: "Verified task deliverable matching specifications.",
      expectedOutput: "Verified task deliverable matching specifications.",
      v: "• Task procedure completed according to specifications\n• Execution passes with zero errors\n• Verified output recorded in report",
      verificationCriteria: "• Task procedure completed according to specifications\n• Execution passes with zero errors\n• Verified output recorded in report",
      a: "",
      instructorNotes: "",
      part: steps[sel]?.part || "Part 1 (Week 1)",
      type: "Hands-on Exercise",
      activityType: "Hands-on Exercise",
      pts: 10,
      points: 10,
    };
    setSteps((prev) => [...prev, newStep]);
    const nextIdx = steps.length;
    setSel(nextIdx);
    triggerSaved();
    setTimeout(() => {
      const el = document.getElementById(`blk_${nextIdx}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const applyFormat = (k, prefix, suffix = "") => {
    const el = document.getElementById(`i_ta_${k}`);
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = el.value;
    const before = text.substring(0, start);
    const selected = text.substring(start, end) || "formatted text";
    const after = text.substring(end);
    const updated = `${before}${prefix}${selected}${suffix}${after}`;

    handleStepChange(k, "i", updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
      gr(el);
    }, 0);
  };

  const applyFormatToTextarea = (textareaId, onUpdate, prefix, suffix = "") => {
    const el = document.getElementById(textareaId);
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = el.value;
    const before = text.substring(0, start);
    const selected = text.substring(start, end) || "formatted text";
    const after = text.substring(end);
    const updated = `${before}${prefix}${selected}${suffix}${after}`;
    onUpdate(updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
      gr(el);
    }, 0);
  };

  const renderCmsQuestionCards = ({
    prefixKey,
    sectionTag,
    items,
    setItems,
    placeholderQ,
    placeholderA,
    answerLabel,
    showChoices = false,
  }) => {
    const moveItem = (idx, dir) => {
      const target = idx + dir;
      if (target < 0 || target >= items.length) return;
      setItems((prev) => {
        const next = [...prev];
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        return next;
      });
      setSelSecItem(target);
      triggerSaved();
    };
    const dupItem = (idx) => {
      setItems((prev) => {
        const copy = { ...prev[idx], id: `${prefixKey}-${Date.now()}-${idx}` };
        const next = [...prev];
        next.splice(idx + 1, 0, copy);
        return next;
      });
      setSelSecItem(idx + 1);
      triggerSaved();
    };
    const delItem = (idx) => {
      setItems((prev) => prev.filter((_, i) => i !== idx));
      setSelSecItem((prev) => Math.max(0, Math.min(prev, items.length - 2)));
      triggerSaved();
    };

    return (
      <div id="bl">
        {items.map((q, idx) => {
          const isSelected = idx === selSecItem;
          const qTaId = `${prefixKey}_q_ta_${idx}`;
          const aTaId = `${prefixKey}_a_ta_${idx}`;
          return (
            <div
              key={q.id || idx}
              id={`${prefixKey}_blk_${idx}`}
              className={`blk ${isSelected ? "sel" : ""}`}
              onClick={() => {
                if (selSecItem !== idx) setSelSecItem(idx);
              }}
            >
              <div className="fl">
                <button
                  type="button"
                  title="Move up"
                  onClick={(e) => {
                    e.stopPropagation();
                    moveItem(idx, -1);
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  title="Move down"
                  onClick={(e) => {
                    e.stopPropagation();
                    moveItem(idx, 1);
                  }}
                >
                  ↓
                </button>
                <button
                  type="button"
                  title="Duplicate"
                  onClick={(e) => {
                    e.stopPropagation();
                    dupItem(idx);
                  }}
                >
                  ⧉
                </button>
                <button
                  type="button"
                  className="x"
                  title="Delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    delItem(idx);
                  }}
                >
                  ×
                </button>
              </div>

              <div className="tag">
                {sectionTag} {idx + 1}
                {q.points ? ` • ${q.points} pts` : ""}
              </div>

              <textarea
                id={qTaId}
                className="ta t"
                rows={1}
                placeholder={placeholderQ}
                value={q.question || ""}
                onFocus={() => {
                  if (selSecItem !== idx) setSelSecItem(idx);
                }}
                onInput={(e) => {
                  const val = e.target.value;
                  setItems((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, question: val } : item))
                  );
                  gr(e.target);
                  triggerSaved();
                }}
              />

              {showChoices && Array.isArray(q.choices) && q.choices.length > 0 && (
                <div style={{ fontSize: "0.84rem", color: "#475569", margin: "4px 0 8px", paddingLeft: 12, borderLeft: "2px solid #cbd5e1" }}>
                  {q.choices.map((c, ci) => (
                    <div key={ci}>{c}</div>
                  ))}
                </div>
              )}

              <div className="rt">
                {[
                  ["B", "**", "**", true],
                  ["I", "*", "*", false],
                  ["H3", "### ", ""],
                  ["• List", "• ", ""],
                  ["1. Number", "1. ", ""],
                  ["</> Code", "`", "`"],
                  ["Note", "Note: ", ""],
                ].map(([label, pre, suf, isBold]) => (
                  <button
                    key={label}
                    type="button"
                    style={label === "I" ? { fontStyle: "italic" } : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      applyFormatToTextarea(
                        aTaId,
                        (updated) => {
                          setItems((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, answer: updated } : item))
                          );
                          triggerSaved();
                        },
                        pre,
                        suf
                      );
                    }}
                  >
                    {isBold ? <b>{label}</b> : label}
                  </button>
                ))}
              </div>

              <div className="tag" style={{ marginTop: 4, marginBottom: 2, fontSize: "0.66rem" }}>
                {answerLabel}
              </div>
              <textarea
                id={aTaId}
                className="ta i"
                rows={2}
                placeholder={placeholderA}
                value={q.answer || ""}
                onFocus={() => {
                  if (selSecItem !== idx) setSelSecItem(idx);
                }}
                onInput={(e) => {
                  const val = e.target.value;
                  setItems((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, answer: val } : item))
                  );
                  gr(e.target);
                  triggerSaved();
                }}
              />
            </div>
          );
        })}
      </div>
    );
  };

  /* ── Export Packager ── */
  const getExportData = (isInstructor = true) => {
    const packagedInLab = steps.map((s, idx) => ({
      ...s,
      step: idx + 1,
      task: s.t || s.task,
      instruction: s.i || s.instruction,
      expectedOutput: s.g || s.expectedOutput,
      verificationCriteria: s.v || s.verificationCriteria,
      instructorNotes: s.a || s.instructorNotes,
      part: s.part,
      activityType: s.type || s.activityType,
      points: Number(s.pts || s.points) || 10,
    }));

    return {
      topic: {
        title: blk?.topic || "Laboratory Topic",
        weekLabel: blk?.weekLabel || "Weeks 1–2",
        header: {
          courseCode: activeCourse?.code || "INTE1015",
          courseTitle: activeCourse?.title || "Introduction to Computing",
          credit: activeCourse?.units || 3,
          prerequisite: activeCourse?.prerequisite || "None",
        },
        labMeta: {
          assessmentTask: assessmentTask || "Laboratory Exercise 1",
          week: blk?.weekLabel || "Weeks 1–2",
          labHours: Number(labHours) || 6,
          topic: blk?.topic || "Laboratory Topic",
          subtopics: blk?.subtopics || [],
          teachingActivity: "Lecture-Demonstration / Hands-on Lab",
        },
      },
      subject: {
        code: activeCourse?.code || "INTE1015",
        name: activeCourse?.title || "Introduction to Computing",
      },
      questions: {
        prelab: preLabItems,
        inlab: packagedInLab,
        postlab: postLabItems,
      },
      section: "complete",
      isInstructorCopy: isInstructor,
      includeVisionMission: true,
    };
  };

  const handleExportInstructorDocx = () => {
    setExportOpen(false);
    exportInstructorManualDocx(getExportData(true));
  };
  const handleExportStudentDocx = () => {
    setExportOpen(false);
    exportStudentManualDocx(getExportData(false));
  };
  const handleExportBothDocx = () => {
    setExportOpen(false);
    exportBothManualVersionsDocx(getExportData(true));
  };
  const handleExportInstructorPdf = () => {
    setExportOpen(false);
    exportInstructorManualPdf(getExportData(true));
  };
  const handleExportStudentPdf = () => {
    setExportOpen(false);
    exportStudentManualPdf(getExportData(false));
  };

  const packageCurrentManual = () => ({
    ...manual,
    labFocus,
    labHours: Number(labHours) || 6,
    assessmentTask,
    preLab: preLabItems,
    preLabQuestions: preLabItems.map((q) => ({ question: q.question, answer: q.answer })),
    postLab: postLabItems,
    knowledgeCheck: knowledgeCheckItems.map((q) => ({ question: q.question, answer: q.answer })),
    references: referencesText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean),
    inLab: steps.map((s, idx) => ({
      ...s,
      id: s.id || idx + 1,
      step: idx + 1,
      task: s.t || s.task,
      t: s.t || s.task,
      instruction: s.i || s.instruction,
      i: s.i || s.instruction,
      expectedOutput: s.g || s.expectedOutput,
      g: s.g || s.expectedOutput,
      verificationCriteria: s.v || s.verificationCriteria,
      v: s.v || s.verificationCriteria,
      instructorNotes: s.a || s.instructorNotes,
      a: s.a || s.instructorNotes,
      part: s.part || "Part 1 (Week 1)",
      type: s.type || s.activityType || "Hands-on Exercise",
      activityType: s.type || s.activityType || "Hands-on Exercise",
      pts: Number(s.pts || s.points) || 10,
      points: Number(s.pts || s.points) || 10,
    })),
    updatedAt: new Date().toISOString(),
  });

  const handleSaveDraft = async () => {
    if (!activeCourse || !blk) return;
    try {
      setIsSavingDraft(true);
      const pkg = packageCurrentManual();
      await saveLabManual(activeCourse.code, blk.blockId, pkg);
      setManual(pkg);
      setSaveStatus("Saved");
    } catch (err) {
      alert("Failed to save draft: " + err.message);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    if (!activeCourse || !blk) return;
    if (!window.confirm(`Publish this laboratory manual to all students enrolled in ${activeCourse.code}?`)) {
      return;
    }
    try {
      setIsSavingDraft(true);
      const pkg = packageCurrentManual();
      const updated = await publishLabManual(activeCourse.code, blk.blockId, pkg);
      setManual((prev) => ({ ...prev, ...pkg, status: "published", publishedAt: updated.publishedAt }));
      setSaveStatus("Saved");
    } catch (err) {
      alert("Failed to publish: " + err.message);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleRevertDraft = async () => {
    if (!activeCourse || !blk) return;
    if (!window.confirm("Revert this manual to private Draft status? Students will no longer see it until republished.")) {
      return;
    }
    try {
      setIsSavingDraft(true);
      await unpublishLabManual(activeCourse.code, blk.blockId);
      setManual((prev) => ({ ...prev, status: "draft" }));
      setSaveStatus("Saved");
    } catch (err) {
      alert("Failed to revert: " + err.message);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const isPublished = manual.status === "published";

  return (
    <div className="cms-editor-root">
      {/* 1. Header */}
      <div className="hd">SmartLab – STI West Negros University</div>

      {/* 2. Top Action Toolbar */}
      <div className="top">
        <button className="b gh" onClick={onClose}>
          ← Courses
        </button>
        <div className="ttl">
          <b>
            {activeCourse?.code || "INTE1015"} • {blk?.weekLabel || "Weeks 1–2"}
          </b>
          <small>{activeCourse?.title || "Introduction to Computing"}</small>
        </div>
        <span className="pill">{isPublished ? "● Published" : "Private draft"}</span>
        <span className={`save ${saveStatus === "Saved" ? "ok" : ""}`} id="sv">
          {saveStatus}
        </span>
        <span className="sp"></span>

        {onRegenerate && (
          <button className="b gh" onClick={() => onRegenerate(blk)} title="Re-generate content with AI">
            Re-gen
          </button>
        )}

        <div className="dd">
          <button className="b" data-dd onClick={(e) => { e.stopPropagation(); setPreviewOpen(!previewOpen); setExportOpen(false); }}>
            Preview ▾
          </button>
          <div className={`mn ${previewOpen ? "open" : ""}`}>
            <button onClick={() => { setPreviewOpen(false); setPreviewMode("instructor"); }}>
              Instructor copy
            </button>
            <button onClick={() => { setPreviewOpen(false); setPreviewMode("student"); }}>
              Student copy
            </button>
          </div>
        </div>

        <div className="dd">
          <button className="b" data-dd onClick={(e) => { e.stopPropagation(); setExportOpen(!exportOpen); setPreviewOpen(false); }}>
            Export ▾
          </button>
          <div className={`mn ${exportOpen ? "open" : ""}`}>
            <button onClick={handleExportInstructorDocx}>Instructor (.docx)</button>
            <button onClick={handleExportStudentDocx}>Student (.docx)</button>
            <button onClick={handleExportBothDocx}>Both (.docx)</button>
            <button onClick={handleExportInstructorPdf}>PDF (Key)</button>
            <button onClick={handleExportStudentPdf}>PDF (Student)</button>
          </div>
        </div>

        <button className="b s" onClick={handleSaveDraft} disabled={isSavingDraft}>
          Save draft
        </button>

        {isPublished ? (
          <button className="b p" onClick={handleRevertDraft} disabled={isSavingDraft}>
            ↩️ Revert to Draft
          </button>
        ) : (
          <button className="b p" onClick={handlePublish} disabled={isSavingDraft}>
            Publish
          </button>
        )}
      </div>

      {/* ── PREVIEW MODE OVERLAY (WHEN INSTRUCTOR OR STUDENT PREVIEW IS SELECTED) ── */}
      {previewMode ? (
        <div className="cms-preview-overlay" style={{ overflowY: "auto", padding: "20px" }}>
          <div className="cms-preview-card" style={{ maxWidth: "1000px", margin: "0 auto", background: "#f8fafc", padding: "24px", borderRadius: "10px", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
            <div className="fb fac mb16" style={{ background: "#ffffff", padding: "14px 20px", borderRadius: "8px", border: "1px solid var(--line)" }}>
              <div>
                <span className="pill" style={{ background: previewMode === "instructor" ? "#FFFF00" : "#E0F2FE", color: "#000000", borderColor: "#000000", fontWeight: 700 }}>
                  {previewMode === "instructor" ? "OFFICIAL INSTRUCTOR COPY FORMAT (WITH ANSWER KEY)" : "OFFICIAL STUDENT COPY FORMAT"}
                </span>
                <h2 style={{ margin: "6px 0 0", fontSize: 18, color: "var(--navy)" }}>
                  {activeCourse?.code} • {blk?.weekLabel}: {blk?.topic}
                </h2>
              </div>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <button
                  className="b p"
                  onClick={() => exportInstructorManualPdf({
                    topic: {
                      ...blk,
                      title: blk?.topic,
                      header: {
                        courseCode: activeCourse?.code,
                        courseTitle: activeCourse?.title,
                        credit: activeCourse?.credit || "2 units lec, 1 unit lab",
                        prerequisite: activeCourse?.prerequisite || "None",
                      },
                      labMeta: {
                        assessmentTask: blk?.assessmentTasks?.[0] || "01 Laboratory Exercise 1",
                        week: blk?.weekLabel,
                        labHours: blk?.labHours || 10,
                        topic: blk?.topic,
                        subtopics: blk?.subtopics || [],
                      },
                    },
                    subject: activeCourse,
                    questions: {
                      prelab: preLab,
                      inlab: steps.map((s, idx) => ({
                        step: idx + 1,
                        task: s.t,
                        instruction: s.i,
                        expectedOutput: s.g,
                        verificationCriteria: s.v,
                        instructorNotes: s.a,
                        part: s.part,
                        points: s.pts,
                        type: s.type,
                      })),
                      postlab: postLab,
                    },
                    isInstructorCopy: previewMode === "instructor",
                  })}
                >
                  Download PDF
                </button>
                <button className="b" onClick={() => setPreviewMode(null)}>
                  ← Back to Editor
                </button>
              </div>
            </div>

            {/* Official Academic Table Document Format */}
            <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "20px", boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}>
              <OfficialLabManualTableDoc
                manual={manual}
                activeCourse={activeCourse}
                block={blk}
                steps={steps}
                preLab={preLab}
                postLab={postLab}
                isInstructorCopy={previewMode === "instructor"}
              />
            </div>
          </div>
        </div>
      ) : (
        /* 3. Three-Column CMS Grid */
        <div className="grid">
          {/* Left Sidebar */}
          <aside className="left">
            <div className="ph">Sections</div>
            <div id="secs">
              {sectionsList.map((sec, idx) => (
                <div
                  key={idx}
                  className={`sec ${activeSec === idx ? "on" : ""}`}
                  onClick={() => {
                    setActiveSec(idx);
                    setSelSecItem(0);
                  }}
                >
                  <b style={{ fontWeight: "inherit" }}>{sec[0]}</b>
                  <span>{sec[1]}</span>
                </div>
              ))}
            </div>

            <div className="ol">
              <div className="ph">
                {activeSec === 0
                  ? "Pre-Lab Items"
                  : activeSec === 1
                  ? "Tasks"
                  : activeSec === 2
                  ? "Post-Lab Items"
                  : "Knowledge Check"}
              </div>
              <div id="ol">
                {activeSec === 1
                  ? steps.map((d, k) => (
                      <div
                        key={k}
                        className={`oi ${k === sel ? "on" : ""}`}
                        onClick={() => {
                          pick(k);
                          const el = document.getElementById(`blk_${k}`);
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                      >
                        <i>{k + 1}</i>
                        <span>{d.t}</span>
                      </div>
                    ))
                  : (activeSec === 0 ? preLabItems : activeSec === 2 ? postLabItems : knowledgeCheckItems).map(
                      (item, idx) => {
                        const prefixKey = activeSec === 0 ? "pre" : activeSec === 2 ? "post" : "kc";
                        return (
                          <div
                            key={item.id || idx}
                            className={`oi ${idx === selSecItem ? "on" : ""}`}
                            onClick={() => {
                              setSelSecItem(idx);
                              const el = document.getElementById(`${prefixKey}_blk_${idx}`);
                              if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                            }}
                          >
                            <i>{idx + 1}</i>
                            <span>{item.question || `Question ${idx + 1}`}</span>
                          </div>
                        );
                      }
                    )}
              </div>
            </div>
          </aside>

          {/* Central Document Canvas */}
          <main className="cv" id="cv">
            <div className="doc">
              <h1 id="h1">{sectionsList[activeSec][0]}</h1>
              <div className="sub" id="sb">
                {labHours} lab hours • Assessment: {assessmentTask}
              </div>

              {activeSec === 1 ? (
                <>
                  <div id="bl">
                    {steps.map((d, k) => (
                      <div
                        key={d.id || k}
                        id={`blk_${k}`}
                        className={`blk ${k === sel ? "sel" : ""}`}
                        onClick={() => {
                          if (sel !== k) pick(k);
                        }}
                      >
                        <div className="fl">
                          <button
                            type="button"
                            title="Move up"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStep(k, -1);
                            }}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            title="Move down"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStep(k, 1);
                            }}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateStep(k);
                            }}
                          >
                            ⧉
                          </button>
                          <button
                            type="button"
                            className="x"
                            title="Delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteStep(k);
                            }}
                          >
                            </button>
                        </div>

                        <div className="tag">
                          Task {k + 1} • {d.type.toLowerCase()} • {d.pts} pts
                        </div>

                        <textarea
                          id={`t_ta_${k}`}
                          className="ta t"
                          rows={1}
                          value={d.t}
                          onFocus={() => {
                            if (sel !== k) pick(k);
                          }}
                          onInput={(e) => {
                            handleStepChange(k, "t", e.target.value);
                            gr(e.target);
                          }}
                        />

                        <div className="rt">
                          <button type="button" onClick={() => applyFormat(k, "**", "**")}>
                            <b>B</b>
                          </button>
                          <button
                            type="button"
                            style={{ fontStyle: "italic" }}
                            onClick={() => applyFormat(k, "*", "*")}
                          >
                            I
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "### ", "")}>
                            H3
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "• ", "")}>
                            • List
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "1. ", "")}>
                            1. Number
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "`", "`")}>
                            &lt;/&gt; Code
                          </button>
                          <button type="button" onClick={() => applyFormat(k, "Note: ", "")}>
                            Note
                          </button>
                        </div>

                        <textarea
                          id={`i_ta_${k}`}
                          className="ta i"
                          rows={2}
                          value={d.i}
                          onFocus={() => {
                            if (sel !== k) pick(k);
                          }}
                          onInput={(e) => {
                            handleStepChange(k, "i", e.target.value);
                            gr(e.target);
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <button className="add" id="ad" onClick={addStep}>
                    + Add task
                  </button>
                </>
              ) : activeSec === 0 ? (
                <>
                  <div className="sub" style={{ marginBottom: 14 }}>
                    {preLabItems.length} question{preLabItems.length === 1 ? "" : "s"} • Answer before performing the lab
                  </div>
                  {renderCmsQuestionCards({
                    prefixKey: "pre",
                    sectionTag: "Pre-Lab Question • Readiness Check",
                    items: preLabItems,
                    setItems: setPreLabItems,
                    placeholderQ: "Question prompt...",
                    placeholderA: "Expected answer...",
                    answerLabel: "Model Answer (Instructor Key)",
                    showChoices: true,
                  })}
                  <button
                    className="add"
                    onClick={() => {
                      setPreLabItems((prev) => [
                        ...prev,
                        { id: `pre-${Date.now()}`, question: "", answer: "", points: 5 },
                      ]);
                      setSelSecItem(preLabItems.length);
                      triggerSaved();
                    }}
                  >
                    + Add Pre-Lab Question
                  </button>
                </>
              ) : activeSec === 2 ? (
                <>
                  <div className="sub" style={{ marginBottom: 14 }}>
                    {postLabItems.length} reflection{postLabItems.length === 1 ? "" : "s"} • Analytical wrap-up after lab
                  </div>
                  {renderCmsQuestionCards({
                    prefixKey: "post",
                    sectionTag: "Post-Lab Question • Reflection",
                    items: postLabItems,
                    setItems: setPostLabItems,
                    placeholderQ: "Post-lab question or reflection prompt...",
                    placeholderA: "Expected answer or grading criteria...",
                    answerLabel: "Model Answer / Grading Criteria (Instructor Key)",
                  })}
                  <button
                    className="add"
                    onClick={() => {
                      setPostLabItems((prev) => [
                        ...prev,
                        { id: `post-${Date.now()}`, question: "", answer: "", points: 10 },
                      ]);
                      setSelSecItem(postLabItems.length);
                      triggerSaved();
                    }}
                  >
                    + Add Post-Lab Question
                  </button>
                </>
              ) : (
                <>
                  <div className="sub" style={{ marginBottom: 14 }}>
                    {knowledgeCheckItems.length} question{knowledgeCheckItems.length === 1 ? "" : "s"} • Review key concepts and references
                  </div>
                  {renderCmsQuestionCards({
                    prefixKey: "kc",
                    sectionTag: "Knowledge Check • Review Question",
                    items: knowledgeCheckItems,
                    setItems: setKnowledgeCheckItems,
                    placeholderQ: "Knowledge check question...",
                    placeholderA: "Expected answer...",
                    answerLabel: "Model Answer (Instructor Key)",
                  })}
                  <button
                    className="add"
                    onClick={() => {
                      setKnowledgeCheckItems((prev) => [
                        ...prev,
                        { id: `kc-${Date.now()}`, question: "", answer: "", points: 5 },
                      ]);
                      setSelSecItem(knowledgeCheckItems.length);
                      triggerSaved();
                    }}
                  >
                    + Add Knowledge Check Question
                  </button>
                  <div className="blk" style={{ marginTop: 16 }}>
                    <div className="tag">
                      References • One Per Line
                    </div>
                    <textarea
                      className="ta i"
                      rows={3}
                      placeholder="Author, A. (Year). Textbook Title. Publisher."
                      value={referencesText}
                      onChange={(e) => {
                        setReferencesText(e.target.value);
                        triggerSaved();
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </main>

          {/* Right Sidebar */}
          <aside className="right">
            <div className="tabs" id="rt">
              <button
                className={rightTab === "s" ? "on" : ""}
                data-t="s"
                onClick={() => setRightTab("s")}
              >
                Task
              </button>
              <button
                className={rightTab === "m" ? "on" : ""}
                data-t="m"
                onClick={() => setRightTab("m")}
              >
                Manual
              </button>
            </div>

            {rightTab === "s" ? (
              <div id="ps">
                <div className="f">
                  <label>Task Part</label>
                  <select
                    className="in p"
                    id="pt"
                    value={curStep.part || "Part 1 (Week 1)"}
                    onChange={(e) => handleStepChange(sel, "part", e.target.value)}
                  >
                    <option>Part 1 (Week 1)</option>
                    <option>Part 2 (Week 2)</option>
                  </select>
                </div>

                <div className="two f">
                  <div>
                    <label>Type</label>
                    <select
                      className="in k"
                      id="ty"
                      value={curStep.type || "Hands-on Exercise"}
                      onChange={(e) => handleStepChange(sel, "type", e.target.value)}
                    >
                      <option>Hands-on Exercise</option>
                      <option>Observation</option>
                      <option>Analysis</option>
                    </select>
                  </div>
                  <div>
                    <label>Points</label>
                    <input
                      className="in"
                      id="pp"
                      type="number"
                      value={curStep.pts !== undefined ? curStep.pts : 10}
                      onChange={(e) => handleStepChange(sel, "pts", e.target.value)}
                    />
                  </div>
                </div>

                <div className="f g">
                  <label>Expected output</label>
                  <textarea
                    className="in"
                    id="eg"
                    value={curStep.g || ""}
                    onInput={(e) => {
                      handleStepChange(sel, "g", e.target.value);
                      gr(e.target);
                    }}
                  />
                </div>

                <div className="f v">
                  <label>Verification criteria</label>
                  <textarea
                    className="in"
                    id="ev"
                    value={curStep.v || ""}
                    onInput={(e) => {
                      handleStepChange(sel, "v", e.target.value);
                      gr(e.target);
                    }}
                  />
                </div>

                <div className="f a">
                  <label>Instructor notes (private)</label>
                  <textarea
                    className="in"
                    id="ea"
                    value={curStep.a || ""}
                    onInput={(e) => {
                      handleStepChange(sel, "a", e.target.value);
                      gr(e.target);
                    }}
                  />
                </div>
              </div>
            ) : (
              <div id="pm">
                <div className="f">
                  <label>Central laboratory focus</label>
                  <textarea
                    className="in"
                    id="fo"
                    style={{ background: "#f0fdf4", borderColor: "#bbf7d0", color: "#047857", fontWeight: 600 }}
                    value={labFocus}
                    onInput={(e) => {
                      setLabFocus(e.target.value);
                      triggerSaved();
                      gr(e.target);
                    }}
                  />
                </div>
                <div className="f">
                  <label>Total lab hours</label>
                  <input
                    className="in"
                    id="hr"
                    type="number"
                    value={labHours}
                    onChange={(e) => {
                      setLabHours(e.target.value);
                      triggerSaved();
                    }}
                  />
                </div>
                <div className="f">
                  <label>Assessment task</label>
                  <input
                    className="in"
                    id="as"
                    value={assessmentTask}
                    onChange={(e) => {
                      setAssessmentTask(e.target.value);
                      triggerSaved();
                    }}
                  />
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
