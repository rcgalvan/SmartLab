import { useState, useEffect, useCallback, useMemo } from "react";
import AppIcon from "./common/AppIcon";
import { getAllCourses, getCourseByCode, getWeekBlock } from "../constants/courseSyllabusData";
import {
  fetchCourses,
  fetchWeekBlocks,
  fetchWeekBlocksWithStatus,
  fetchLabManual,
  saveLabManual,
  publishLabManual,
  unpublishLabManual,
  detectWeekBlockFromReference,
} from "../services/courseWeekBlocksService";
import { generateWeekBlockManual } from "../agent";
import { generateAlignedManualForBlock } from "../services/manualTemplateGenerator";
import { validateLabManualQuality } from "../services/manualValidation";
import { logAudit } from "../utils/constants";
import { exportLabToPdf, exportLabToDocx, formatWeekLabelForFilename } from "../services/labExportService";
import Sidebar from "./Sidebar";
import BackButton from "./common/BackButton";
import { useRouter } from "../hooks/useRouter";
import { ROUTES } from "../routes/routeConfig";
import InstructorManualEditor from "./manual/InstructorManualEditor";
import COSC1003ManualDocument from "./manual/COSC1003ManualDocument";
import {
  compileWeeklyManuals,
  saveCompilationRecord,
  fetchCompilationRecord,
} from "../services/manualCompilationService";
import SchoolYearFilter from "./common/SchoolYearFilter";
import { getActiveSchoolYear, DB, subscribeDB, getFacultySubjects } from "../dataLayer";

/* ── colour palette icons for courses without a cover ── */
const COVER_PALETTES = [
  { bg: "linear-gradient(135deg,#1E3A8A,#2563EB)", icon: "cpu" },
  { bg: "linear-gradient(135deg,#7C3AED,#A855F7)", icon: "lock" },
  { bg: "linear-gradient(135deg,#0891B2,#22D3EE)", icon: "globe" },
  { bg: "linear-gradient(135deg,#059669,#34D399)", icon: "shield" },
  { bg: "linear-gradient(135deg,#B45309,#F59E0B)", icon: "settings" },
  { bg: "linear-gradient(135deg,#DC2626,#F87171)", icon: "radio" },
  { bg: "linear-gradient(135deg,#4338CA,#818CF8)", icon: "brain" },
];

import { INSTRUCTOR_SIDEBAR_ITEMS } from "../constants/sidebarConfig";

