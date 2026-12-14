import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { DB, flush, persist } from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import Spinner from "../../components/common/Spinner";
import LabSheetHeader from "../../components/LabSheetHeader";
import GradingRubricCard from "../../components/GradingRubricCard";
import { LAB_POINTS, validateSyllabusLabJson, sortAndNormalizeChoices } from "../../constants/syllabusConfig";
import { exportLabToPdf, exportLabToDocx, getExportFilename, formatWeekLabelForFilename } from "../../services/labExportService";
import { generateSyllabusLab } from "../../agent";
import { generateAlignedManualForBlock } from "../../services/manualTemplateGenerator";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { getCourseByCode } from "../../constants/courseSyllabusData";
import { getConfirmedSyllabusByCode } from "../../constants/preparsedSyllabi";
import { fetchWeekBlocksWithStatus, detectWeekBlockFromReference, fetchLabManual, saveLabManual, publishLabManual } from "../../services/courseWeekBlocksService";
import { parseSyllabusText, uploadAndParseSyllabus, confirmSubjectSyllabus } from "../../services/syllabusIngestionService";
import { validateSyllabusRecord } from "../../utils/syllabusValidator";
import { OFFICIAL_SYLLABUS_TOPICS } from "../../constants/syllabusTopics";
import { genId, callClaude, generateSamples, phaseName, phaseBadge } from "../../utils/constants";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function GenerateQuestions({ user, topicId, setPage, sidebar }) {
  const sTopicId = String(topicId ?? "").trim();
  const topic = (DB.topics || []).find(
    (t) =>
      String(t.id) === sTopicId ||
      String(t.topicId) === sTopicId ||
      (t.docId && String(t.docId) === sTopicId)
  );

  const subject = useMemo(() => {
    if (!topic) return null;
    const sSubId = String(topic.subjectId ?? "").trim();

    // 1. Direct match by ID in DB.subjects
    let found = (DB.subjects || []).find((s) => String(s.id) === sSubId);
    if (found) return found;

    // 2. Match by code or courseCode
    if (topic.subjectCode || topic.courseCode) {
      const code = String(topic.subjectCode || topic.courseCode).trim().toUpperCase();
      found = (DB.subjects || []).find(
        (s) =>
          String(s.code || "").trim().toUpperCase() === code ||
          String(s.courseCode || "").trim().toUpperCase() === code
      );
      if (found) return found;
    }

    // 3. Match from topic.title (e.g. "INTE1019 IT ELECTIVE 2")
    const title = String(topic.title || "").toUpperCase();
    found = (DB.subjects || []).find((s) => {
      const sCode = String(s.code || "").toUpperCase();
      const sCourse = String(s.courseCode || "").toUpperCase();
      return (sCourse && title.includes(sCourse)) || (sCode && title.includes(sCode));
    });
    if (found) return found;

    // 4. Fallback to CENTRAL_SUBJECTS by id or code
    found = CENTRAL_SUBJECTS.find(
      (s) =>
        String(s.id) === sSubId ||
        s.code === sSubId ||
        s.courseCode === sSubId
    );
    if (found) return found;

    // 5. Fallback match in CENTRAL_SUBJECTS by title
    found = CENTRAL_SUBJECTS.find((s) => {
      const sCode = String(s.code || "").toUpperCase();
      const sCourse = String(s.courseCode || "").toUpperCase();
      return (sCourse && title.includes(sCourse)) || (sCode && title.includes(sCode));
    });
    if (found) return found;

    return null;
  }, [topic]);
  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState("");
  const [deleteQConfirm, setDeleteQConfirm] = useState(null);

  // Confirmed syllabus from reference file (primary source of truth)
  const confirmedSyllabus = useMemo(() => {
    const preparsed = getConfirmedSyllabusByCode(subject?.courseCode || subject?.code || subject?.id);
    const subConfirmed = subject?.confirmedSyllabus;
    const hasMixedExamBlocks = (subConfirmed?.weekBlocks || []).some((b) =>
      (b.assessmentTasks || []).some((t) => /examination/i.test(String(t)))
    );
    if (!hasMixedExamBlocks && (subConfirmed?.weekBlocks?.length || 0) >= (preparsed?.weekBlocks?.length || 0)) {
      return subConfirmed || preparsed || null;
    }
    return preparsed || subConfirmed || null;
  }, [subject]);

  const rawBlocks = useMemo(() => {
    const activeParsed = topic?.parsedSyllabus?.weekBlocks?.length > 0
      ? topic.parsedSyllabus
      : confirmedSyllabus?.weekBlocks?.length > 0
      ? confirmedSyllabus
      : null;

    if (activeParsed?.weekBlocks?.length > 0) {
      return activeParsed.weekBlocks
        .filter((b) => b.type !== "exam")
        .map((b, idx) => ({
          blockId: b.id || `w${String(b.weekStart || idx + 1).padStart(2, "0")}`,
          order: idx + 1,
          weekLabel: b.weeksLabel,
          weekStart: b.weekStart || idx + 1,
          weekEnd: b.weekEnd || idx + 1,
          topic: b.topics && b.topics.length > 0 ? b.topics[0] : b.weeksLabel,
          subtopics: b.topics || [],
          cos: (b.learningObjectives || [])
            .map((lo) => (typeof lo === "object" ? lo?.co : null))
            .filter(Boolean),
          learningObjectives: b.learningObjectives || [],
          teachingActivities: b.teachingActivities || [],
          assessmentTasks: b.assessmentTasks || [],
          labHours: b.hours || 3,
          type: b.type || "laboratory",
          syllabusVersion: activeParsed.version || 1,
        }));
    }
    const syllabusCourse = subject ? getCourseByCode(subject.code) : null;
    return (syllabusCourse?.weekBlocks || []).filter((b) => b.type !== "exam");
  }, [topic?.parsedSyllabus, confirmedSyllabus, subject]);

  const [syllabusBlocks, setSyllabusBlocks] = useState(() => rawBlocks);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [detectedMatch, setDetectedMatch] = useState(null);
  const [manualBlockOverride, setManualBlockOverride] = useState(false);
  const [showOverwriteModal, setShowOverwriteModal] = useState(false);
  const [generateActivitySheet, setGenerateActivitySheet] = useState(true);
  const [parsingTopicBlocks, setParsingTopicBlocks] = useState(false);
  const [selectedSyllabusKey, setSelectedSyllabusKey] = useState(() =>
    topic?.fileName ? `topic:${topic.id}` : ""
  );
  const parsedTopicAttemptedRef = useRef(null);

  // Build list of available uploaded syllabus files for this topic & subject
  const syllabusFileOptions = useMemo(() => {
    const opts = [];
    const seenNames = new Set();

    const addOpt = (id, fileName, sourceContent, parsedSyllabus, metaLabel = "") => {
      const cleanName = String(fileName || "").trim();
      if (!cleanName) return;
      const keyLower = cleanName.toLowerCase();
      if (seenNames.has(keyLower)) return;
      seenNames.add(keyLower);
      opts.push({
        id,
        fileName: cleanName,
        label: metaLabel ? `${cleanName} (${metaLabel})` : cleanName,
        sourceContent: sourceContent || "",
        parsedSyllabus: parsedSyllabus || null,
      });
    };

    if (topic?.fileName) {
      addOpt(`topic:${topic.id}`, topic.fileName, topic.sourceContent, topic.parsedSyllabus, "Current Topic");
    } else if (topic?.description?.startsWith("Reference File:")) {
      const fn = topic.description.replace(/^Reference File:\s*/, "").split(" (")[0].trim();
      addOpt(`topic:${topic.id}`, fn, topic.sourceContent, topic.parsedSyllabus, "Current Topic");
    }

    (DB.topics || []).forEach((t) => {
      if (String(t.id) === String(topic?.id)) return;
      const sameSub =
        (subject?.id && String(t.subjectId) === String(subject.id)) ||
        (subject?.code && String(t.subjectCode || "").toUpperCase() === String(subject.code).toUpperCase());
      if (sameSub && t.fileName) {
        addOpt(`topic:${t.id}`, t.fileName, t.sourceContent, t.parsedSyllabus, t.title || "Lab Topic");
      }
    });

    if (subject?.confirmedSyllabus?.fileName || subject?.fileName) {
      addOpt(
        `subject:${subject.id}`,
        subject.confirmedSyllabus?.fileName || subject.fileName,
        "",
        subject.confirmedSyllabus || null,
        "Course Syllabus"
      );
    }

    return opts;
  }, [topic?.id, topic?.fileName, topic?.sourceContent, topic?.parsedSyllabus, subject?.id, subject?.code, subject?.fileName, subject?.confirmedSyllabus]);

  useEffect(() => {
    if (!selectedSyllabusKey && syllabusFileOptions.length > 0) {
      setSelectedSyllabusKey(syllabusFileOptions[0].id);
    }
  }, [syllabusFileOptions, selectedSyllabusKey]);

  const applyParsedSyllabusToBlocks = (syl) => {
    if (!syl?.weekBlocks?.length) return;
    const nonExam = syl.weekBlocks
      .filter((b) => b.type !== "exam")
      .map((b, idx) => ({
        blockId: b.id || `w${String(b.weekStart || idx + 1).padStart(2, "0")}`,
        order: idx + 1,
        weekLabel: b.weeksLabel,
        weekStart: b.weekStart || idx + 1,
        weekEnd: b.weekEnd || idx + 1,
        topic: b.topics && b.topics.length > 0 ? b.topics[0] : b.weeksLabel,
        subtopics: b.topics || [],
        cos: (b.learningObjectives || [])
          .map((lo) => (typeof lo === "object" ? lo?.co : null))
          .filter(Boolean),
        learningObjectives: b.learningObjectives || [],
        teachingActivities: b.teachingActivities || [],
        assessmentTasks: b.assessmentTasks || [],
        labHours: b.hours || 3,
        type: b.type || "laboratory",
        syllabusVersion: syl.version || 1,
      }));
    if (nonExam.length > 0) {
      setSyllabusBlocks(nonExam);
      setSelectedBlockId(nonExam[0].blockId);
    }
  };

  const handleSelectSyllabusFile = async (optId) => {
    setSelectedSyllabusKey(optId);
    const chosen = syllabusFileOptions.find((o) => o.id === optId);
    if (!chosen || !topic) return;

    topic.fileName = chosen.fileName;
    if (chosen.sourceContent) topic.sourceContent = chosen.sourceContent;
    if (chosen.parsedSyllabus?.weekBlocks?.length > 0) {
      topic.parsedSyllabus = chosen.parsedSyllabus;
      applyParsedSyllabusToBlocks(chosen.parsedSyllabus);
      flush();
      return;
    }

    if (chosen.sourceContent && chosen.sourceContent.length >= 150) {
      setParsingTopicBlocks(true);
      try {
        const res = await parseSyllabusText(chosen.sourceContent);
        if (res?.success && res?.syllabus?.weekBlocks?.length > 0) {
          topic.parsedSyllabus = res.syllabus;
          applyParsedSyllabusToBlocks(res.syllabus);
        }
      } catch (err) {
        console.warn("Could not parse selected syllabus file:", err);
      } finally {
        setParsingTopicBlocks(false);
        flush();
      }
    } else {
      flush();
    }
  };

  const handleUploadNewSyllabusFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !topic) return;
    setParsingTopicBlocks(true);
    setStatus(`Reading & parsing ${file.name}...`);
    try {
      const nameLower = file.name.toLowerCase();
      let rawText = "";
      if (nameLower.endsWith(".docx")) {
        try {
          const mammoth = await import("mammoth");
          const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
          rawText = result.value || "";
        } catch {}
      } else if (nameLower.endsWith(".txt") || nameLower.endsWith(".md")) {
        try {
          rawText = await file.text();
        } catch {}
      }

      const parsedRes = await uploadAndParseSyllabus(file);
      topic.fileName = file.name;
      if (rawText.trim()) topic.sourceContent = rawText.trim();

      if (parsedRes?.success && parsedRes?.syllabus?.weekBlocks?.length > 0) {
        topic.parsedSyllabus = parsedRes.syllabus;
        applyParsedSyllabusToBlocks(parsedRes.syllabus);
        if (subject?.id) {
          confirmSubjectSyllabus(subject.id, parsedRes.syllabus).catch(() => {});
        }
        setStatus(`Loaded ${parsedRes.syllabus.weekBlocks.filter((b) => b.type !== "exam").length} week blocks from ${file.name}.`);
      } else {
        setStatus(`Attached ${file.name} as the syllabus reference.`);
      }
      setSelectedSyllabusKey(`topic:${topic.id}`);
      flush();
      forceUpdate((n) => n + 1);
    } catch (err) {
      setStatus(`Error parsing ${file.name}: ${err?.message || "Failed to read file."}`);
    } finally {
      setParsingTopicBlocks(false);
      e.target.value = "";
    }
  };

  // If this topic has uploaded syllabus text (sourceContent) but no parsed weekBlocks yet, parse it now
  useEffect(() => {
    if (!topic?.id) return;
    if ((topic?.parsedSyllabus?.weekBlocks || []).length > 0) return;
    const rawText = String(topic?.sourceContent || "").trim();
    if (rawText.length < 150 || /^Reference File:/i.test(rawText)) return;
    if (parsedTopicAttemptedRef.current === topic.id) return;
    parsedTopicAttemptedRef.current = topic.id;

    let cancelled = false;
    setParsingTopicBlocks(true);
    parseSyllabusText(rawText)
      .then((res) => {
        if (cancelled) return;
        if (res?.success && Array.isArray(res?.syllabus?.weekBlocks) && res.syllabus.weekBlocks.length > 0) {
          topic.parsedSyllabus = res.syllabus;
          flush();
          const nonExam = res.syllabus.weekBlocks
            .filter((b) => b.type !== "exam")
            .map((b, idx) => ({
              blockId: b.id || `w${String(b.weekStart || idx + 1).padStart(2, "0")}`,
              order: idx + 1,
              weekLabel: b.weeksLabel,
              weekStart: b.weekStart || idx + 1,
              weekEnd: b.weekEnd || idx + 1,
              topic: b.topics && b.topics.length > 0 ? b.topics[0] : b.weeksLabel,
              subtopics: b.topics || [],
              cos: (b.learningObjectives || [])
                .map((lo) => (typeof lo === "object" ? lo?.co : null))
                .filter(Boolean),
              learningObjectives: b.learningObjectives || [],
              teachingActivities: b.teachingActivities || [],
              assessmentTasks: b.assessmentTasks || [],
              labHours: b.hours || 3,
              type: b.type || "laboratory",
              syllabusVersion: res.syllabus.version || 1,
            }));
          if (nonExam.length > 0) {
            setSyllabusBlocks(nonExam);
            setSelectedBlockId(nonExam[0].blockId);
          }
        }
      })
      .catch((err) => {
        console.warn("Could not parse week blocks from topic sourceContent:", err);
      })
      .finally(() => {
        if (!cancelled) setParsingTopicBlocks(false);
      });

    return () => {
      cancelled = true;
    };
  }, [topic?.id]);

  // Sync syllabusBlocks whenever rawBlocks changes
  useEffect(() => {
    if (rawBlocks.length > 0) {
      setSyllabusBlocks(rawBlocks);
      console.log(
        `[SmartLab Debug] Raw parsed syllabus blocks for ${subject?.code || "course"}:`,
        rawBlocks
      );
    }
  }, [rawBlocks, subject?.code]);

  // Load live manual statuses for week blocks & run single-topic detection
  useEffect(() => {
    if (!subject?.code) return;
    async function loadCourseBlocks() {
      const withStatus = await fetchWeekBlocksWithStatus(subject.code);
      if (withStatus && withStatus.length > 0) {
        const nonExamBlocks = withStatus.filter((b) => b.type !== "exam");
        const topicHasOwnBlocks = (topic?.parsedSyllabus?.weekBlocks || []).filter((b) => b.type !== "exam").length > 0;
        const preferRaw = topicHasOwnBlocks || rawBlocks.length > nonExamBlocks.length;
        const effectiveBlocks = preferRaw
          ? rawBlocks.map((rb) => {
              const matched = nonExamBlocks.find((nb) => nb.blockId === rb.blockId);
              return matched ? { ...rb, manualStatus: matched.manualStatus } : rb;
            })
          : nonExamBlocks;
        setSyllabusBlocks(effectiveBlocks);
        console.log(
          `[SmartLab Debug] Confirmed syllabus blocks with status for ${subject.code}:`,
          effectiveBlocks
        );

        // Single-topic auto-detection matching reference file or topic title
        const match = detectWeekBlockFromReference(
          effectiveBlocks,
          topic?.fileName || topic?.title || "",
          topic?.sourceContent || topic?.description || ""
        );

        if (match && match.block) {
          setDetectedMatch(match);
        }
      }
    }
    loadCourseBlocks();
  }, [subject?.code, rawBlocks]);

  const activeSyllabusBlock = syllabusBlocks.find((b) => b.blockId === selectedBlockId);

  // Offline Export state (Student vs. Instructor copy, Vision/Mission toggle)
  const [isInstructorCopy, setIsInstructorCopy] = useState(true);
  const [includeVisionMission, setIncludeVisionMission] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [auditValidation, setAuditValidation] = useState(null);

  // Initialize questions empty until a block is selected and loaded/generated
  const [questions, setQuestions] = useState(() => ({
    prelab: [],
    inlab: [],
    postlab: [],
  }));
  const [, forceUpdate] = useState(0);

  const topicCOs = useMemo(() => {
    if (topic?.learningOutcomes) {
      return Array.isArray(topic.learningOutcomes)
        ? topic.learningOutcomes
        : topic.learningOutcomes.split("\n").map((s) => s.trim()).filter(Boolean);
    }
    return Array.isArray(subject?.learningOutcomes) ? subject.learningOutcomes : [];
  }, [topic?.learningOutcomes, subject?.learningOutcomes]);

  const topicLOs = useMemo(() => {
    if (topic?.objectives) {
      return Array.isArray(topic.objectives)
        ? topic.objectives
        : topic.objectives.split("\n").map((s) => s.trim()).filter(Boolean);
    }
    return Array.isArray(subject?.learningObjectives) ? subject.learningObjectives : [];
  }, [topic?.objectives, subject?.learningObjectives]);

  // Single Source of Truth Record for the selected week (null-safe)
  const activeSyllabusRecord = useMemo(() => {
    if (!topic || !subject) {
      return {
        courseCode: "",
        courseTitle: "",
        credit: "",
        prerequisite: "None",
        week: "",
        topic: "",
        subtopics: [],
        cos: [],
        los: [],
        labHours: 0,
        assessmentTask: "",
        blockId: null,
        type: "laboratory",
      };
    }

    const course = confirmedSyllabus?.course || {};
    const courseCode = course.code || subject?.courseCode || subject?.code || "";
    const courseTitle = course.title || subject?.name || "";
    const credit = course.units || subject?.credit || "";
    const prerequisite = course.prerequisite || subject?.prerequisite || "None";

    // When a week block is selected, use ONLY that block's LOs, COs, and topics
    if (activeSyllabusBlock) {
      const weekLabel = activeSyllabusBlock.weekLabel || "";
      const topicTitle =
        activeSyllabusBlock.topic ||
        (Array.isArray(activeSyllabusBlock.topics) ? activeSyllabusBlock.topics[0] : "") ||
        "";
      const subtopics =
        activeSyllabusBlock.subtopics && activeSyllabusBlock.subtopics.length > 0
          ? activeSyllabusBlock.subtopics
          : Array.isArray(activeSyllabusBlock.topics) && activeSyllabusBlock.topics.length > 1
          ? activeSyllabusBlock.topics.slice(1)
          : [];

      // Extract COs: ONLY the selected block's COs
      const blockCOs = (activeSyllabusBlock.learningObjectives || [])
        .map((lo) => (typeof lo === "object" ? lo?.co : null))
        .filter(Boolean);
      const cos =
        activeSyllabusBlock.courseOutcomes && activeSyllabusBlock.courseOutcomes.length > 0
          ? activeSyllabusBlock.courseOutcomes
          : activeSyllabusBlock.cos && activeSyllabusBlock.cos.length > 0
          ? activeSyllabusBlock.cos
          : blockCOs.length > 0
          ? Array.from(new Set(blockCOs))
          : [];

      // Extract LOs: ONLY the selected block's LOs
      const los = (activeSyllabusBlock.learningObjectives || [])
        .map((lo) => (typeof lo === "string" ? lo : lo?.text || ""))
        .filter(Boolean);

      const labHours = activeSyllabusBlock.hours || activeSyllabusBlock.labHours || 3;
      const assessmentTask =
        activeSyllabusBlock.assessmentTasks?.[0] ||
        "Laboratory Exercise";

      return {
        courseCode,
        courseTitle,
        credit,
        prerequisite,
        week: weekLabel,
        topic: topicTitle,
        subtopics,
        cos,
        los,
        labHours,
        assessmentTask,
        blockId: activeSyllabusBlock.blockId || null,
        type: activeSyllabusBlock.type || "laboratory",
        confirmedSyllabus,
      };
    }

    // No block selected: return clean empty values (NO hardcoded/stale fallbacks!)
    return {
      courseCode,
      courseTitle,
      credit,
      prerequisite,
      week: "",
      topic: "",
      subtopics: [],
      cos: [],
      los: [],
      labHours: 0,
      assessmentTask: "",
      blockId: null,
      type: "laboratory",
      confirmedSyllabus,
    };
  }, [subject, activeSyllabusBlock, confirmedSyllabus, topic]);

  // Enforce single source of truth: validate course code, topic, week, and learning outcomes
  const validationResult = useMemo(() => {
    if (!selectedBlockId || !activeSyllabusRecord || !activeSyllabusRecord.courseCode) {
      return { isValid: true, conflicts: [] };
    }
    return validateSyllabusRecord(activeSyllabusRecord);
  }, [selectedBlockId, activeSyllabusRecord]);

  // Load existing week-specific manual when selected week-block changes
  useEffect(() => {
    if (!topic || !subject?.code || !selectedBlockId) return;
    let isCancelled = false;

    fetchLabManual(subject.code, selectedBlockId)
      .then((manual) => {
        if (isCancelled) return;
        if (manual && (manual.preLab?.length || manual.inLab?.length || manual.postLab?.length)) {
          setQuestions({
            prelab: manual.preLab || [],
            inlab: manual.inLab || [],
            postlab: manual.postLab || [],
          });
          if (manual.validation) setAuditValidation(manual.validation);
        } else {
          const dbManual = (DB.manuals || []).find(
            (m) => m.subjectCode === subject?.code && m.blockId === selectedBlockId
          );
          if (dbManual && (dbManual.preLab?.length || dbManual.inLab?.length || dbManual.postLab?.length)) {
            setQuestions({
              prelab: dbManual.preLab || [],
              inlab: dbManual.inLab || [],
              postlab: dbManual.postLab || [],
            });
            if (dbManual.validation) setAuditValidation(dbManual.validation);
          } else {
            const blockQs = DB.questions.filter(
              (q) => q.topicId === topicId && q.blockId === selectedBlockId
            );
            setQuestions({
              prelab: blockQs.filter((q) => q.phase === "prelab"),
              inlab: blockQs.filter((q) => q.phase === "inlab"),
              postlab: blockQs.filter((q) => q.phase === "postlab"),
            });
            setAuditValidation(null);
          }
        }
      })
      .catch((err) => {
        console.warn("Could not fetch week-block manual:", err);
      });

    return () => {
      isCancelled = true;
    };
  }, [subject?.code, selectedBlockId, topicId]);

  // ─── ALL hooks declared above ─── safe to early-return now ───────────────────
  if (!topic || !subject) return <div className="layout"><main className="main"><p>Topic not found.</p></main></div>;

  const currentTopic = DB.topics.find((t) => t.id === topicId) || topic;

  const handleExportPdf = (section = "complete") => {
    try {
      setExporting(true);
      exportLabToPdf({
        topic: currentTopic || topic,
        subject,
        questions,
        section,
        isInstructorCopy,
        includeVisionMission,
      });
    } catch (err) {
      console.error("PDF export error:", err);
      alert("Failed to export PDF: " + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPreview = async (section = "complete") => {
    // Open a blank tab synchronously to guarantee no popup blocker rejection
    const previewWin = window.open("about:blank", "_blank");
    try {
      setExporting(true);
      const activeTopic = currentTopic || topic;
      const headerMeta = activeTopic?.header || activeTopic?.syllabusLab?.header || {};
      const labMeta = activeTopic?.labMeta || activeTopic?.syllabusLab?.labMeta || {};
      const courseCode = headerMeta.courseCode || subject?.code || "BSIT";
      const assessmentTask = labMeta.assessmentTask || "LabExercise";

      const filename = getExportFilename({
        courseCode,
        assessmentTask,
        section,
        isInstructorCopy,
        extension: "pdf",
      });

      const doc = exportLabToPdf({
        topic: activeTopic,
        subject,
        questions,
        section,
        isInstructorCopy,
        includeVisionMission,
        autoDownload: false,
        autoPrint: true,
      });

      let targetUrl = null;
      try {
        const pdfBase64 = doc.output("datauristring").split(",")[1];
        const res = await fetch("/api/pdf-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfBase64, filename }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.url) {
            targetUrl = data.url;
          }
        }
      } catch (backendErr) {
        console.warn("Backend PDF preview route unavailable, falling back to direct blob window:", backendErr);
      }

      // Standalone client fallback if backend not available:
      // Open the PDF blob DIRECTLY in a new tab (never inside an about:blank iframe)
      // This ensures the browser's PDF engine has native print permissions and Ctrl+P works!
      if (!targetUrl) {
        const blob = doc.output("blob");
        const file = new File([blob], filename, { type: "application/pdf" });
        targetUrl = URL.createObjectURL(file);
      }

      if (previewWin && !previewWin.closed) {
        previewWin.location.href = targetUrl;
      } else {
        window.open(targetUrl, "_blank");
      }
    } catch (err) {
      if (previewWin && !previewWin.closed) {
        previewWin.close();
      }
      console.error("Print preview error:", err);
      alert("Failed to preview PDF: " + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleExportDocx = async (section = "complete") => {
    try {
      setExporting(true);
      await exportLabToDocx({
        topic: currentTopic || topic,
        subject,
        questions,
        section,
        isInstructorCopy,
        includeVisionMission,
      });
    } catch (err) {
      console.error("Word export error:", err);
      alert("Failed to export Word document: " + err.message);
    } finally {
      setExporting(false);
    }
  };

  const generateAll = async () => {
    // 1. Enforce Single Source of Truth before calling AI
    if (!validationResult.isValid) {
      const conflictMsg = validationResult.conflicts
        .map((c) => `• [${c.field.toUpperCase()}]: ${c.error}`)
        .join("\n");
      alert(
        `Cannot generate laboratory manual due to syllabus record conflicts:\n\n${conflictMsg}\n\nPlease resolve the conflict or choose the authoritative syllabus record.`
      );
      setStatus("Generation blocked: Conflicts detected in syllabus topic or learning objectives.");
      return;
    }

    if (!selectedBlockId && syllabusBlocks.length > 0) {
      alert("Please select a week-block above before generating.");
      setStatus("Please select a week-block above before generating.");
      return;
    }

    if (activeSyllabusBlock?.type === "exam") {
      alert("Exam week - no lab activity. Major exam rows are excluded from lab manual generation.");
      setStatus("Exam week - no lab activity.");
      return;
    }

    setGenerating(true);
    setStatus(
      `Generating official STI WNU laboratory activity for ${activeSyllabusRecord.week} (${activeSyllabusRecord.topic})...`
    );

    // Collect existing question texts for this specific block to avoid duplicates on re-generate
    const existingQuestions = {
      preLab: questions.prelab.map((q) => q.question),
      inLab: questions.inlab.map((q) => q.task || q.question),
      postLab: questions.postlab.map((q) => q.question),
    };

    // Strictly pass only the selected week's contract
    const payload = {
      subject: {
        code: activeSyllabusRecord.courseCode,
        name: activeSyllabusRecord.courseTitle,
        learningOutcomes: activeSyllabusRecord.cos,
        learningObjectives: activeSyllabusRecord.los,
      },
      topic: {
        id: topic.id,
        title: activeSyllabusRecord.topic,
        learningOutcomes: activeSyllabusRecord.cos,
        objectives: activeSyllabusRecord.los,
        subtopics: activeSyllabusRecord.subtopics,
      },
      description: topic.description || "",
      learningOutcomes: activeSyllabusRecord.cos,
      objectives: activeSyllabusRecord.los,
      subtopics: activeSyllabusRecord.subtopics,
      sourceContent: topic.sourceContent || "",
      week: activeSyllabusRecord.week,
      assessmentTask: activeSyllabusRecord.assessmentTask,
      labHours: activeSyllabusRecord.labHours,
      isActivitySheet: activeSyllabusBlock?.type === "lecture" && generateActivitySheet,
      existingQuestions,
      pointsDistribution: {
        preLab: LAB_POINTS.PRE_LAB,
        inLab: LAB_POINTS.IN_LAB,
        postLab: LAB_POINTS.POST_LAB,
      },
    };

    let responseData = null;

    try {
      responseData = await generateSyllabusLab(payload);
    } catch (err1) {
      console.warn("First generation attempt failed, retrying once...", err1);
      try {
        responseData = await generateSyllabusLab({ ...payload, isRetry: true });
      } catch (err2) {
        const msg = err2?.message || "Generation service unreachable";
        console.error("Generation failed:", msg);
        setStatus(`Error: ${msg}`);
        setGenerating(false);
        return;
      }
    }

    // Set audit validation results from Stage 2 AI validator
    if (responseData.validation) {
      setAuditValidation(responseData.validation);
    }

    // Validate and parse the structured AI response
    let parsed = null;
    try {
      parsed = validateSyllabusLabJson(responseData, subject, {
        title: activeSyllabusRecord.topic,
      });
    } catch (parseErr) {
      console.error("Validation error:", parseErr);
      setStatus("Failed to parse AI output into valid syllabus JSON structure. Please try again.");
      setGenerating(false);
      return;
    }

    // Process new questions, mapping Course Outcomes and Step procedures
    const newQuestions = { prelab: [], inlab: [], postlab: [] };
    const saved = [];

    // 1. Pre-Lab Questions (Introduce level, conceptual, multiple choice / short answer)
    if (Array.isArray(parsed.preLab)) {
      for (const q of parsed.preLab) {
        const sq = {
          id: genId(),
          topicId,
          blockId: activeSyllabusRecord.blockId,
          week: activeSyllabusRecord.week,
          phase: "prelab",
          type: q.type || "multiple_choice",
          question: q.question,
          options: q.options || null,
          choices: q.choices || [],
          answer: q.answer || "",
          co: q.co || (activeSyllabusRecord.cos[0] || "CO1"),
          mappedLO: q.mappedLO || "",
          points: Number(q.points) || 5,
        };
        saved.push(sq);
        newQuestions.prelab.push(sq);
      }
    }

    // 2. In-Lab Hands-on Steps (Demonstrate level, step-by-step procedures with expected output)
    if (Array.isArray(parsed.inLab)) {
      for (let idx = 0; idx < parsed.inLab.length; idx++) {
        const step = parsed.inLab[idx];
        const stepNum = Number(step.step) || idx + 1;
        const sq = {
          id: genId(),
          topicId,
          blockId: activeSyllabusRecord.blockId,
          week: activeSyllabusRecord.week,
          phase: "inlab",
          step: stepNum,
          type: "practical",
          task: step.task || step.question,
          question: step.task || step.question,
          deliverable: step.deliverable || "",
          inputData: step.inputData || "",
          expectedOutput: step.expectedOutput || "",
          answer: step.expectedOutput || step.answer || "",
          co: step.co || (activeSyllabusRecord.cos[1] || activeSyllabusRecord.cos[0] || "CO2"),
          mappedLO: step.mappedLO || "",
          points: Number(step.points) || 10,
        };
        saved.push(sq);
        newQuestions.inlab.push(sq);
      }
    }

    // 3. Post-Lab Questions (Evaluation level, deep analysis and reflection)
    if (Array.isArray(parsed.postLab)) {
      for (const q of parsed.postLab) {
        const sq = {
          id: genId(),
          topicId,
          blockId: activeSyllabusRecord.blockId,
          week: activeSyllabusRecord.week,
          phase: "postlab",
          type: q.type || "essay",
          question: q.question,
          answer: q.answer || "",
          co: q.co || (activeSyllabusRecord.cos[activeSyllabusRecord.cos.length - 1] || "CO3"),
          mappedLO: q.mappedLO || "",
          points: Number(q.points) || 10,
        };
        saved.push(sq);
        newQuestions.postlab.push(sq);
      }
    }

    // Replace questions in memory ONLY for this specific block (never touch other weeks)
    if (activeSyllabusRecord.blockId) {
      DB.questions = DB.questions
        .filter((x) => !(x.topicId === topicId && x.blockId === activeSyllabusRecord.blockId))
        .concat(saved);
    } else {
      DB.questions.push(...saved);
    }

    setQuestions({
      prelab: newQuestions.prelab,
      inlab: newQuestions.inlab,
      postlab: newQuestions.postlab,
    });

    // Update syllabus lab document
    const combinedSyllabusLab = {
      header: parsed.header,
      labMeta: {
        ...parsed.labMeta,
        week: activeSyllabusRecord.week,
        assessmentTask: activeSyllabusRecord.assessmentTask,
        topic: activeSyllabusRecord.topic,
        subtopics: activeSyllabusRecord.subtopics,
        learningObjectives: activeSyllabusRecord.los,
        labHours: activeSyllabusRecord.labHours,
      },
      preLab: newQuestions.prelab,
      inLab: newQuestions.inlab,
      postLab: newQuestions.postlab,
      rubric: parsed.rubric,
      validation: responseData.validation || null,
    };

    topic.syllabusLab = combinedSyllabusLab;
    topic.header = combinedSyllabusLab.header;
    topic.labMeta = combinedSyllabusLab.labMeta;
    topic.rubric = combinedSyllabusLab.rubric;

    const topicIdx = DB.topics.findIndex((t) => t.id === topicId);
    if (topicIdx !== -1) {
      DB.topics[topicIdx] = {
        ...DB.topics[topicIdx],
        syllabusLab: combinedSyllabusLab,
        header: combinedSyllabusLab.header,
        labMeta: combinedSyllabusLab.labMeta,
        rubric: combinedSyllabusLab.rubric,
      };
    }
    flush();

    // Save week-specific manual to Firestore
    if (activeSyllabusRecord.blockId) {
      try {
        await saveLabManual(subject.code, activeSyllabusRecord.blockId, {
          labFocus: activeSyllabusRecord.topic,
          preLab: newQuestions.prelab,
          inLab: newQuestions.inlab,
          postLab: newQuestions.postlab,
          header: parsed.header,
          labMeta: combinedSyllabusLab.labMeta,
          rubric: parsed.rubric,
          status: "draft",
          validation: responseData.validation || null,
        });

        // Update local block status
        setSyllabusBlocks((prev) =>
          prev.map((b) => (b.blockId === activeSyllabusRecord.blockId ? { ...b, manualStatus: "draft" } : b))
        );
      } catch (fsErr) {
        console.warn("Firestore saveLabManual warning:", fsErr);
      }
    }

    // Sync to DB.manuals for the Lab Manuals page
    if (!DB.manuals) DB.manuals = [];
    const manualKey = `${subject.code}_${activeSyllabusRecord.blockId || activeSyllabusRecord.week}`;
    const mIdx = DB.manuals.findIndex(
      (m) =>
        m.id === manualKey ||
        (m.subjectCode === subject.code && m.blockId === activeSyllabusRecord.blockId)
    );
    const manualEntry = {
      id: manualKey,
      subjectCode: subject.code,
      blockId: activeSyllabusRecord.blockId,
      week: activeSyllabusRecord.week,
      topic: activeSyllabusRecord.topic,
      subtopics: activeSyllabusRecord.subtopics,
      los: activeSyllabusRecord.los,
      cos: activeSyllabusRecord.cos,
      labHours: activeSyllabusRecord.labHours,
      preLab: newQuestions.prelab,
      inLab: newQuestions.inlab,
      postLab: newQuestions.postlab,
      header: parsed.header,
      rubric: parsed.rubric,
      status: "draft",
      validation: responseData.validation || null,
      updatedAt: new Date().toISOString(),
    };
    if (mIdx >= 0) DB.manuals[mIdx] = manualEntry;
    else DB.manuals.push(manualEntry);

    // Sync to Firestore DB
    try {
      await persist();
    } catch (persistErr) {
      console.warn("Firestore persist warning:", persistErr);
    }

    const auditBadge = responseData.validation?.verdict === "pass" ? " [Topic Alignment: 100% PASSED]" : "";
    setStatus(
      `Generated & saved ${saved.length} items for ${activeSyllabusRecord.week}! (Pre-Lab: ${LAB_POINTS.PRE_LAB} pts, In-Lab: ${LAB_POINTS.IN_LAB} pts, Post-Lab: ${LAB_POINTS.POST_LAB} pts)${auditBadge}`
    );
    setGenerating(false);
    forceUpdate((n) => n + 1);
  };

  const deleteQ = async (phase, q) => {
    DB.questions = DB.questions.filter(x => x.id !== q.id);
    setQuestions(prev => ({ ...prev, [phase]: prev[phase].filter(x => x.id !== q.id) }));

    if (currentTopic && currentTopic.syllabusLab) {
      const key = phase === "prelab" ? "preLab" : phase === "inlab" ? "inLab" : "postLab";
      if (Array.isArray(currentTopic.syllabusLab[key])) {
        currentTopic.syllabusLab[key] = currentTopic.syllabusLab[key].filter(
          item => item.id !== q.id && item.question !== q.question
        );
      }
      try { await persist(); } catch (e) { /* ignore */ }
    }
    setDeleteQConfirm(null);
  };

  const publish = async () => {
    DB.topics = DB.topics.map(t => t.id === topicId ? { ...t, status: "published" } : t);
    try { await persist(); } catch (e) { /* ignore */ }
    forceUpdate(n => n + 1);
  };

  const isHardwareCourse = /robot|hardware|circuit|sensor|arduino|microcontroller|embedded/i.test(
    `${subject.code} ${subject.name} ${topic.title}`
  );

  const phaseInfo = [
    { key: "prelab", label: "Pre-Lab", desc: "Prior knowledge checks before the lab (Introduce level).", defaultType: "multiple_choice" },
    { key: "inlab", label: "In-Lab", desc: "Numbered step-by-step hands-on procedures with expected outputs.", defaultType: "practical" },
    { key: "postlab", label: "Post-Lab", desc: "Evaluation & critical analysis reflections.", defaultType: "essay" },
  ];

  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="topics" onNav={setPage} />
      <main className="main fade-in">
        {/* Navigation Breadcrumb */}
        <div className="txs tm mb16 fac gap8">
          <span onClick={() => setPage("topics")} style={{ color: "var(--t2)", cursor: "pointer" }}>Lab Topics</span>
          <span>›</span>
          <span className="fw7">{topic.title}</span>
        </div>

        {/* Topic Quick Action & Status Card */}
        <div className="card mb20">
          <div className="card-b" style={{ padding: "18px 22px" }}>
            <div className="fb gap16" style={{ flexWrap: "wrap", alignItems: "center" }}>
              <div>
                <span className="badge b-blue mb8">{subject.code === subject.name || !subject.name ? subject.code : `${subject.code} — ${subject.name}`}</span>
                <h2 style={{ margin: "6px 0 5px" }}>{topic.title}</h2>
                <p className="ts tl">
                  {topic.fileName ||
                  topic.sourceContent ||
                  topic.description?.startsWith("Reference File:") ||
                  (topic.description && topic.description.length > 280)
                    ? "Reference material uploaded by instructor."
                    : topic.description}
                </p>
                {topic.fileName ? (
                  <span className="badge b-purple mt8">Reference File: {topic.fileName}</span>
                ) : (topic.description?.startsWith("Reference File:") || topic.sourceContent) ? (
                  <span className="badge b-purple mt8">Reference File: {topic.description?.startsWith("Reference File:") ? topic.description.replace(/^Reference File:\s*/, "").split(" (")[0] : "Uploaded reference material"}</span>
                ) : null}

                {/* Topic Curriculum Standards Preview */}
                <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(30, 58, 138, 0.04)", borderRadius: 8, border: "1px solid rgba(30, 58, 138, 0.12)" }}>
                  <div className="grid2" style={{ gap: 14 }}>
                    <div>
                      <div style={{ fontSize: ".76rem", fontWeight: 700, color: "var(--p)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                        <span></span>
                        <span>Course Learning Outcomes ({topicCOs.length} COs)</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 16, fontSize: ".76rem", color: "var(--t2)", lineHeight: 1.45 }}>
                        {topicCOs.map((co, i) => <li key={i}>{co}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div style={{ fontSize: ".76rem", fontWeight: 700, color: "var(--s)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                        <span></span>
                        <span>Learning Objectives ({topicLOs.length} LOs)</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 16, fontSize: ".76rem", color: "var(--t2)", lineHeight: 1.45 }}>
                        {topicLOs.slice(0, 4).map((lo, i) => <li key={i}>{lo}</li>)}
                        {topicLOs.length > 4 && <li style={{ listStyleType: "none", color: "var(--tm)", fontStyle: "italic", marginTop: 2 }}>+{topicLOs.length - 4} more objectives...</li>}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ flexShrink: 0 }}>
                {currentTopic && currentTopic.status === "published" ? (
                  <span className="badge b-green" style={{ padding: "8px 14px", fontSize: ".85rem" }}>● Published</span>
                ) : (
                  <button
                    className="btn btn-success btn-sm"
                    onClick={publish}
                    disabled={auditValidation?.verdict === "reject"}
                    title={auditValidation?.verdict === "reject" ? "Publishing blocked: Topic alignment audit failed. Please regenerate." : ""}
                    style={{ opacity: auditValidation?.verdict === "reject" ? 0.5 : 1 }}
                  >
                    Publish Topic
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* AI Syllabus Generation Card with Inputs */}
        <div className="card mb20">
          <div className="card-h">
            <div>
              <h3 style={{ margin: 0 }}>Generate Syllabus-Aligned Laboratory Activities</h3>
              <p className="txs tl mt4">
                Generates activities aligned to the official STI WNU BSIT Course Content syllabus table with Learning Objectives, Course Outcomes (CO), procedural steps with expected outputs, and grading rubrics.
              </p>
            </div>
          </div>
          <div className="card-b">
            {/* Auto-detection notification badge if match was detected */}
            {detectedMatch && detectedMatch.block && (
              <div
                className="alert al-info fac gap12 mb16"
                style={{
                  background: "#EFF6FF",
                  border: "1px solid #3B82F6",
                  borderRadius: 8,
                  padding: "10px 14px",
                }}
              >
                <span style={{ fontSize: "1.2rem" }}></span>
                <div style={{ flex: 1, fontSize: "0.85rem" }}>
                  <strong>Reference File Matched:</strong> Detected {detectedMatch.block.weekLabel} — {detectedMatch.block.topic}
                </div>
                {!selectedBlockId && (
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => {
                      setSelectedBlockId(detectedMatch.block.blockId);
                      setManualBlockOverride(true);
                    }}
                    style={{ whiteSpace: "nowrap" }}
                  >
                    Select Detected Block
                  </button>
                )}
              </div>
            )}

            {/* Conflict Warning Banner when Single Source of Truth Validation Fails */}
            {!validationResult.isValid && (
              <div
                className="alert mb16"
                style={{
                  background: "#FEF2F2",
                  border: "2px solid #EF4444",
                  borderRadius: 8,
                  padding: "16px 18px",
                  color: "#991B1B",
                }}
              >
                <div className="fb fac mb8" style={{ flexWrap: "wrap", gap: 8 }}>
                  <div className="fac gap8 fw7" style={{ fontSize: "1rem" }}>
                    <span></span>
                    <span>Syllabus Cross-Contamination / Validation Conflict Detected</span>
                  </div>
                  {confirmedSyllabus && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{
                        borderColor: "#EF4444",
                        color: "#B91C1C",
                        background: "#FFF",
                        fontWeight: 700,
                      }}
                      onClick={() => setShowReviewModal(true)}
                    >
                      Review & Fix in Syllabus
                    </button>
                  )}
                </div>
                <p className="txs" style={{ margin: "0 0 10px", lineHeight: 1.5 }}>
                  The current syllabus record conflicts with course domain boundaries or contains invalid week numbers. Generation is blocked to prevent mixing topics:
                </p>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: "0.85rem", lineHeight: 1.5 }}>
                  {validationResult.conflicts.map((c, i) => (
                    <li key={i}>
                      <strong>{c.field.toUpperCase()}:</strong> {c.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Read-Only Scope Preview Card */}
            {activeSyllabusBlock && (
              <div
                className="mb16 p14"
                style={{
                  background: "#F8FAFC",
                  borderRadius: 8,
                  border: "1px solid #CBD5E1",
                  fontSize: "0.85rem",
                }}
              >
                <div className="fb fac mb8" style={{ flexWrap: "wrap", gap: 8 }}>
                  <div className="fac gap8">
                    <span className="badge b-blue fw7">
                      {subject.code} • {activeSyllabusRecord.week}
                    </span>
                    <span className="badge b-gray">{activeSyllabusRecord.labHours} Lab Hours</span>
                    <span className="badge b-purple">{activeSyllabusRecord.assessmentTask}</span>
                  </div>
                  <div className="txs tm">
                    Export Target:{" "}
                    <code>
                      {subject.code}_{formatWeekLabelForFilename(activeSyllabusRecord.week)}_LabManual.docx
                    </code>
                  </div>
                </div>

                <div style={{ marginBottom: 6 }}>
                  <strong>Scope Topic:</strong> {activeSyllabusRecord.topic}
                </div>

                {activeSyllabusRecord.subtopics?.length > 0 && (
                  <div className="txs tm" style={{ marginBottom: 6 }}>
                    <strong>Subtopics:</strong> {activeSyllabusRecord.subtopics.join(" • ")}
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div style={{ background: "#EFF6FF", padding: "8px 12px", borderRadius: 6, border: "1px solid #DBEAFE" }}>
                    <div style={{ fontWeight: 700, color: "#1D4ED8", fontSize: "0.78rem", marginBottom: 4 }}>
                      Mapped Course Outcomes ({activeSyllabusRecord.cos.length})
                    </div>
                    <div className="txs" style={{ color: "#1E3A8A" }}>
                      {activeSyllabusRecord.cos.join(", ")}
                    </div>
                  </div>

                  <div style={{ background: "#F0FDF4", padding: "8px 12px", borderRadius: 6, border: "1px solid #DCFCE7" }}>
                    <div style={{ fontWeight: 700, color: "#15803D", fontSize: "0.78rem", marginBottom: 4 }}>
                      Topic Learning Objectives ({activeSyllabusRecord.los.length})
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 14, fontSize: "0.75rem", color: "#166534" }}>
                      {activeSyllabusRecord.los.slice(0, 3).map((lo, i) => (
                        <li key={i}>{lo}</li>
                      ))}
                      {activeSyllabusRecord.los.length > 3 && (
                        <li style={{ listStyleType: "none", fontStyle: "italic" }}>
                          +{activeSyllabusRecord.los.length - 3} more...
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Topic Alignment Audit Summary (if available) */}
            {auditValidation && (
              <div
                className={
                  "alert mb16 " + (auditValidation.verdict === "pass" ? "al-success" : "al-danger")
                }
                style={{
                  background: auditValidation.verdict === "pass" ? "#F0FDF4" : "#FEF2F2",
                  borderColor: auditValidation.verdict === "pass" ? "#86EFAC" : "#FCA5A5",
                  color: auditValidation.verdict === "pass" ? "#166534" : "#991B1B",
                  fontSize: "0.85rem",
                }}
              >
                <div className="fac gap8 fw7">
                  <span>{auditValidation.verdict === "pass" ? "" : ""}</span>
                  <span>
                    AI Stage 2 Topic Alignment Check:{" "}
                    {auditValidation.verdict === "pass" ? "PASSED" : "REJECTED"} (Score:{" "}
                    {auditValidation.topicAlignmentScore || 100}%)
                  </span>
                </div>
                {auditValidation.reason && (
                  <div className="txs mt4" style={{ lineHeight: 1.4 }}>
                    {auditValidation.reason}
                  </div>
                )}
                {auditValidation.offTopicItems?.length > 0 && (
                  <div className="txs mt4">
                    <strong>Off-topic items identified:</strong> {auditValidation.offTopicItems.join("; ")}
                  </div>
                )}
              </div>
            )}

            {status && (
              <div
                className="alert al-info mb16"
                style={{
                  background: status.startsWith("Error:") || status.includes("unreachable") || status.includes("Failed") ? "#FEF2F2" : undefined,
                  borderColor: status.startsWith("Error:") || status.includes("unreachable") || status.includes("Failed") ? "#FCA5A5" : undefined,
                  color: status.startsWith("Error:") || status.includes("unreachable") || status.includes("Failed") ? "var(--err)" : undefined,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>{status}</div>
                {(status.startsWith("Error:") || status.includes("unreachable") || status.includes("Failed")) && !generating && (
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={generateAll}
                    style={{ borderColor: "#DC2626", color: "#DC2626", fontWeight: 700, background: "#FFF" }}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* Select Syllabus File above Generate button */}
            <div className="mb16">
              <div className="fb fac mb6" style={{ gap: 8, flexWrap: "wrap" }}>
                <label
                  htmlFor="select-syllabus-file-dropdown"
                  className="txs fw7 uppercase tm block"
                  style={{ letterSpacing: "0.5px" }}
                >
                  Select Syllabus File <span style={{ color: "var(--err, #DC2626)" }}>*</span>
                </label>
                <div className="fac gap8">
                  <label
                    className="btn btn-outline btn-xs"
                    style={{ fontWeight: 700, padding: "4px 10px", fontSize: "0.75rem", cursor: parsingTopicBlocks ? "not-allowed" : "pointer", margin: 0 }}
                    title="Upload a PDF, DOCX, or TXT syllabus file"
                  >
                    {parsingTopicBlocks ? "Parsing..." : "+ Upload Syllabus File"}
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleUploadNewSyllabusFile}
                      disabled={parsingTopicBlocks}
                      style={{ display: "none" }}
                    />
                  </label>
                  {confirmedSyllabus && (
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => setShowReviewModal(true)}
                      style={{ fontWeight: 700, padding: "4px 10px", fontSize: "0.75rem" }}
                      title="Review parsed syllabus week blocks"
                    >
                      View Syllabus ({syllabusBlocks.length} weeks)
                    </button>
                  )}
                </div>
              </div>

              <select
                id="select-syllabus-file-dropdown"
                className="form-control"
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 600,
                  padding: "10px 14px",
                  border: selectedSyllabusKey ? "2px solid #2563EB" : "2px solid #CBD5E1",
                  borderRadius: 8,
                  backgroundColor: "#FFFFFF",
                  width: "100%",
                }}
                value={selectedSyllabusKey}
                onChange={(e) => handleSelectSyllabusFile(e.target.value)}
                disabled={parsingTopicBlocks}
              >
                {syllabusFileOptions.length === 0 ? (
                  <option value="">No syllabus file uploaded yet — click "+ Upload Syllabus File" above</option>
                ) : (
                  syllabusFileOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))
                )}
              </select>

              {syllabusBlocks.length > 1 && (
                <div className="mt10">
                  <label
                    htmlFor="select-week-block-dropdown"
                    className="txs fw7 uppercase tm block mb4"
                    style={{ letterSpacing: "0.5px" }}
                  >
                    Week in Selected Syllabus ({syllabusBlocks.length} weeks found)
                  </label>
                  <select
                    id="select-week-block-dropdown"
                    className="form-control"
                    style={{
                      fontSize: "0.9rem",
                      fontWeight: 600,
                      padding: "8px 12px",
                      border: "1.5px solid #CBD5E1",
                      borderRadius: 8,
                      backgroundColor: "#FFFFFF",
                      width: "100%",
                    }}
                    value={selectedBlockId || ""}
                    onChange={(e) => {
                      setSelectedBlockId(e.target.value || null);
                      setManualBlockOverride(true);
                    }}
                  >
                    {syllabusBlocks.map((b) => {
                      const lo = b.learningObjectives?.[0];
                      const loText =
                        (typeof lo === "object" ? lo?.text : lo) ||
                        (Array.isArray(b.topics) ? b.topics.join(", ") : b.topic || "");
                      const label = b.weekLabel.startsWith("Week")
                        ? b.weekLabel
                        : `Weeks ${b.weekLabel}`;
                      return (
                        <option key={b.blockId} value={b.blockId}>
                          {label} — {loText}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Lecture block toggle if selected block is categorized as lecture */}
              {activeSyllabusBlock?.type === "lecture" && (
                <div
                  className="alert fac gap12 mt10"
                  style={{
                    background: "#F0FDF4",
                    border: "1px solid #86EFAC",
                    borderRadius: 8,
                    padding: "8px 12px",
                  }}
                >
                  <span style={{ fontSize: "1.1rem" }}></span>
                  <div style={{ flex: 1, fontSize: "0.82rem" }}>
                    <strong style={{ color: "#166534" }}>
                      Lecture / Theory Block ({activeSyllabusBlock.weekLabel}):
                    </strong>{" "}
                    This block is categorized as lecture in the syllabus.
                  </div>
                  <label
                    className="fac gap6"
                    style={{
                      cursor: "pointer",
                      fontWeight: 600,
                      fontSize: ".82rem",
                      color: "#15803D",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={generateActivitySheet}
                      onChange={(e) => setGenerateActivitySheet(e.target.checked)}
                    />
                    <span>Generate activity sheet instead</span>
                  </label>
                </div>
              )}
            </div>

            <button
              className="btn btn-primary btn-lg btn-full"
              onClick={() => {
                const isExisting =
                  activeSyllabusBlock?.manualStatus === "published" ||
                  activeSyllabusBlock?.manualStatus === "draft" ||
                  topic.status === "published" ||
                  questions.prelab.length > 0;
                if (isExisting) {
                  setShowOverwriteModal(true);
                  return;
                }
                generateAll();
              }}
              disabled={
                generating ||
                (syllabusBlocks.length > 0 && !selectedBlockId) ||
                !validationResult.isValid
              }
              style={{
                fontWeight: 700,
                opacity:
                  (syllabusBlocks.length > 0 && !selectedBlockId) || !validationResult.isValid || generating
                    ? 0.6
                    : 1,
              }}
            >
              {generating ? (
                <>
                  <Spinner /> Generating Syllabus-Aligned Pre-Lab, In-Lab & Post-Lab...
                </>
              ) : (
                "Generate Pre-Lab, In-Lab & Post-Lab"
              )}
            </button>

            {syllabusBlocks.length > 0 && !selectedBlockId && (
              <div className="txs tm mt6 text-center" style={{ color: "#DC2626", fontWeight: 600 }}>
                Please select a week-block above to enable generation.
              </div>
            )}

            {!validationResult.isValid && (
              <div className="txs tm mt6 text-center" style={{ color: "#DC2626", fontWeight: 600 }}>
                Generation disabled: Resolve syllabus conflicts above first.
              </div>
            )}

            <div className="alert al-info" style={{ margin: "16px 0 0" }}>
              <strong>Syllabus Alignment:</strong> Total points are structured as Pre-Lab ({LAB_POINTS.PRE_LAB} pts), In-Lab ({LAB_POINTS.IN_LAB} pts), and Post-Lab ({LAB_POINTS.POST_LAB} pts). Generating for a week-block creates a dedicated laboratory manual.
            </div>
          </div>
        </div>

        {/* Overwrite Confirmation Modal */}
        {showOverwriteModal && (
          <div
            className="modal-backdrop"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              className="card"
              style={{
                maxWidth: 500,
                width: "100%",
                borderRadius: 12,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div
                className="card-h fb fac"
                style={{ borderBottom: "1px solid #E2E8F0", backgroundColor: "#FEF2F2", padding: "16px 20px" }}
              >
                <div className="fac gap8">
                  <span></span>
                  <h3 style={{ margin: 0, color: "#DC2626", fontSize: "1.1rem" }}>Overwrite Existing Manual?</h3>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowOverwriteModal(false)} aria-label="Close overwrite warning dialog">
                  ×
                </button>
              </div>
              <div className="card-b" style={{ padding: "20px 24px" }}>
                <p style={{ margin: "0 0 12px", lineHeight: 1.5 }}>
                  A manual already exists for{" "}
                  <strong>
                    {activeSyllabusBlock
                      ? `${activeSyllabusBlock.weekLabel} — ${activeSyllabusBlock.topic}`
                      : topic.title}
                  </strong>{" "}
                  with status '{activeSyllabusBlock?.manualStatus || topic.status || "draft"}'.
                </p>
                <p className="txs tm" style={{ margin: "0 0 20px", color: "#64748B", lineHeight: 1.5 }}>
                  Re-generating will replace all Pre-Lab, In-Lab, and Post-Lab activities for this week-block with newly synthesized activities. Are you sure you want to proceed?
                </p>
                <div className="fac gap12" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowOverwriteModal(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      setShowOverwriteModal(false);
                      generateAll();
                    }}
                  >
                    Confirm & Overwrite
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Only show manual preview & export controls once a block is selected and generated */}
        {selectedBlockId && (questions.prelab.length > 0 || questions.inlab.length > 0 || questions.postlab.length > 0) && (
          <>
            <LabSheetHeader
              header={
                currentTopic?.header || {
                  courseCode: activeSyllabusRecord.courseCode,
                  courseTitle: activeSyllabusRecord.courseTitle,
                  credit: activeSyllabusRecord.credit,
                  prerequisite: activeSyllabusRecord.prerequisite,
                }
              }
              labMeta={
                currentTopic?.labMeta || {
                  week: activeSyllabusRecord.week,
                  assessmentTask: activeSyllabusRecord.assessmentTask,
                  topic: activeSyllabusRecord.topic,
                  subtopics: activeSyllabusRecord.subtopics,
                  learningObjectives: activeSyllabusRecord.los,
                  labHours: activeSyllabusRecord.labHours,
                }
              }
              defaultSubject={subject}
              defaultTopic={topic}
            />

        {/* Offline Browser Export Controls Panel */}
        <div className="card mb20" style={{ border: "1.5px solid var(--b1)", background: "#F8FAFC" }}>
          <div className="card-b" style={{ padding: "18px 22px" }}>
            <div className="fb gap16" style={{ flexWrap: "wrap", alignItems: "center" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: "1.3rem" }}></span>
                  <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Offline Browser Export (Official STI WNU Lab Manual)</h3>
                </div>
                <p className="txs tl" style={{ margin: 0 }}>
                  Export official STI WNU laboratory manuals (formal black bordered tables, #FFFF00 yellow headers, rubric, and 4-column signature block).
                </p>
              </div>

              {/* Copy Toggle & Vision/Mission Checkbox */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                {/* Student vs. Instructor copy toggle */}
                <div style={{ display: "flex", background: "var(--b0)", padding: 3, borderRadius: "var(--r2)" }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      background: isInstructorCopy ? "var(--p)" : "transparent",
                      color: isInstructorCopy ? "#fff" : "var(--t1)",
                      border: "none",
                      padding: "6px 14px",
                      borderRadius: "var(--r1)",
                      fontWeight: 600,
                    }}
                    onClick={() => setIsInstructorCopy(true)}
                  >
                    Instructor Copy
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      background: !isInstructorCopy ? "var(--p)" : "transparent",
                      color: !isInstructorCopy ? "#fff" : "var(--t1)",
                      border: "none",
                      padding: "6px 14px",
                      borderRadius: "var(--r1)",
                      fontWeight: 600,
                    }}
                    onClick={() => setIsInstructorCopy(false)}
                  >
                    Student Copy
                  </button>
                </div>

                {/* Include STI Vision/Mission toggle */}
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: ".83rem", fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={includeVisionMission}
                    onChange={(e) => setIncludeVisionMission(e.target.checked)}
                    style={{ cursor: "pointer", width: 16, height: 16 }}
                  />
                  <span>Include STI Vision/Mission</span>
                </label>
              </div>
            </div>

            {/* Complete Manual Export Buttons */}
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--b0)", display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <span className="txs tm" style={{ fontWeight: 700 }}>Complete Manual:</span>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleExportPdf("complete")}
                disabled={exporting}
                style={{ fontWeight: 700 }}
              >
                Export Complete Manual (PDF)
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => handlePrintPreview("complete")}
                disabled={exporting}
                style={{ fontWeight: 700, background: "#fff" }}
                title="Open printable PDF directly in a new tab"
              >
                Print / Preview PDF
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => handleExportDocx("complete")}
                disabled={exporting}
                style={{ fontWeight: 700, background: "#fff" }}
              >
                Export Complete Manual (Word .docx)
              </button>
              <span className="txs tl" style={{ marginLeft: "auto", fontStyle: "italic" }}>
                {isInstructorCopy ? "Includes model answers and answer key" : "Blank answer spaces for student completion"}
              </span>
            </div>
          </div>
        </div>

        {/* Three Question / Activity Sections */}
        {phaseInfo.map(({ key, label, desc }) => (
          <div key={key} className="card mb20">
            <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h3 style={{ margin: 0 }}>{label} Activities</h3>
                <p className="txs tl mt4">{desc}</p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                {auditValidation && (
                  <span
                    className={"badge " + (auditValidation.verdict === "pass" ? "b-green" : "b-amber")}
                    style={{ fontSize: ".72rem", fontWeight: 700 }}
                  >
                    {auditValidation.verdict === "pass"
                      ? `Topic Alignment: ${auditValidation.topicAlignmentScore || 100}%`
                      : `Alignment: ${auditValidation.topicAlignmentScore || 0}%`}
                  </span>
                )}
                <span className="badge b-purple">
                  {key === "prelab" ? `${LAB_POINTS.PRE_LAB} pts total` : key === "inlab" ? `${LAB_POINTS.IN_LAB} pts total` : `${LAB_POINTS.POST_LAB} pts total`}
                </span>
                <span className="badge b-blue">{questions[key].length} item{questions[key].length !== 1 ? "s" : ""}</span>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "4px 9px", fontSize: ".75rem" }}
                  title={`Export ${label} as PDF`}
                  onClick={() => handleExportPdf(key)}
                  disabled={exporting || questions[key].length === 0}
                >
                  PDF
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "4px 9px", fontSize: ".75rem" }}
                  title={`Export ${label} as Word (.docx)`}
                  onClick={() => handleExportDocx(key)}
                  disabled={exporting || questions[key].length === 0}
                >
                  Word
                </button>
              </div>
            </div>

            <div className="card-b">
              {questions[key].length === 0 ? (
                <div className="empty" style={{ padding: "28px 20px" }}>
                  <div className="ei" style={{ fontSize: 30 }}></div>
                  <p>No questions yet. Click Generate above to create syllabus-aligned activities.</p>
                </div>
              ) : (
                questions[key].map((q, i) => (
                  <div key={q.id} className="qcard" style={{ border: "1px solid var(--b0)", borderRadius: "var(--r2)", marginBottom: 14 }}>
                    <div className="fb gap12" style={{ alignItems: "flex-start" }}>
                      <div style={{ flex: 1 }}>
                        {/* Item Meta Badges: CO Tag, Points, Step, Mapped LO */}
                        <div className="fac gap8 mb8" style={{ flexWrap: "wrap" }}>
                          <div className="qnum" style={{ margin: 0, minWidth: 32, textAlign: "center" }}>
                            {key === "inlab" ? `Step ${q.step || i + 1}` : i + 1}
                          </div>
                          {q.co && (
                            <span className="badge b-purple" style={{ fontWeight: 800, fontSize: ".72rem" }}>
                              {q.co.startsWith("CO") ? q.co : `CO${q.co}`}
                            </span>
                          )}
                          <span className="badge b-blue" style={{ fontSize: ".72rem" }}>
                            {q.points || 1} pt{q.points > 1 ? "s" : ""}
                          </span>
                          {q.type && (
                            <span className="badge b-gray" style={{ fontSize: ".7rem", textTransform: "capitalize" }}>
                              {q.type.replace(/_/g, " ")}
                            </span>
                          )}
                          {q.mappedLO && (
                            <span
                              className="badge b-gray"
                              style={{
                                fontSize: ".7rem",
                                maxWidth: 280,
                                textOverflow: "ellipsis",
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                              }}
                              title={`Mapped LO: ${q.mappedLO}`}
                            >
                              {q.mappedLO}
                            </span>
                          )}
                        </div>

                        {/* Question / Task Text */}
                        <div className="qtxt" style={{ fontSize: ".92rem", fontWeight: 600, color: "var(--t0)" }}>
                          {q.task || q.question}
                        </div>

                        {/* In-Lab Concrete Step Deliverable, Input Data & Expected Output */}
                        {key === "inlab" && (q.deliverable || q.inputData || q.expectedOutput) && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: "9px 13px",
                              background: "var(--px)",
                              border: "1px solid var(--b1)",
                              borderRadius: "var(--r1)",
                              fontSize: ".82rem",
                              display: "flex",
                              flexDirection: "column",
                              gap: 4,
                            }}
                          >
                            {q.deliverable && (
                              <div>
                                <strong style={{ color: "var(--p)" }}>Deliverable:</strong>{" "}
                                <span style={{ color: "var(--t0)" }}>{q.deliverable}</span>
                              </div>
                            )}
                            {q.inputData && (
                              <div>
                                <strong style={{ color: "var(--s)" }}>Input / Setup:</strong>{" "}
                                <span style={{ color: "var(--t0)" }}>{q.inputData}</span>
                              </div>
                            )}
                            {q.expectedOutput && (
                              <div>
                                <strong style={{ color: "var(--ok)" }}>Expected Output:</strong>{" "}
                                <span style={{ color: "var(--t0)" }}>{q.expectedOutput}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Multiple Choice Options Display */}
                        {q.type === "multiple_choice" && (q.options || q.choices) && (() => {
                          const norm = sortAndNormalizeChoices(q.options || q.choices, q.answer);
                          return (
                            <div style={{ marginTop: 10 }}>
                              {Object.entries(norm.options).map(([k, v]) => {
                                const isCorrect = String(k).toLowerCase() === String(norm.answer).toLowerCase();
                                return (
                                  <div
                                    key={k}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                      padding: "6px 12px",
                                      borderRadius: 6,
                                      fontSize: ".8rem",
                                      marginBottom: 4,
                                      background: isCorrect ? "#F0FDF4" : "var(--bgl)",
                                      border: "1px solid " + (isCorrect ? "#86EFAC" : "var(--b0)"),
                                      color: isCorrect ? "var(--ok)" : "var(--t1)",
                                      fontWeight: isCorrect ? 600 : 400,
                                    }}
                                  >
                                    <span style={{ fontWeight: 700, width: 18 }}>{k.toUpperCase()}.</span>
                                    <span>{v}</span>
                                    {isCorrect && <span style={{ marginLeft: "auto", fontWeight: 700 }}>Correct</span>}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}

                        {/* Model Answer / Evaluation Criteria Display */}
                        {q.type !== "multiple_choice" && q.answer && key !== "inlab" && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: "9px 12px",
                              background: "#F0FDF4",
                              border: "1px solid #86EFAC",
                              borderRadius: 7,
                              fontSize: ".8rem",
                              color: "var(--ok)",
                            }}
                          >
                            <strong>Model Answer / Rubric Expectation:</strong> {q.answer}
                          </div>
                        )}
                      </div>

                      <button
                        className="btn btn-danger btn-sm"
                        style={{ flexShrink: 0, padding: "5px 10px" }}
                        onClick={() => setDeleteQConfirm({ phase: key, q })}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}

        {/* Collapsed Grading Rubric Card at the Bottom */}
        <GradingRubricCard
          rubric={currentTopic?.rubric || currentTopic?.syllabusLab?.rubric}
          isHardware={isHardwareCourse}
        />
      </>
    )}

    {/* Mandatory Review Modal for Syllabus Week Blocks */}
    {showReviewModal && confirmedSyllabus && (
      <SyllabusReviewModal
        isOpen={true}
        onClose={() => setShowReviewModal(false)}
        parsedSyllabus={confirmedSyllabus}
        subjectCode={subject?.code}
        onConfirm={async (confirmed) => {
          if (subject) {
            subject.confirmedSyllabus = confirmed;
            const idx = DB.subjects.findIndex((s) => s.id === subject.id);
            if (idx !== -1) DB.subjects[idx] = { ...subject, confirmedSyllabus: confirmed };
            try { await persist(); } catch (e) { /* ignore */ }
          }
          setShowReviewModal(false);
        }}
      />
    )}

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          open={!!deleteQConfirm}
          onClose={() => setDeleteQConfirm(null)}
          onConfirm={() => deleteQ(deleteQConfirm.phase, deleteQConfirm.q)}
          title="Delete this question?"
          message="This item will be permanently removed from the activity. Any students who already submitted answers to it will keep their existing record, but the question won't appear for future attempts."
          confirmLabel="Delete Question"
          danger
        />
      </main>
    </div>
  );
}
