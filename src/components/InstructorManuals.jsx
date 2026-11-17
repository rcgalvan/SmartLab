import { useState, useEffect, useCallback, useMemo } from "react";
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
import { exportLabToPdf, exportLabToDocx, formatWeekLabelForFilename } from "../services/labExportService";
import Sidebar from "./Sidebar";
import BackButton from "./common/BackButton";
import { useRouter } from "../hooks/useRouter";
import { ROUTES } from "../routes/routeConfig";
import InstructorManualEditor from "./manual/InstructorManualEditor";

/* ── colour palette icons for courses without a cover ── */
const COVER_PALETTES = [
  { bg: "linear-gradient(135deg,#1E3A8A,#2563EB)", icon: "💻" },
  { bg: "linear-gradient(135deg,#7C3AED,#A855F7)", icon: "🔒" },
  { bg: "linear-gradient(135deg,#0891B2,#22D3EE)", icon: "🌐" },
  { bg: "linear-gradient(135deg,#059669,#34D399)", icon: "🛡️" },
  { bg: "linear-gradient(135deg,#B45309,#F59E0B)", icon: "⚙️" },
  { bg: "linear-gradient(135deg,#DC2626,#F87171)", icon: "📡" },
  { bg: "linear-gradient(135deg,#4338CA,#818CF8)", icon: "🧠" },
];

const DEFAULT_INSTRUCTOR_SIDEBAR = [
  {
    label: null,
    items: [
      { key: "dashboard", icon: "🏠", label: "Dashboard" },
      { key: "subjects", icon: "📚", label: "Subjects" },
      { key: "topics", icon: "🔬", label: "Lab Topics" },
      { key: "manuals", icon: "📑", label: "Lab Manuals" },
    ],
  },
  { label: "Reports", items: [{ key: "submissions", icon: "📋", label: "Submissions" }] },
];

/* ── CSS injected once ── */
const MANUALS_STYLE = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap');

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