/* ── CSS injected once ── */
const MANUALS_STYLE = `
:root {
  --sl-card-radius: 16px;
  --sl-card-shadow: 0 2px 12px rgba(0,0,0,.07);
  --sl-card-shadow-hover: 0 8px 28px rgba(0,0,0,.12);
  --sl-blue: #2563EB;
  --sl-blue-light: #EFF6FF;
  --sl-green: #16A34A;
  --sl-green-light: #DCFCE7;
  --sl-gray-bg: #F1F5F9;
  --sl-gray-track: #E2E8F0;
  --sl-text: #0F172A;
  --sl-text-muted: #64748B;
  --sl-border: #E2E8F0;
  --sl-font: 'Poppins', 'Plus Jakarta Sans', sans-serif;
}

/* ── course & week-block cards grid ── */
.sl-cards-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}
@media (max-width: 1100px) { .sl-cards-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 768px)  { .sl-cards-grid { grid-template-columns: 1fr; } }

/* ── course card ── */
.sl-course-card {
  font-family: var(--sl-font);
  background: #fff;
  border-radius: var(--sl-card-radius);
  box-shadow: var(--sl-card-shadow);
  overflow: hidden;
  cursor: pointer;
  transition: transform .2s, box-shadow .2s;
  display: flex;
  flex-direction: column;
  border: 2px solid transparent;
}
.sl-course-card:hover { transform: translateY(-4px); box-shadow: var(--sl-card-shadow-hover); }
.sl-course-card.selected { border-color: var(--sl-blue); }

.sl-course-cover {
  position: relative;
  height: 0;
  padding-bottom: 56%;
  overflow: hidden;
}
.sl-course-cover img {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
}
.sl-course-cover-placeholder {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 3rem;
}
.sl-cover-code {
  position: absolute; top: 10px; left: 10px;
  background: rgba(255,255,255,.92); color: var(--sl-text);
  font-size: .72rem; font-weight: 700; padding: 3px 10px;
  border-radius: 99px; backdrop-filter: blur(4px);
  letter-spacing: .03em;
}
.sl-course-body {
  padding: 14px 16px 10px; flex: 1; display: flex; flex-direction: column;
}
.sl-course-title {
  font-weight: 700; font-size: .92rem; line-height: 1.35;
  color: var(--sl-text); margin: 0 0 12px;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}

/* ── progress pill button ── */
.sl-progress-btn {
  display: flex; align-items: center; gap: 10px;
  width: 100%; padding: 9px 14px;
  border-radius: 99px; border: none; cursor: pointer;
  font-family: var(--sl-font); font-size: .82rem; font-weight: 600;
  background: var(--sl-gray-bg); color: var(--sl-text);
  transition: background .15s;
}
.sl-progress-btn:hover { background: #E2E8F0; }

/* ── circular progress ring ── */
.sl-ring { flex-shrink: 0; }
.sl-ring-track { fill: none; stroke: var(--sl-gray-track); }
.sl-ring-fill { fill: none; stroke: var(--sl-green); stroke-linecap: round;
  transition: stroke-dashoffset .6s ease; }

.sl-progress-label { flex: 1; text-align: left; }
.sl-play-icon { font-size: .95rem; }

/* ── card footer ── */
.sl-card-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 16px 12px; font-size: .76rem; color: var(--sl-text-muted);
  border-top: 1px solid var(--sl-border);
}
.sl-avatar-sm {
  width: 24px; height: 24px; border-radius: 50%; background: var(--sl-blue);
  color: #fff; font-size: .6rem; display: flex; align-items: center; justify-content: center;
  font-weight: 700;
}

/* ── pill tab switcher ── */
.sl-pill-tabs {
  display: inline-flex; background: var(--sl-gray-bg); border-radius: 99px; padding: 3px;
  gap: 4px; margin-bottom: 20px;
}
.sl-pill-tab {
  font-family: var(--sl-font); font-size: .84rem; font-weight: 600;
  padding: 7px 18px; border-radius: 99px; border: none; cursor: pointer;
  background: transparent; color: var(--sl-text-muted); transition: all .15s;
}
.sl-pill-tab.active {
  background: var(--sl-blue); color: #fff; box-shadow: 0 2px 8px rgba(37,99,235,.25);
}
.sl-pill-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 22px; height: 20px; border-radius: 10px; padding: 0 6px;
  font-size: .72rem; font-weight: 700; margin-left: 6px;
}
.sl-pill-tab.active .sl-pill-count { background: rgba(255,255,255,.25); color: #fff; }
.sl-pill-tab:not(.active) .sl-pill-count { background: var(--sl-gray-track); color: var(--sl-text-muted); }

/* ── week-block sub-header ── */
.sl-wb-header {
  display: flex; align-items: center; justify-content: space-between;
  flex-wrap: wrap; gap: 10px; margin-bottom: 18px;
}
.sl-wb-header-left { font-family: var(--sl-font); font-weight: 700; font-size: 1.1rem; color: var(--sl-text); }
.sl-wb-header-right { font-family: var(--sl-font); font-size: .85rem; font-weight: 600; color: var(--sl-green); }

/* ── week-block card ── */
.sl-wb-card {
  font-family: var(--sl-font);
  background: #fff;
  border-radius: var(--sl-card-radius);
  box-shadow: var(--sl-card-shadow);
  overflow: hidden;
  transition: transform .2s, box-shadow .2s;
  display: flex; flex-direction: column;
}
.sl-wb-card:hover { transform: translateY(-3px); box-shadow: var(--sl-card-shadow-hover); }

.sl-wb-cover {
  position: relative; height: 60px; padding-bottom: 0; overflow: hidden;
  background: linear-gradient(135deg,#1E3A8A,#3B82F6);
  display: flex; align-items: center; justify-content: center;
}
.sl-wb-cover-icon { position: absolute; font-size: 2rem; top: 50%; left: 50%; transform: translate(-50%,-50%); opacity: .3; }
.sl-wb-weeks-pill {
  position: absolute; top: 10px; left: 10px;
  background: rgba(255,255,255,.92); color: var(--sl-text);
  font-size: .72rem; font-weight: 700; padding: 3px 10px;
  border-radius: 99px;
}
.sl-wb-body {
  padding: 14px 16px 14px;
  display: flex;
  flex-direction: column;
}
.sl-wb-title {
  font-weight: 700; font-size: .88rem; line-height: 1.35;
  color: var(--sl-text); margin: 0 0 10px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  min-height: 2.4em;
}

/* ── generate / generated rectangular buttons ── */
.sl-gen-btn {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; height: 38px !important; padding: 0 16px !important;
  border-radius: 8px; border: 1px solid transparent; cursor: pointer;
  font-family: var(--sl-font); font-size: 13.5px; font-weight: 600;
  box-sizing: border-box; white-space: nowrap;
  transition: all .15s ease;
}
.sl-gen-btn:active { transform: scale(.98); }
.sl-gen-btn.sl-btn-empty {
  background: linear-gradient(180deg, #3B82F6 0%, #2563EB 100%);
  color: #fff;
  border-color: #1D4ED8;
  box-shadow: 0 2px 6px rgba(37,99,235,.28);
}
.sl-gen-btn.sl-btn-empty:hover {
  background: linear-gradient(180deg, #2563EB 0%, #1D4ED8 100%);
  box-shadow: 0 4px 10px rgba(37,99,235,.35);
}
.sl-gen-btn.sl-btn-done {
  background: linear-gradient(180deg, #F0FDF4 0%, #DCFCE7 100%);
  color: #15803D;
  border-color: #86EFAC;
  box-shadow: 0 1px 3px rgba(22,163,74,.15);
}
.sl-gen-btn.sl-btn-done:hover {
  background: #BBF7D0;
}
.sl-gen-btn.sl-btn-loading {
  background: var(--sl-gray-bg);
  color: var(--sl-text-muted);
  border-color: var(--sl-border);
  cursor: wait;
}

.sl-wb-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 16px 12px; font-size: .74rem; color: var(--sl-text-muted);
  border-top: 1px solid var(--sl-border);
}

/* ── reference file upload bar ── */
.sl-ref-upload {
  background: var(--sl-gray-bg); border: 1.5px dashed var(--sl-border);
  border-radius: 12px; padding: 14px 18px; margin-bottom: 20px;
  display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
}
.sl-ref-upload label { font-family: var(--sl-font); font-size: .84rem; font-weight: 600; color: var(--sl-text); cursor: pointer; }
.sl-ref-chip {
  display: inline-flex; align-items: center; gap: 6px;
  background: #fff; border: 1px solid var(--sl-border); border-radius: 8px;
  padding: 4px 10px; font-size: .78rem; font-weight: 500;
}

/* ── general page heading ── */
.sl-page-heading {
  font-family: var(--sl-font); font-weight: 800; font-size: 1.5rem;
  color: var(--sl-text); margin: 0 0 4px;
}
.sl-page-sub {
  font-family: var(--sl-font); font-size: .85rem; color: var(--sl-text-muted); margin: 0 0 20px;
}

/* animate pulse for generating state */
@keyframes sl-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
.sl-pulse { animation: sl-pulse 1.5s ease-in-out infinite; }

/* ── detail view ── */
.sl-detail-back {
  font-family: var(--sl-font); font-size: .88rem; font-weight: 600;
  color: var(--sl-blue); background: none; border: none; cursor: pointer;
  padding: 0; margin-bottom: 18px; display: inline-flex; align-items: center; gap: 6px;
}
.sl-detail-back:hover { text-decoration: underline; }

.sl-detail-header {
  display: flex; align-items: center; gap: 18px; flex-wrap: wrap;
  background: #fff; border-radius: var(--sl-card-radius); box-shadow: var(--sl-card-shadow);
  padding: 20px 24px; margin-bottom: 20px; font-family: var(--sl-font);
}
.sl-detail-icon-tile {
  width: 52px; height: 52px; border-radius: 12px;
  display: flex; align-items: center; justify-content: center; font-size: 1.6rem;
  flex-shrink: 0;
}
.sl-detail-info { flex: 1; min-width: 0; }
.sl-detail-code { font-size: .78rem; font-weight: 700; color: var(--sl-text-muted); letter-spacing: .04em; margin-bottom: 2px; }
.sl-detail-title { font-weight: 700; font-size: 1.12rem; color: var(--sl-text); margin: 0 0 4px; }
.sl-detail-sub { font-size: .82rem; color: var(--sl-text-muted); }
.sl-detail-ring { flex-shrink: 0; position: relative; }
.sl-detail-ring-pct {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-family: var(--sl-font); font-size: .78rem; font-weight: 700; color: var(--sl-text);
}

/* week-cards grid in detail view: 3 per row, no stretch */
.sl-wb-detail-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  align-items: start;
}
@media (max-width: 900px)  { .sl-wb-detail-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 600px)  { .sl-wb-detail-grid { grid-template-columns: 1fr; } }

`;

export function injectManualsStyle() {
  let s = document.getElementById("sl-manuals-style");
  if (!s) {
    s = document.createElement("style");
    s.id = "sl-manuals-style";
    document.head.appendChild(s);
  }
  s.textContent = MANUALS_STYLE;
}

const injectStyle = injectManualsStyle;

/* ── SVG progress ring ── */
function ProgressRing({ pct = 0, size = 26, stroke = 3 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg className="sl-ring" width={size} height={size}>
      <circle className="sl-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
      <circle
        className="sl-ring-fill"
        cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

/* ================================================================ */
/* ==================  MAIN COMPONENT  ============================ */
/* ================================================================ */
export default function InstructorManuals({
  user,
  page,
  setPage,
  sidebar,
  selectedSchoolYear,
  onSchoolYearChange,
}) {
  const router = useRouter();
  useEffect(() => { injectStyle(); }, []);

  /* ── School Year Synchronization (Locked to Super Admin active term) ── */
  const currentSY = getActiveSchoolYear();

  /* ── state ── */
  const [, forceDbUpdate] = useState(0);
  const [nonInstructorCourses, setNonInstructorCourses] = useState([]);
  const [detailCourseCode, setDetailCourseCode] = useState(null);
  const [weekBlocks, setWeekBlocks] = useState([]);
  const [activeManual, setActiveManual] = useState(null);
  const [activeTab, setActiveTab] = useState("inlab");

  const [loading, setLoading] = useState(false);
  const [generatingBlockId, setGeneratingBlockId] = useState(null);
  const [genStepText, setGenStepText] = useState("");
  const [genProgress, setGenProgress] = useState(0);
  const [saveStatus, setSaveStatus] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [failedBlock, setFailedBlock] = useState(null);

  const [uploadedFileText, setUploadedFileText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");

  const [compilationData, setCompilationData] = useState(null);
  const [compiling, setCompiling] = useState(false);
  const [showCompilationView, setShowCompilationView] = useState(false);
  const [compilationCopyMode, setCompilationCopyMode] = useState("student");
  const [savedCompilationRecord, setSavedCompilationRecord] = useState(null);

  const [courseTab, setCourseTab] = useState("enrolled"); // "enrolled" | "completed"

  const isInstructorRole = user?.role === "instructor";
  const instructorId = isInstructorRole ? (user?.id || user?.uid) : null;

  /* ── subscribe to live DB updates (matches InstructorSubjects.jsx) ── */
  useEffect(() => {
    const unsub = subscribeDB(() => {
      forceDbUpdate((n) => n + 1);
    });
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  /* ── load courses for non-instructor roles (admin/super_admin) ── */
  useEffect(() => {
    if (isInstructorRole) return;
    let active = true;
    (async () => {
      setLoading(true);
      const list = await fetchCourses(null, currentSY.id);
      if (active) {
        setNonInstructorCourses(list);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [isInstructorRole, currentSY.id]);

  const courses = isInstructorRole
    ? getFacultySubjects(instructorId, currentSY.id).map((s) => ({
        id: s.id,
        code: s.code || s.courseCode,
        courseCode: s.courseCode || s.code,
        title: s.name || s.title || s.code,
        name: s.name || s.title || s.code,
        units: s.units || s.credit || "3 Units",
        credit: s.credit || s.units || "3 Units",
        prerequisite: s.prerequisite || "None",
        description: s.description || "",
        assignedInstructor: s.assignedInstructor || s.instructorName || "Assigned Faculty",
        instructorId: s.instructorId || instructorId,
        instructorName: s.instructorName || s.assignedInstructor || "Assigned Faculty",
        academicYear: s.academicYear || s.schoolYear || s.schoolYearName || "2026–2027",
        schoolYear: s.schoolYear || s.academicYear || "2026–2027",
        schoolYearId: s.schoolYearId,
        schoolYearName: s.schoolYearName || s.academicYear || "2026–2027",
        semester: s.semester || "1st Semester",
        confirmedSyllabus: s.confirmedSyllabus || null,
        learningOutcomes: s.learningOutcomes || [],
        learningObjectives: s.learningObjectives || [],
        accessCode: s.accessCode || "—",
        status: s.status || "active",
      }))
    : nonInstructorCourses;

  /* ── access guard: ensure instructor only opens assigned courses ── */
  useEffect(() => {
    if (detailCourseCode && courses.length > 0) {
      const isAssigned = courses.some(
        (c) => c.code === detailCourseCode || c.courseCode === detailCourseCode || c.id === detailCourseCode
      );
      if (!isAssigned) {
        setDetailCourseCode(null);
        setErrorMsg(`Access restricted: ${detailCourseCode} is not assigned to you for ${currentSY.schoolYearName}.`);
      }
    }
  }, [detailCourseCode, courses, currentSY.schoolYearName]);

  /* ── load week blocks when course changes ── */
  useEffect(() => {
    if (!detailCourseCode) {
      setWeekBlocks([]);
      setCompilationData(null);
      setShowCompilationView(false);
      setSavedCompilationRecord(null);
      return;
    }
    let active = true;
    (async () => {
      setLoading(true);
      setActiveManual(null);
      setCompilationData(null);
      setShowCompilationView(false);
      const blocks = await fetchWeekBlocksWithStatus(detailCourseCode);
      if (active) {
        setWeekBlocks(blocks);
        setLoading(false);
      }
      const courseObj = courses.find((c) => c.code === detailCourseCode || c.courseCode === detailCourseCode || c.id === detailCourseCode);
      const existingComp = await fetchCompilationRecord({
        courseCode: detailCourseCode,
        schoolYearId: currentSY.id,
        semester: courseObj?.semester || "1st Semester",
      });
      if (active && existingComp) {
        setSavedCompilationRecord(existingComp);
      }
    })();
    return () => { active = false; };
  }, [detailCourseCode]);

  /* ── derived active course ── */
  const activeCourse =
    courses.find((c) => c.code === detailCourseCode || c.courseCode === detailCourseCode || c.id === detailCourseCode) ||
    getCourseByCode(detailCourseCode);

  /* compute per-course progress from DB.manuals and syllabus blocks */
  const courseProgressMap = useMemo(() => {
    const map = {};
    courses.forEach((c) => {
      const code = c.code;
      const confirmed = c.confirmedSyllabus || getCourseByCode(code);
      const totalBlocks = (confirmed?.weekBlocks || []).filter(
        (b) => b.type !== "exam" && !String(b.weeksLabel || b.weekLabel || "").toLowerCase().includes("exam")
      ).length;

      const genCount = (DB.manuals || []).filter(
        (m) =>
          ((m.courseCode && m.courseCode.toUpperCase() === code.toUpperCase()) ||
           (m.subjectCode && m.subjectCode.toUpperCase() === code.toUpperCase()) ||
           (m.subject && m.subject.toUpperCase().includes(code.toUpperCase()))) &&
          (m.status === "draft" || m.status === "published")
      ).length;

      const effectiveGen = totalBlocks > 0 ? Math.min(genCount, totalBlocks) : genCount;
      const pct = totalBlocks > 0 ? Math.round((effectiveGen / totalBlocks) * 100) : 0;
      map[code] = { pct, generated: effectiveGen, total: totalBlocks };
    });
    return map;
  }, [courses, DB.manuals]);

  /* progress for detail course */
  const detailCourseProgress = useMemo(() => {
    if (!weekBlocks.length) return { pct: 0, generated: 0, total: 0 };
    const generated = weekBlocks.filter(b => b.manualStatus === "draft" || b.manualStatus === "published").length;
    const total = weekBlocks.length;
    const pct = total > 0 ? Math.round((generated / total) * 100) : 0;
    return { pct, generated, total };
  }, [weekBlocks]);

  /* split courses into enrolled / completed */
  const enrolledCourses = courses;
  const completedCourses = courses.filter(
    (c) => (courseProgressMap[c.code]?.pct ?? 0) === 100 && (courseProgressMap[c.code]?.total ?? 0) > 0
  );

  const visibleCourses = courseTab === "enrolled" ? enrolledCourses : completedCourses;

  /* ── file upload ── */
  const handleFileUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploadedFileName(file.name);
    let text = "";
    const isDoc = file.type === "application/pdf" || file.name.endsWith(".pdf") ||
      file.name.endsWith(".docx") || file.type.includes("wordprocessingml");
    if (isDoc) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/parse-document", { method: "POST", body: fd });
        if (res.ok) { const data = await res.json(); text = data.extractedText || ""; }
      } catch (err) { console.warn("Backend parse failed:", err); }
    }
    if (!text) {
      try {
        text = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target.result || "");
          reader.onerror = () => resolve("");
          reader.readAsText(file);
        });
      } catch (e2) { text = ""; }
    }
    setUploadedFileText(text);
  };

  /* ── generation for a single block ── */
  const handleGenerate = async (block) => {
    if (!activeCourse || !block || generatingBlockId) return;

    // If block already has content, confirm overwrite
    const existingStatus = block.manualStatus;
    if (existingStatus === "draft" || existingStatus === "published") {
      if (!window.confirm(`A manual already exists for ${block.weekLabel}. Re-generate and overwrite?`)) return;
    }

    setGeneratingBlockId(block.blockId);
    setGenProgress(10);
    setErrorMsg("");
    setFailedBlock(null);
    setGenStepText("1/4 Formulating unique hands-on labFocus...");

    let progressTimer = null;
    try {
      const existingManuals = [];
      for (const blk of weekBlocks) {
        if (blk.blockId !== block.blockId) {
          try {
            const m = await fetchLabManual(detailCourseCode, blk.blockId);
            if (m && m.status !== "empty") existingManuals.push(m);
          } catch (e) { /* ignore */ }
        }
      }
      setGenProgress(25);
      setGenStepText(`2/4 Scaling activities to ${block.labHours} lab hrs...`);
      setTimeout(() => setGenStepText("3/4 Aligning questions to subtopics and COs..."), 700);
      progressTimer = setInterval(() => {
        setGenProgress((p) => (p < 85 ? Math.min(85, p + 4) : p));
      }, 450);

      let res = null;
      res = await generateWeekBlockManual({
        courseCode: activeCourse.code,
        courseTitle: activeCourse.title,
        block,
        uploadedReference: uploadedFileText,
        existingCourseManuals: existingManuals,
      });
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      setGenProgress(90);
      const usedOfflineTemplate = Boolean(res?.offlineTemplate || res?.manual?.offlineTemplate);
      setGenStepText("4/4 Running quality & uniqueness verification...");

      if (res && res.manual) {
        const validation = validateLabManualQuality(res.manual, {
          courseCode: activeCourse.code,
          topicTitle: block.topic,
        });
        const generatedManual = {
          ...res.manual,
          courseCode: activeCourse.code,
          status: "draft",
          generationMode: usedOfflineTemplate ? "manual_fallback" : "ai",
          offlineTemplate: usedOfflineTemplate,
          generatedBy: user?.name || user?.fullName || "Instructor",
          generatedAt: new Date().toISOString(),
          validationResult: validation,
          updatedAt: new Date().toISOString(),
        };
        await saveLabManual(activeCourse.code, block.blockId, generatedManual);
        setGenProgress(100);
        logAudit(
          user?.name || user?.fullName || "Instructor",
          usedOfflineTemplate ? "Created Offline Template Lab Manual Draft" : "AI-Generated Lab Manual",
          `${activeCourse.code} — ${block.weekLabel}: ${block.topic}`
        );
        setWeekBlocks(prev => prev.map(b => b.blockId === block.blockId ? { ...b, manualStatus: "draft" } : b));
        if (activeManual && (activeManual._block?.blockId === block.blockId || activeManual.blockId === block.blockId)) {
          setActiveManual({ ...generatedManual, _block: block });
        }
        if (usedOfflineTemplate) {
          setErrorMsg("Warning: Offline template fallback was used because AI generation was unavailable. You can edit manually or retry AI generation.");
          setFailedBlock(block);
        } else if (!validation.valid) {
          setErrorMsg(`Manual saved as draft with validation notices: ${validation.errors.join(" ")}`);
        } else {
          setSaveStatus(`Manual for ${block.weekLabel} generated, validated, and saved as a private draft.`);
          setTimeout(() => setSaveStatus(""), 4500);
        }
      } else {
        throw new Error("No manual returned.");
      }
    } catch (err) {
      console.error("Generation failed:", err);
      setErrorMsg(err.message || "Generation failed.");
      setFailedBlock(block);
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      setGeneratingBlockId(null);
      setGenProgress(0);
      setGenStepText("");
    }
  };

  /* ── open generated manual ── */
  const openManual = async (block) => {
    if (!activeCourse) return;
    setLoading(true);
    const manual = await fetchLabManual(activeCourse.code, block.blockId);
    setActiveManual({ ...manual, _block: block });
    setActiveTab("inlab");
    setLoading(false);
  };

  /* ── save manual edits ── */
  const handleSave = async () => {
    if (!activeCourse || !activeManual) return;
    try {
      setLoading(true);
      setErrorMsg("");
      const validation = validateLabManualQuality(activeManual, {
        courseCode: activeCourse.code,
        topicTitle: activeManual._block?.topic,
      });
      const updated = {
        ...activeManual,
        validationResult: validation,
        updatedBy: user?.name || user?.fullName || "Instructor",
        updatedAt: new Date().toISOString(),
      };
      await saveLabManual(activeCourse.code, activeManual._block.blockId, updated);
      logAudit(
        user?.name || user?.fullName || "Instructor",
        "Updated Lab Manual",
        `${activeCourse.code} — ${activeManual._block?.weekLabel || activeManual._block?.blockId}`
      );
      setSaveStatus(validation.valid ? "Saved & validated!" : `Saved as draft (${validation.errors[0]})`);
      setTimeout(() => setSaveStatus(""), 3500);
    } catch (err) { setErrorMsg("Save failed: " + err.message); }
    finally { setLoading(false); }
  };

  /* ── publish toggle ── */
  const handleTogglePublish = async () => {
    if (!activeCourse || !activeManual) return;
    try {
      setLoading(true);
      setErrorMsg("");
      const blk = activeManual._block;
      if (activeManual.status === "published") {
        await unpublishLabManual(activeCourse.code, blk.blockId);
        setActiveManual(prev => ({ ...prev, status: "draft" }));
        setWeekBlocks(prev => prev.map(b => b.blockId === blk.blockId ? { ...b, manualStatus: "draft" } : b));
        logAudit(
          user?.name || user?.fullName || "Instructor",
          "Unpublished Lab Manual",
          `${activeCourse.code} — ${blk.weekLabel}`
        );
        setSaveStatus("Reverted to Draft.");
      } else {
        const validation = validateLabManualQuality(activeManual, {
          courseCode: activeCourse.code,
          topicTitle: blk.topic,
        });
        if (!validation.valid) {
          setErrorMsg(`Cannot publish incomplete manual: ${validation.errors.join(" ")}`);
          return;
        }
        await publishLabManual(activeCourse.code, blk.blockId, {
          ...activeManual,
          validationResult: validation,
          publishedBy: user?.name || user?.fullName || "Instructor",
        });
        setActiveManual(prev => ({ ...prev, status: "published", validationResult: validation }));
        setWeekBlocks(prev => prev.map(b => b.blockId === blk.blockId ? { ...b, manualStatus: "published" } : b));
        logAudit(
          user?.name || user?.fullName || "Instructor",
          "Published Lab Manual",
          `${activeCourse.code} — ${blk.weekLabel}: ${blk.topic}`
        );
        setSaveStatus("Validated and Published!");
      }
      setTimeout(() => setSaveStatus(""), 4000);
    } catch (err) { setErrorMsg("Publish failed: " + err.message); }
    finally { setLoading(false); }
  };

  /* ── PDF / DOCX export ── */
  const buildExportArgs = (manual) => {
    const blk = manual._block;
    return {
      topic: {
        title: blk.topic,
        weekLabel: blk.weekLabel,
        header: { courseCode: activeCourse.code, courseTitle: activeCourse.title, credit: activeCourse.units, prerequisite: activeCourse.prerequisite },
        labMeta: { assessmentTask: manual.assessmentTask || blk.assessmentTasks?.[0] || "Laboratory Exercise", week: blk.weekLabel, labHours: blk.labHours, topic: blk.topic, subtopics: blk.subtopics, teachingActivity: "Lecture-Demonstration / Hands-on Lab" },
      },
      subject: { code: activeCourse.code, name: activeCourse.title },
      questions: { prelab: manual.preLab || [], inlab: manual.inLab || [], postlab: manual.postLab || [] },
      section: "complete", isInstructorCopy: true, includeVisionMission: true,
    };
  };

  /* ── editing helpers ── */
  const updateField = (section, idx, field, val) => {
    setActiveManual(prev => {
      const copy = [...(prev[section] || [])];
      copy[idx] = { ...copy[idx], [field]: val };
      return { ...prev, [section]: copy };
    });
  };
  const deleteQuestion = (section, idx) => {
    setActiveManual(prev => {
      const copy = [...(prev[section] || [])];
      copy.splice(idx, 1);
      return { ...prev, [section]: copy };
    });
  };

  /* ── Compile Weekly Manuals ── */
  const handleCompileWeeklyManuals = async () => {
    if (!activeCourse) return;
    setCompiling(true);
    setErrorMsg("");
    try {
      const result = await compileWeeklyManuals({
        course: activeCourse,
        weekBlocks,
      });
      setCompilationData(result);
      setShowCompilationView(true);
      if (result.activities.length > 0) {
        try {
          const rec = await saveCompilationRecord({
            compilation: result,
            course: activeCourse,
            user,
            schoolYearId: currentSY.id,
            schoolYearName: currentSY.schoolYearName,
            status: savedCompilationRecord?.status === "published" && result.isComplete ? "published" : "draft",
          });
          setSavedCompilationRecord(rec);
        } catch (saveErr) {
          console.warn("[SmartLab] Compilation draft record notice:", saveErr.message);
        }
      }
    } catch (err) {
      setErrorMsg("Compilation failed: " + (err.message || "Unknown error"));
    } finally {
      setCompiling(false);
    }
  };

  const handlePublishCompilation = async () => {
    if (!compilationData || !activeCourse) return;
    if (!compilationData.isComplete) {
      setErrorMsg(`Cannot publish incomplete compilation: ${compilationData.validationErrors.join(" ")}`);
      return;
    }
    try {
      const rec = await saveCompilationRecord({
        compilation: compilationData,
        course: activeCourse,
        user,
        schoolYearId: currentSY.id,
        schoolYearName: currentSY.schoolYearName,
        status: "published",
      });
      setSavedCompilationRecord(rec);
      logAudit(
        user?.name || user?.fullName || "Instructor",
        "Published Compiled Weekly Manual",
        `${activeCourse.code} (${compilationData.compiledCount} weeks)`
      );
      setSaveStatus(`Complete ${activeCourse.code} Laboratory Manual (${compilationData.compiledCount} weeks) compiled and published!`);
      setTimeout(() => setSaveStatus(""), 5000);
    } catch (err) {
      setErrorMsg(err.message || "Failed to publish compilation.");
    }
  };

  const handleDownloadCompiledDocx = async () => {
    if (!compilationData || compilationData.activities.length === 0) return;
    await exportLabToDocx({
      topic: compilationData.activities[0],
      subject: activeCourse,
      activities: compilationData.activities,
      isInstructorCopy: compilationCopyMode === "instructor",
      format: "cosc1003",
    });
  };

  const handleDownloadCompiledPdf = async () => {
    if (!compilationData || compilationData.activities.length === 0) return;
    await exportLabToPdf({
      topic: compilationData.activities[0],
      subject: activeCourse,
      activities: compilationData.activities,
      isInstructorCopy: compilationCopyMode === "instructor",
      format: "cosc1003",
    });
  };

  /* ================================================================ */
  /* ========================  RENDER  ============================== */
  /* ================================================================ */
  return (
    <div className="layout">
      {Array.isArray(sidebar) ? (
        <Sidebar items={sidebar} active="manuals" onNav={setPage} />
      ) : sidebar ? sidebar : (
        <Sidebar items={INSTRUCTOR_SIDEBAR_ITEMS} active="manuals" onNav={setPage} />
      )}

      <main className="main fade-in" style={{ paddingBottom: 60, fontFamily: "var(--sl-font, 'Poppins', sans-serif)" }}>
        {/* Header with Title and School Year Filter */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div>
            {!detailCourseCode && !activeManual && (
              <BackButton
                label="Back to Dashboard"
                fallback={ROUTES.INSTRUCTOR.DASHBOARD}
                onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.INSTRUCTOR.DASHBOARD)}
              />
            )}
            <h1 className="sl-page-heading" style={{ margin: "6px 0 4px 0" }}>Lab Manuals</h1>
            <p className="sl-page-sub" style={{ margin: 0 }}>
              Structured weekly lab manuals for your assigned courses in <strong>{currentSY.schoolYearName}</strong>. Select a course, then author or generate block-by-block.
            </p>
          </div>

          {!detailCourseCode && !activeManual && (
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <SchoolYearFilter />
            </div>
          )}
        </div>

        {/* ── Notifications ── */}
        {saveStatus && <div className="alert al-info mb16 fac gap8"><span></span><span>{saveStatus}</span></div>}
        {errorMsg && (
          <div className="alert al-danger mb16" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div className="fac gap8">
              <span></span>
              <span>{errorMsg}</span>
            </div>
            {failedBlock && (
              <button
                className="btn btn-outline btn-sm"
                onClick={() => handleGenerate(failedBlock)}
                style={{ borderColor: "#DC2626", color: "#DC2626", fontWeight: 700, background: "#FFF" }}
              >
                Retry Generation
              </button>
            )}
          </div>
        )}

        {/* ── If a manual is open, show editor instead of cards ── */}
        {activeManual && activeManual.status !== "empty" ? (
          renderManualEditor()
        ) : showCompilationView && compilationData && activeCourse ? (
          /* ── WEEKLY MANUAL COMPILATION STATUS & PREVIEW ── */
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
              <button className="sl-detail-back" style={{ margin: 0 }} onClick={() => setShowCompilationView(false)}>
                ← Back to {activeCourse.code} Week Blocks
              </button>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setCompilationCopyMode(m => m === "student" ? "instructor" : "student")}
                >
                  {compilationCopyMode === "instructor" ? "Preview: Instructor Copy (With Keys)" : "Preview: Student Copy"}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  disabled={compilationData.activities.length === 0}
                  onClick={handleDownloadCompiledDocx}
                  style={{ borderColor: "#1F4E79", color: "#1F4E79", fontWeight: 700 }}
                >
                  Download Compiled .DOCX
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  disabled={compilationData.activities.length === 0}
                  onClick={handleDownloadCompiledPdf}
                >
                  Download Compiled .PDF
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={!compilationData.isComplete}
                  onClick={handlePublishCompilation}
                  title={compilationData.isComplete ? "Publish complete compiled manual" : "Complete all missing weeks and Knowledge Checks first"}
                >
                  {savedCompilationRecord?.status === "published" ? "Republish Complete Manual" : "Publish Complete Manual"}
                </button>
              </div>
            </div>

            {/* Validation Status Card */}
            <div className="card mb20" style={{ border: compilationData.isComplete ? "1.5px solid #16a34a" : "1.5px solid #d97706" }}>
              <div className="card-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Weekly Laboratory Manual Compilation — {activeCourse.code}</h3>
                  <div className="ts tm" style={{ marginTop: 2 }}>
                    {compilationData.compiledCount} of {compilationData.totalExpectedWeeks} syllabus weeks compiled
                    {savedCompilationRecord?.status === "published" ? " • Published" : ""}
                  </div>
                </div>
                <span className={`badge ${compilationData.isComplete ? "b-green" : "b-amber"}`}>
                  {compilationData.isComplete ? "Complete & Ready" : "Incomplete — Cannot Publish"}
                </span>
              </div>
              <div className="card-b">
                {compilationData.validationErrors.length > 0 && (
                  <div className="alert al-warn mb12" style={{ background: "#FFFBEB", border: "1px solid #F59E0B", color: "#92400E", padding: "10px 14px", borderRadius: 8 }}>
                    <strong>Validation Notices:</strong>
                    <ul style={{ margin: "6px 0 0 18px" }}>
                      {compilationData.validationErrors.map((msg, i) => (
                        <li key={i}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Week</th>
                        <th>Laboratory Topic</th>
                        <th>Weekly Manual</th>
                        <th>Knowledge Check</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compilationData.weekStatuses.map((ws) => (
                        <tr key={ws.blockId}>
                          <td className="fw7">{ws.weekLabel}</td>
                          <td>{ws.topic}</td>
                          <td>
                            <span className={`badge ${ws.hasManual ? "b-green" : "b-red"}`}>
                              {ws.hasManual ? (ws.status === "published" ? "Published" : "Draft") : "Missing"}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${ws.hasKnowledgeCheck ? "b-green" : "b-red"}`}>
                              {ws.hasKnowledgeCheck ? "Present" : "Missing"}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn btn-outline btn-xs"
                              onClick={() => {
                                setShowCompilationView(false);
                                if (ws.hasManual) {
                                  handleOpenManual(ws.block);
                                } else {
                                  handleGenerate(ws.block);
                                }
                              }}
                            >
                              {ws.hasManual ? "Edit Week" : "Generate Week"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Full COSC1003 Reference Compilation Preview */}
            {compilationData.activities.length > 0 && (
              <div className="card">
                <div className="card-h">
                  <h3 style={{ margin: 0 }}>Compiled Manual Preview (COSC1003 Official Format)</h3>
                </div>
                <div className="card-b" style={{ padding: 12, background: "#f1f5f9" }}>
                  <COSC1003ManualDocument
                    manual={compilationData.activities[0]}
                    activeCourse={activeCourse}
                    activities={compilationData.activities}
                    isInstructorCopy={compilationCopyMode === "instructor"}
                    signatories={{ preparedBy: { name: user?.name || user?.fullName || activeCourse.assignedInstructor || "CICT Faculty" } }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : detailCourseCode && activeCourse ? (
          /* ── DETAIL VIEW for a single course ── */
          <>
            {/* Back link */}
            <button className="sl-detail-back" onClick={() => setDetailCourseCode(null)}>
              ← All courses
            </button>

            {/* Subject header card */}
            <div className="sl-detail-header">
              <div className="sl-detail-icon-tile" style={{ background: COVER_PALETTES[courses.indexOf(activeCourse) % COVER_PALETTES.length]?.bg || COVER_PALETTES[0].bg }}>
                <AppIcon name={COVER_PALETTES[courses.indexOf(activeCourse) % COVER_PALETTES.length]?.icon || "cpu"} size={24} color="#ffffff" />
              </div>
              <div className="sl-detail-info">
                <div className="sl-detail-code">{activeCourse.code}</div>
                <h2 className="sl-detail-title">{activeCourse.title}</h2>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4, marginBottom: 6 }}>
                  <span className="badge b-purple" style={{ fontSize: "0.72rem" }}>{activeCourse.academicYear || currentSY.schoolYearName}</span>
                  <span className="badge b-blue" style={{ fontSize: "0.72rem" }}>{activeCourse.semester || "1st Semester"}</span>
                  <span className="badge b-green" style={{ fontSize: "0.72rem" }}>{activeCourse.assignedInstructor || activeCourse.instructorName || user?.name}</span>
                  <span className="badge b-sky" style={{ fontSize: "0.72rem" }}>{activeCourse.units || activeCourse.credit || "3 Units"}</span>
                </div>
                {activeCourse.description && (
                  <p style={{ margin: "4px 0 6px 0", fontSize: "0.85rem", color: "var(--sl-text-muted)", maxWidth: 700 }}>
                    {activeCourse.description}
                  </p>
                )}
                <div className="sl-detail-sub">
                  {detailCourseProgress.generated} of {detailCourseProgress.total} weekly manuals generated
                </div>
              </div>
              <div className="sl-detail-ring">
                <ProgressRing pct={detailCourseProgress.pct} size={52} stroke={4} />
                <div className="sl-detail-ring-pct">{detailCourseProgress.pct}%</div>
              </div>
            </div>

            {/* Reference file upload + Compile Weekly Manuals action */}
            <div className="sl-ref-upload" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <label>
                  Optional reference file (.pdf, .docx, .txt)
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileUpload}
                    style={{ display: "none" }}
                  />
                </label>
                {uploadedFileName && (
                  <div className="sl-ref-chip">
                    {uploadedFileName}
                    {uploadedFileText && <span style={{ color: "var(--sl-text-muted)" }}>({Math.round(uploadedFileText.length / 1024)} KB)</span>}
                  </div>
                )}
              </div>

              <button
                className="btn btn-primary"
                onClick={handleCompileWeeklyManuals}
                disabled={compiling || weekBlocks.length === 0}
                style={{ background: "#1F4E79", borderColor: "#1F4E79", fontWeight: 700 }}
              >
                {compiling ? "Compiling Weekly Manuals..." : "Compile Weekly Manuals"}
              </button>
            </div>

            {/* Week-Block Cards Grid */}
            {loading ? (
              <div style={{ textAlign: "center", padding: 40, color: "var(--sl-text-muted)" }}>Loading week-blocks...</div>
            ) : weekBlocks.length === 0 ? (
              <div style={{ textAlign: "center", padding: 40, color: "var(--sl-text-muted)" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}></div>
                <h3>No Week Blocks Found</h3>
                <p>Upload a syllabus in the Subjects page first.</p>
              </div>
            ) : (
              <div className="sl-wb-detail-grid">
                {weekBlocks.map((b, idx) => {
                  const isGenerating = generatingBlockId === b.blockId;
                  const isDone = b.manualStatus === "draft" || b.manualStatus === "published";
                  const palette = COVER_PALETTES[idx % COVER_PALETTES.length];
                  return (
                    <div key={b.blockId} className="sl-wb-card">
                      {/* Cover */}
                      <div className="sl-wb-cover" style={{ background: palette.bg }}>
                        <span className="sl-wb-cover-icon"><AppIcon name={palette.icon} size={22} color="#ffffff" /></span>
                        <span className="sl-wb-weeks-pill">{b.weekLabel}</span>
                      </div>

                      {/* Body */}
                      <div className="sl-wb-body">
                        <h4 className="sl-wb-title">{b.topic}</h4>

                        {/* Generate / Generated rectangular button */}
                        <div style={{ marginTop: "auto", paddingTop: 10, width: "100%" }}>
                          {isGenerating ? (
                            <button
                              className="sl-gen-btn sl-btn-loading sl-pulse"
                              disabled
                              style={{
                                position: "relative",
                                overflow: "hidden",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  left: 0,
                                  top: 0,
                                  bottom: 0,
                                  width: `${genProgress}%`,
                                  background: "rgba(37, 99, 235, 0.16)",
                                  transition: "width 0.3s ease",
                                }}
                              />
                              <span style={{ position: "relative", zIndex: 1 }}>
                                Generating... {genProgress}%
                              </span>
                            </button>
                          ) : isDone ? (
                            <button className="sl-gen-btn sl-btn-done" onClick={() => openManual(b)}>
                              Generated
                            </button>
                          ) : (
                            <button className="sl-gen-btn sl-btn-empty" onClick={() => handleGenerate(b)}>
                              Generate
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="sl-wb-footer">
                        <span>⏱️ {b.labHours} lab hrs</span>
                        <span>{(b.cos || []).join(", ") || "CO1"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Generation step text */}
            {generatingBlockId && genStepText && (
              <div style={{ textAlign: "center", marginTop: 16, color: "var(--sl-blue)", fontWeight: 600, fontSize: ".9rem" }} className="sl-pulse">
                {genStepText} ({genProgress}%)
              </div>
            )}
          </>
        ) : (
          /* ── COURSE GRID VIEW ── */
          <>
            {/* ── Pill Tab Switcher ── */}
            <div className="sl-pill-tabs">
              <button
                className={"sl-pill-tab" + (courseTab === "enrolled" ? " active" : "")}
                onClick={() => setCourseTab("enrolled")}
              >
                Courses <span className="sl-pill-count">{enrolledCourses.length}</span>
              </button>
              <button
                className={"sl-pill-tab" + (courseTab === "completed" ? " active" : "")}
                onClick={() => setCourseTab("completed")}
              >
                Completed <span className="sl-pill-count">{completedCourses.length}</span>
              </button>
            </div>

            {loading ? (
              <div style={{ textAlign: "center", padding: 48, color: "var(--sl-text-muted)" }}>
                Loading assigned courses...
              </div>
            ) : visibleCourses.length === 0 ? (
              <div className="card" style={{ padding: "48px 24px", textAlign: "center", borderRadius: 16 }}>
                <div style={{ fontSize: "3rem", marginBottom: 12 }}></div>
                <h3 style={{ margin: "0 0 8px 0", color: "#0f172a" }}>
                  {courseTab === "completed"
                    ? "No Completed Courses Yet"
                    : `No Assigned Subjects for ${currentSY.schoolYearName}`}
                </h3>
                <p style={{ color: "#64748b", maxWidth: 500, margin: "0 auto" }}>
                  {courseTab === "completed"
                    ? "Generate all weekly manuals for an assigned course to mark it as completed."
                    : `You do not have any subjects assigned for ${currentSY.schoolYearName}. Select another academic year above or consult your administrator.`}
                </p>
              </div>
            ) : (
              /* ── Course Cards Grid ── */
              <div className="sl-cards-grid">
                {visibleCourses.map((c, idx) => {
                  const palette = COVER_PALETTES[idx % COVER_PALETTES.length];
                  const prog = courseProgressMap[c.code] || { pct: 0, generated: 0, total: 0 };
                  return (
                    <div
                      key={c.code}
                      className="sl-course-card"
                      onClick={() => setDetailCourseCode(c.code)}
                    >
                      {/* Cover */}
                      <div className="sl-course-cover" style={{ background: c.coverUrl ? undefined : palette.bg }}>
                        {c.coverUrl ? (
                          <img src={c.coverUrl} alt={`Cover for ${c.code}`} width="300" height="140" loading="lazy" />
                        ) : (
                          <div className="sl-course-cover-placeholder"><AppIcon name={palette.icon} size={34} color="#ffffff" /></div>
                        )}
                        <span className="sl-cover-code">{c.code}</span>
                      </div>

                      {/* Body */}
                      <div className="sl-course-body" style={{ display: "flex", flexDirection: "column", flex: 1, padding: "16px 16px 12px 16px" }}>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                          <span className="badge b-purple" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                            {c.academicYear || currentSY.schoolYearName}
                          </span>
                          <span className="badge b-blue" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                            {c.semester || "1st Semester"}
                          </span>
                          <span className="badge b-green" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                            {c.units || c.credit || "3 Units"}
                          </span>
                        </div>

                        <h3 className="sl-course-title" style={{ fontSize: "1.05rem", fontWeight: 700, margin: "0 0 6px 0", color: "var(--sl-text)" }}>
                          {c.title}
                        </h3>

                        {c.description && (
                          <p style={{
                            fontSize: "0.78rem",
                            color: "var(--sl-text-muted)",
                            margin: "0 0 12px 0",
                            lineHeight: 1.45,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}>
                            {c.description}
                          </p>
                        )}

                        {/* Progress Pill Button */}
                        <div className="sl-progress-btn" style={{ marginTop: "auto" }}>
                          <ProgressRing pct={prog.pct} />
                          <span className="sl-progress-label">
                            {prog.pct === 100 ? "100% Complete" : prog.pct > 0 ? `${prog.pct}% In Progress` : "0% Start"}
                          </span>
                          <span className="sl-play-icon">▶</span>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="sl-card-footer" style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 16px",
                        borderTop: "1px solid var(--sl-border)",
                        background: "#fafbfc",
                        fontSize: "0.78rem"
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden", maxWidth: "60%" }}>
                          <span style={{ fontSize: "0.95rem" }}></span>
                          <span style={{ color: "var(--sl-text)", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={c.assignedInstructor || c.instructorName || user?.name}>
                            {c.assignedInstructor || c.instructorName || user?.name || "Assigned Faculty"}
                          </span>
                        </div>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--sl-blue)", whiteSpace: "nowrap" }}>
                          {prog.generated} of {prog.total} Manuals
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );

  /* ================================================================ */
  /* ==============  MANUAL EDITOR (InstructorMasterEditor)  ============== */
  /* ================================================================ */
  function renderManualEditor() {
    const manual = activeManual;
    const blk = manual._block;
    if (!blk) return null;

    return (
      <InstructorManualEditor
        manual={manual}
        activeCourse={activeCourse}
        block={blk}
        onClose={() => setActiveManual(null)}
        onRegenerate={handleGenerate}
      />
    );
  }
}