function injectStyle() {
  let s = document.getElementById("sl-manuals-style");
  if (!s) {
    s = document.createElement("style");
    s.id = "sl-manuals-style";
    document.head.appendChild(s);
  }
  s.textContent = MANUALS_STYLE;
}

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
export default function InstructorManuals({ user, page, setPage, sidebar }) {
  const router = useRouter();
  useEffect(() => { injectStyle(); }, []);

  /* ── state ── */
  const [courses, setCourses] = useState([]);
  const [detailCourseCode, setDetailCourseCode] = useState(null);
  const [weekBlocks, setWeekBlocks] = useState([]);
  const [activeManual, setActiveManual] = useState(null);
  const [activeTab, setActiveTab] = useState("inlab");

  const [loading, setLoading] = useState(false);
  const [generatingBlockId, setGeneratingBlockId] = useState(null);
  const [genStepText, setGenStepText] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [uploadedFileText, setUploadedFileText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");

  const [courseTab, setCourseTab] = useState("enrolled"); // "enrolled" | "completed"

  /* ── load courses ── */
  useEffect(() => {
    (async () => {
      setLoading(true);
      const list = await fetchCourses();
      setCourses(list);
      setLoading(false);
    })();
  }, []);

  /* ── load week blocks when course changes ── */
  useEffect(() => {
    if (!detailCourseCode) { setWeekBlocks([]); return; }
    (async () => {
      setLoading(true);
      setActiveManual(null);
      const blocks = await fetchWeekBlocksWithStatus(detailCourseCode);
      setWeekBlocks(blocks);
      setLoading(false);
    })();
  }, [detailCourseCode]);

  /* ── derived ── */
  const activeCourse = courses.find(c => c.code === detailCourseCode) || getCourseByCode(detailCourseCode);

  /* compute per-course progress */
  const courseProgress = useMemo(() => {
    const map = {};
    // We'll compute lazily per-course as weekBlocks are only loaded for the selected course.
    // For the grid, use a simple placeholder: we'll need to fetch status for each course.
    // For now we'll show "0% Start" and update for the selected course.
    return map;
  }, []);

  /* progress for detail course */
  const detailCourseProgress = useMemo(() => {
    if (!weekBlocks.length) return { pct: 0, generated: 0, total: 0 };
    const generated = weekBlocks.filter(b => b.manualStatus === "draft" || b.manualStatus === "published").length;
    const total = weekBlocks.length;
    const pct = total > 0 ? Math.round((generated / total) * 100) : 0;
    return { pct, generated, total };
  }, [weekBlocks]);

  /* split courses into enrolled / completed (completed = need all blocks generated) */
  /* Since we can't cheaply check all courses, we treat the selected one's status accurately
     and show all as "enrolled" for now, moving to completed when user generates 100% */
  const enrolledCourses = courses;
  const completedCourses = []; // placeholder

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
    setErrorMsg("");
    setGenStepText("1/4 Formulating unique hands-on labFocus...");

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
      setGenStepText(`2/4 Scaling activities to ${block.labHours} lab hrs...`);
      setTimeout(() => setGenStepText("3/4 Aligning questions to subtopics and COs..."), 700);

      const res = await generateWeekBlockManual({
        courseCode: activeCourse.code,
        courseTitle: activeCourse.title,
        block,
        uploadedReference: uploadedFileText,
        existingCourseManuals: existingManuals,
      });
      setGenStepText("4/4 Running uniqueness verification...");

      if (res && res.manual) {
        const generatedManual = { ...res.manual, status: "draft", updatedAt: new Date().toISOString() };
        await saveLabManual(activeCourse.code, block.blockId, generatedManual);
        setWeekBlocks(prev => prev.map(b => b.blockId === block.blockId ? { ...b, manualStatus: "draft" } : b));
        setSaveStatus(`Manual for ${block.weekLabel} generated!`);
        setTimeout(() => setSaveStatus(""), 4500);
      } else {
        throw new Error("No manual returned.");
      }
    } catch (err) {
      console.error("Generation failed:", err);
      setErrorMsg("Generation failed: " + err.message);
    } finally {
      setGeneratingBlockId(null);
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
      await saveLabManual(activeCourse.code, activeManual._block.blockId, activeManual);
      setSaveStatus("Saved!"); setTimeout(() => setSaveStatus(""), 3000);
    } catch (err) { setErrorMsg("Save failed: " + err.message); }
    finally { setLoading(false); }
  };

  /* ── publish toggle ── */
  const handleTogglePublish = async () => {
    if (!activeCourse || !activeManual) return;
    try {
      setLoading(true);
      const blk = activeManual._block;
      if (activeManual.status === "published") {
        await unpublishLabManual(activeCourse.code, blk.blockId);
        setActiveManual(prev => ({ ...prev, status: "draft" }));
        setWeekBlocks(prev => prev.map(b => b.blockId === blk.blockId ? { ...b, manualStatus: "draft" } : b));
        setSaveStatus("Reverted to Draft.");
      } else {
        await publishLabManual(activeCourse.code, blk.blockId, activeManual);
        setActiveManual(prev => ({ ...prev, status: "published" }));
        setWeekBlocks(prev => prev.map(b => b.blockId === blk.blockId ? { ...b, manualStatus: "published" } : b));
        setSaveStatus("Published!");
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

  /* ================================================================ */
  /* ========================  RENDER  ============================== */
  /* ================================================================ */
  return (
    <div className="layout">
      {Array.isArray(sidebar) ? (
        <Sidebar items={sidebar} active="manuals" onNav={setPage} />
      ) : sidebar ? sidebar : (
        <Sidebar items={DEFAULT_INSTRUCTOR_SIDEBAR} active="manuals" onNav={setPage} />
      )}

      <main className="main fade-in" style={{ paddingBottom: 60, fontFamily: "var(--sl-font, 'Poppins', sans-serif)" }}>
        {/* Back to Dashboard */}
        {!detailCourseCode && !activeManual && (
          <BackButton
            label="Back to Dashboard"
            fallback={ROUTES.INSTRUCTOR.DASHBOARD}
            onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.INSTRUCTOR.DASHBOARD)}
          />
        )}

        {/* ── Page Title ── */}
        <h1 className="sl-page-heading">📑 Lab Manuals</h1>
        <p className="sl-page-sub">
          Every syllabus course has its own weekly lab manuals. Select a course, then generate block-by-block.
        </p>

        {/* ── Notifications ── */}
        {saveStatus && <div className="alert al-info mb16 fac gap8"><span>✅</span><span>{saveStatus}</span></div>}
        {errorMsg && <div className="alert al-danger mb16 fac gap8"><span>❌</span><span>{errorMsg}</span></div>}

        {/* ── If a manual is open, show editor instead of cards ── */}
        {activeManual && activeManual.status !== "empty" ? (
          renderManualEditor()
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
                {COVER_PALETTES[courses.indexOf(activeCourse) % COVER_PALETTES.length]?.icon || "💻"}
              </div>
              <div className="sl-detail-info">
                <div className="sl-detail-code">{activeCourse.code}</div>
                <h2 className="sl-detail-title">{activeCourse.title}</h2>
                <div className="sl-detail-sub">
                  {detailCourseProgress.generated} of {detailCourseProgress.total} weekly manuals generated
                </div>
              </div>
              <div className="sl-detail-ring">
                <ProgressRing pct={detailCourseProgress.pct} size={52} stroke={4} />
                <div className="sl-detail-ring-pct">{detailCourseProgress.pct}%</div>
              </div>
            </div>

            {/* Reference file upload */}
            <div className="sl-ref-upload">
              <label>
                📎 Optional reference file (.pdf, .docx, .txt)
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileUpload}
                  style={{ display: "none" }}
                />
              </label>
              {uploadedFileName && (
                <div className="sl-ref-chip">
                  📄 {uploadedFileName}
                  {uploadedFileText && <span style={{ color: "var(--sl-text-muted)" }}>({Math.round(uploadedFileText.length / 1024)} KB)</span>}
                </div>
              )}
            </div>

            {/* Week-Block Cards Grid */}
            {loading ? (
              <div style={{ textAlign: "center", padding: 40, color: "var(--sl-text-muted)" }}>Loading week-blocks...</div>
            ) : weekBlocks.length === 0 ? (
              <div style={{ textAlign: "center", padding: 40, color: "var(--sl-text-muted)" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>🔬</div>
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
                        <span className="sl-wb-cover-icon">{palette.icon}</span>
                        <span className="sl-wb-weeks-pill">{b.weekLabel}</span>
                      </div>

                      {/* Body */}
                      <div className="sl-wb-body">
                        <h4 className="sl-wb-title">{b.topic}</h4>

                        {/* Generate / Generated rectangular button */}
                        <div style={{ marginTop: "auto", paddingTop: 10, width: "100%" }}>
                          {isGenerating ? (
                            <button className="sl-gen-btn sl-btn-loading sl-pulse" disabled>
                              ⏳ Generating...
                            </button>
                          ) : isDone ? (
                            <button className="sl-gen-btn sl-btn-done" onClick={() => openManual(b)}>
                              ✅ Generated
                            </button>
                          ) : (
                            <button className="sl-gen-btn sl-btn-empty" onClick={() => handleGenerate(b)}>
                              ⚡ Generate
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
                {genStepText}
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

            {/* ── Course Cards Grid ── */}
            <div className="sl-cards-grid">
              {visibleCourses.map((c, idx) => {
                const palette = COVER_PALETTES[idx % COVER_PALETTES.length];
                return (
                  <div
                    key={c.code}
                    className="sl-course-card"
                    onClick={() => setDetailCourseCode(c.code)}
                  >
                    {/* Cover */}
                    <div className="sl-course-cover" style={{ background: c.coverUrl ? undefined : palette.bg }}>
                      {c.coverUrl ? (
                        <img src={c.coverUrl} alt={c.code} />
                      ) : (
                        <div className="sl-course-cover-placeholder">{palette.icon}</div>
                      )}
                      <span className="sl-cover-code">{c.code}</span>
                    </div>

                    {/* Body */}
                    <div className="sl-course-body">
                      <h3 className="sl-course-title">{c.title}</h3>

                      {/* Progress Pill Button */}
                      <div className="sl-progress-btn">
                        <ProgressRing pct={0} />
                        <span className="sl-progress-label">0% Start</span>
                        <span className="sl-play-icon">▶</span>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="sl-card-footer">
                      <div className="sl-avatar-sm" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                      <span>—</span>
                    </div>
                  </div>
                );
              })}
            </div>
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
