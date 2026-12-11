import { useState, useEffect, useRef, useMemo } from "react";
import {
  DB,
  flush,
  getFacultySubjects,
  getActiveSchoolYear,
  getSchoolYears,
  getSelectedSchoolYear,
  setSelectedSchoolYear,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/common/ConfirmModal";
import Spinner from "../../components/common/Spinner";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import { CENTRAL_SUBJECTS } from "../../constants/subjects";
import { genId } from "../../utils/constants";
import { getConfirmedSyllabusByCode } from "../../constants/preparsedSyllabi";
import { uploadAndParseSyllabus, confirmSubjectSyllabus } from "../../services/syllabusIngestionService";
import BackButton from "../../components/common/BackButton";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES } from "../../routes/routeConfig";
import { INSTRUCTOR_SIDEBAR_ITEMS } from "../../constants/sidebarConfig";

export default function InstructorTopics({ user, setPage, sidebar }) {
  const router = useRouter();
  const currentSY = getActiveSchoolYear();
  const selectedSyId = currentSY.id;
  const handleSchoolYearChange = () => {};

  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [inputMode, setInputMode] = useState("manual"); // "manual" | "file"
  const [form, setForm] = useState({ subjectId: "", customSubjectCode: "", customSubjectName: "", title: "", description: "", learningOutcomes: "", objectives: "", materials: "", status: "draft", sourceContent: "" });
  const [fileInfo, setFileInfo] = useState(null); // { name, size, chars, weekCount }
  const [fileError, setFileError] = useState("");
  const [fileLoading, setFileLoading] = useState(false);
  const [parsedSyllabus, setParsedSyllabus] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [selectedTopicForDetails, setSelectedTopicForDetails] = useState(null);
  const [, forceUpdate] = useState(0);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  // Single source of truth: assigned subjects for the selected school year
  const mySubjects = getFacultySubjects(user.id, currentSY.id);
  const availableSubjects = mySubjects;
  const mySubjectIds = new Set(mySubjects.map((s) => String(s.id)));
  const myTopics = DB.topics.filter((t) => mySubjectIds.has(String(t.subjectId)));

  const getSubjectCOs = (sub) => {
    if (!sub) return [];
    if (Array.isArray(sub.learningOutcomes)) return sub.learningOutcomes;
    if (typeof sub.learningOutcomes === "string" && sub.learningOutcomes.trim()) {
      return sub.learningOutcomes.split("\n").map(s => s.trim()).filter(Boolean);
    }
    return [];
  };

  const getSubjectLOs = (sub) => {
    if (!sub) return [];
    if (Array.isArray(sub.learningObjectives)) return sub.learningObjectives;
    if (typeof sub.learningObjectives === "string" && sub.learningObjectives.trim()) {
      return sub.learningObjectives.split("\n").map(s => s.trim()).filter(Boolean);
    }
    return [];
  };

  const getTopicCOs = (t, sub) => {
    if (t?.learningOutcomes) {
      if (Array.isArray(t.learningOutcomes)) return t.learningOutcomes;
      if (typeof t.learningOutcomes === "string" && t.learningOutcomes.trim()) {
        return t.learningOutcomes.split("\n").map(s => s.trim()).filter(Boolean);
      }
    }
    return getSubjectCOs(sub);
  };

  const getTopicLOs = (t, sub) => {
    if (t?.objectives) {
      if (Array.isArray(t.objectives)) return t.objectives;
      if (typeof t.objectives === "string" && t.objectives.trim()) {
        return t.objectives.split("\n").map(s => s.trim()).filter(Boolean);
      }
    }
    return getSubjectLOs(sub);
  };

  const resetForm = () => {
    setForm({ subjectId: "", customSubjectCode: "", customSubjectName: "", title: "", description: "", learningOutcomes: "", objectives: "", materials: "", status: "draft", sourceContent: "" });
    setFileInfo(null); setFileError(""); setParsedSyllabus(null); setInputMode("manual");
  };

  const handleSubjectChange = (e) => {
    const selectedId = e.target.value;
    if (selectedId === "other") {
      setForm(f => ({
        ...f,
        subjectId: "other",
        customSubjectCode: "",
        customSubjectName: "",
      }));
      return;
    }

    const selectedSub = availableSubjects.find(s => String(s.id) === String(selectedId));

    let defaultOutcomes = "";
    if (selectedSub?.learningOutcomes) {
      defaultOutcomes = Array.isArray(selectedSub.learningOutcomes)
        ? selectedSub.learningOutcomes.join("\n")
        : String(selectedSub.learningOutcomes);
    }
    let defaultObjectives = "";
    if (selectedSub?.learningObjectives) {
      defaultObjectives = Array.isArray(selectedSub.learningObjectives)
        ? selectedSub.learningObjectives.join("\n")
        : String(selectedSub.learningObjectives);
    }

    setForm(f => ({
      ...f,
      subjectId: selectedId,
      customSubjectCode: "",
      customSubjectName: "",
      learningOutcomes: defaultOutcomes || f.learningOutcomes,
      objectives: defaultObjectives || f.objectives,
    }));
  };

  const handleFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setFileError(""); setFileLoading(true);
    try {
      const nameLower = file.name.toLowerCase();
      let text = "";

      // 1. Try PDF parsing via backend
      if (nameLower.endsWith(".pdf")) {
        try {
          const fd = new FormData();
          fd.append("file", file);
          const res = await fetch("/api/parse-document", { method: "POST", body: fd });
          if (res.ok) {
            const data = await res.json();
            text = data.extractedText || "";
          }
        } catch (pdfErr) {
          console.warn("Backend PDF parse failed, trying direct text:", pdfErr);
        }
      }

      // 2. Try Word document (.docx)
      if (!text && nameLower.endsWith(".docx")) {
        try {
          const mammoth = await import("mammoth");
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          text = result.value || "";
        } catch (docxErr) {
          try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await fetch("/api/parse-document", { method: "POST", body: fd });
            if (res.ok) {
              const data = await res.json();
              text = data.extractedText || "";
            }
          } catch (e2) {}
        }
      }

      // 3. Try reading as text (TXT, MD, CSV, or any text file)
      if (!text) {
        try {
          const rawText = await file.text();
          if (rawText && rawText.trim() && !rawText.includes("\ufffd\ufffd")) {
            text = rawText;
          }
        } catch (txtErr) {}
      }

      // 4. Try backend parser for any other file type
      if (!text) {
        try {
          const fd = new FormData();
          fd.append("file", file);
          const res = await fetch("/api/parse-document", { method: "POST", body: fd });
          if (res.ok) {
            const data = await res.json();
            text = data.extractedText || "";
          }
        } catch (backendErr) {}
      }

      // 5. Try parsing syllabus week blocks (for PDF / DOCX syllabi)
      let detectedSyllabus = null;
      if (nameLower.endsWith(".pdf") || nameLower.endsWith(".docx")) {
        try {
          const parsedRes = await uploadAndParseSyllabus(file);
          if (parsedRes?.success && parsedRes?.syllabus?.weekBlocks?.length > 0) {
            detectedSyllabus = parsedRes.syllabus;
          }
        } catch (sylErr) {
          console.warn("Syllabus week-block parse skipped:", sylErr?.message || sylErr);
        }
      }
      setParsedSyllabus(detectedSyllabus);

      const extractedCOs = detectedSyllabus?.courseOutcomes?.length
        ? detectedSyllabus.courseOutcomes
            .map((co) => (typeof co === "string" ? co : `${co.id ? `${co.id}. ` : ""}${co.text || ""}`.trim()))
            .filter(Boolean)
            .join("\n")
        : "";
      const extractedLOs = detectedSyllabus?.weekBlocks?.length
        ? detectedSyllabus.weekBlocks
            .flatMap((b) => b.learningObjectives || [])
            .map((lo) => (typeof lo === "string" ? lo : `${lo.id ? `${lo.id}: ` : ""}${lo.text || ""}${lo.co ? ` (${lo.co})` : ""}`.trim()))
            .filter(Boolean)
            .join("\n")
        : "";

      const guessedTitle = form.title || file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      const finalText = text.trim() || `Reference File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
      setForm(f => ({
        ...f,
        title: guessedTitle,
        sourceContent: finalText,
        fileName: file.name,
        learningOutcomes: f.learningOutcomes || extractedCOs,
        objectives: f.objectives || extractedLOs,
      }));
      const nonExamCount = detectedSyllabus
        ? detectedSyllabus.weekBlocks.filter((b) => b.type !== "exam").length
        : 0;
      setFileInfo({ name: file.name, chars: finalText.length, weekCount: nonExamCount });
    } catch (err) {
      console.warn("File read error:", err);
      const guessedTitle = form.title || file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      setForm(f => ({ ...f, title: guessedTitle, sourceContent: `File: ${file.name}`, fileName: file.name }));
      setFileInfo({ name: file.name, chars: file.size });
    }
    setFileLoading(false);
  };

  const create = (e) => {
    e.preventDefault();
    if (!form.subjectId || !form.title) return;

    let finalSubjectId = null;

    if (form.subjectId === "other") {
      const codeTrimmed = (form.customSubjectCode || "").trim().toUpperCase();
      const nameTrimmed = (form.customSubjectName || "").trim();
      if (!codeTrimmed || !nameTrimmed) {
        setMsg("Please enter both Subject Code and Subject Name for your custom subject.");
        return;
      }

      // Check if a subject with this code already exists
      let existingSub = DB.subjects.find(s => s.code.toUpperCase() === codeTrimmed);
      if (!existingSub) {
        const newId = genId();
        const accessCode = genCode(codeTrimmed.slice(0, 3) || "SUB");
        const outcomesArr = form.learningOutcomes
          ? form.learningOutcomes.split("\n").map(s => s.trim()).filter(Boolean)
          : [];
        const objectivesArr = form.objectives
          ? form.objectives.split("\n").map(s => s.trim()).filter(Boolean)
          : [];

        existingSub = {
          id: newId,
          code: codeTrimmed,
          name: nameTrimmed,
          description: form.description || `${nameTrimmed} Laboratory Course`,
          instructorId: user.id,
          accessCode,
          learningOutcomes: outcomesArr,
          learningObjectives: objectivesArr,
        };
        DB.subjects.push(existingSub);
      }
      finalSubjectId = existingSub.id;
    } else {
      finalSubjectId = isNaN(Number(form.subjectId)) ? form.subjectId : Number(form.subjectId);
    }

    const selectedSub = availableSubjects.find(s => String(s.id) === String(finalSubjectId)) || DB.subjects.find(s => s.id === finalSubjectId);
    const fallbackCOs = getSubjectCOs(selectedSub).join("\n");
    const fallbackLOs = getSubjectLOs(selectedSub).join("\n");

    const t = {
      id: genId(),
      subjectId: finalSubjectId,
      title: form.title,
      description:
        inputMode === "manual"
          ? form.description
          : fileInfo
          ? `Reference File: ${fileInfo.name}`
          : "Reference material uploaded by instructor.",
      learningOutcomes: form.learningOutcomes || fallbackCOs,
      objectives: form.objectives || fallbackLOs,
      materials: inputMode === "manual" ? form.materials : "",
      sourceContent: inputMode === "file" ? form.sourceContent : "",
      fileName: inputMode === "file" && fileInfo ? fileInfo.name : (form.fileName || ""),
      ...(inputMode === "file" && parsedSyllabus ? { parsedSyllabus } : {}),
      status: form.status,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    DB.topics.push(t);
    flush();
    if (inputMode === "file" && parsedSyllabus?.weekBlocks?.length > 0 && finalSubjectId) {
      confirmSubjectSyllabus(finalSubjectId, parsedSyllabus).catch((err) =>
        console.warn("Could not sync parsed syllabus to subject:", err?.message || err)
      );
    }
    setMsg("Lab topic created with Course Learning Outcomes (COs) and Learning Objectives (LOs)!");
    setShowForm(false);
    resetForm();
    setPage("generate:" + t.id);
  };

  const deleteTopic = (t) => {
    DB.topics = DB.topics.filter(x => x.id !== t.id);
    DB.questions = DB.questions.filter(q => q.topicId !== t.id);
    flush();
    setMsg("Deleted.");
    setDeleteConfirm(null);
    forceUpdate(n => n + 1);
  };

  const selectedSub = form.subjectId === "other" ? null : availableSubjects.find(s => String(s.id) === String(form.subjectId));

  const sidebarItems = sidebar || INSTRUCTOR_SIDEBAR_ITEMS;

  return (
    <div className="layout">
      <Sidebar items={sidebarItems} active="topics" onNav={setPage} />
      <main className="main fade-in">
        <BackButton label="Back to Dashboard" fallback={ROUTES.INSTRUCTOR.DASHBOARD} onBack={() => setPage ? setPage("dashboard") : router?.navigate(ROUTES.INSTRUCTOR.DASHBOARD)} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Lab Topics</h1>
            <p>
              Laboratory topics and activities for your assigned courses in <strong>{currentSY.schoolYearName}</strong>.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <SchoolYearFilter
              selectedYearId={selectedSyId}
              onChange={handleSchoolYearChange}
              showManageButton={false}
            />
            <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
              {showForm ? "× Close Form" : "+ New Lab Topic"}
            </button>
          </div>
        </div>

        {msg && <div className="alert al-ok">{msg}</div>}
        {mySubjects.length === 0 && <div className="alert al-warn">Create a subject first. <a href="/instructor/subjects" onClick={(e) => { e.preventDefault(); setPage("subjects"); }}>Go to Subjects →</a></div>}

        {showForm && (
          <div className="card mb20">
            <div className="card-h">
              <h3 style={{ margin: 0 }}>Create New Lab Topic</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)} aria-label="Close create topic form">×</button>
            </div>
            <div className="card-b">
              <form onSubmit={create}>
                <div className="grid2">
                  <div className="fg">
                    <label className="fl">Subject *</label>
                    <select className="fc" value={form.subjectId} onChange={handleSubjectChange} required>
                      <option value="">Select subject</option>
                      {mySubjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.code === s.name || !s.name ? s.code : `${s.code} — ${s.name}`}
                        </option>
                      ))}
                      <option value="other">Other (Please specify...)</option>
                    </select>
                  </div>
                  <div className="fg">
                    <label className="fl">Lab Topic Title *</label>
                    <input className="fc" placeholder="e.g. Enterprise Architecture Zachman Framework & ArchiMate Modeling" value={form.title} onChange={set("title")} required />
                  </div>
                </div>

                {/* Custom Subject Specification Fields */}
                {form.subjectId === "other" && (
                  <div
                    style={{
                      marginBottom: 16,
                      padding: "14px 18px",
                      background: "linear-gradient(135deg, rgba(234, 88, 12, 0.04), rgba(249, 115, 22, 0.06))",
                      border: "1.5px dashed #F97316",
                      borderRadius: "var(--r1)",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: ".86rem", color: "#C2410C", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                      <span></span>
                      <span>Specify Custom Subject (Will be saved to your Subjects catalog)</span>
                    </div>
                    <div className="grid2" style={{ gap: 14 }}>
                      <div className="fg" style={{ margin: 0 }}>
                        <label className="fl">Subject Code *</label>
                        <input
                          className="fc"
                          placeholder="e.g. CS101, IT312, NET201"
                          value={form.customSubjectCode}
                          onChange={set("customSubjectCode")}
                          required
                          autoFocus
                        />
                        <div className="fhint">Course code (e.g. CS101, IT311)</div>
                      </div>
                      <div className="fg" style={{ margin: 0 }}>
                        <label className="fl">Subject / Course Name *</label>
                        <input
                          className="fc"
                          placeholder="e.g. Mobile Application Development"
                          value={form.customSubjectName}
                          onChange={set("customSubjectName")}
                          required
                        />
                        <div className="fhint">Full course title as indicated in syllabus</div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="fg">
                  <label className="fl">How would you like to provide the lab topic content?</label>
                  <div className="mode-tabs">
                    <button type="button" className={"mode-tab" + (inputMode === "manual" ? " active" : "")} onClick={() => setInputMode("manual")}>Manual Entry</button>
                    <button type="button" className={"mode-tab" + (inputMode === "file" ? " active" : "")} onClick={() => setInputMode("file")}>Upload File</button>
                  </div>
                </div>

                {inputMode === "manual" ? (
                  <>
                    <div className="fg">
                      <label className="fl">Description</label>
                      <textarea className="fc" rows={2} placeholder="Brief summary of this laboratory activity..." value={form.description} onChange={set("description")} />
                    </div>

                    <div className="grid2">
                      <div className="fg">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                          <label className="fl" style={{ margin: 0 }}>Course Learning Outcomes (COs) *</label>
                          <span className="txs tm">One per line</span>
                        </div>
                        <textarea
                          className="fc"
                          rows={4}
                          placeholder="e.g. CO1. Evaluate concepts, methods, frameworks and approaches...&#10;CO2. Analyze service value chains..."
                          value={form.learningOutcomes}
                          onChange={set("learningOutcomes")}
                          required
                        />
                        <div className="fhint">Official Course Outcomes aligned to STI WNU syllabus curriculum.</div>
                      </div>

                      <div className="fg">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                          <label className="fl" style={{ margin: 0 }}>Learning Objectives (LOs) *</label>
                          <span className="txs tm">One per line</span>
                        </div>
                        <textarea
                          className="fc"
                          rows={4}
                          placeholder="e.g. LO1. Establish a clear understanding of enterprise architecture... (CO1)&#10;LO2. Analyze symbolic and semantic models... (CO1)"
                          value={form.objectives}
                          onChange={set("objectives")}
                          required
                        />
                        <div className="fhint">Measurable lab session objectives mapped to the Course Outcomes.</div>
                      </div>
                    </div>

                    <div className="fg">
                      <label className="fl">Materials / Equipment</label>
                      <textarea className="fc" rows={2} placeholder="One per line (e.g. PC / Laptop, Arduino UNO, ArchiMate 3.2, VS Code)..." value={form.materials} onChange={set("materials")} />
                    </div>
                  </>
                ) : (
                  <div className="fg">
                    <label className="fl">Upload Lab Topic File</label>
                    <label className="dropzone" style={{ display: "block" }}>
                      <div style={{ fontSize: 26, marginBottom: 6 }}></div>
                      <div className="ts fw6" style={{ color: "var(--p)" }}>{fileLoading ? "Reading file..." : "Click to choose a file"}</div>
                      <div className="txs tm mt4">Supports all files (PDF, DOCX, TXT, etc.)</div>
                      <input type="file" onChange={handleFile} style={{ display: "none" }} />
                    </label>
                    {fileError && <div className="alert al-err mt8" style={{ marginBottom: 0 }}>{fileError}</div>}
                    {fileInfo && !fileError && (
                      <div className="fac gap8 mt8" style={{ flexWrap: "wrap" }}>
                        <span className="file-chip">{fileInfo.name}</span>
                        <span className="txs tm">
                          {fileInfo.weekCount > 0
                            ? `Detected ${fileInfo.weekCount} week blocks from syllabus`
                            : "File ready for AI generation"}
                        </span>
                      </div>
                    )}

                    {/* Both COs and LOs in File Mode */}
                    <div className="grid2 mt12 mb12">
                      <div className="fg" style={{ margin: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                          <label className="fl" style={{ margin: 0 }}>Course Learning Outcomes (COs)</label>
                          <span className="txs tm">One per line</span>
                        </div>
                        <textarea
                          className="fc"
                          rows={3}
                          value={form.learningOutcomes}
                          onChange={set("learningOutcomes")}
                          placeholder="Inherited from subject syllabus or extracted from file..."
                        />
                      </div>
                      <div className="fg" style={{ margin: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                          <label className="fl" style={{ margin: 0 }}>Learning Objectives (LOs)</label>
                          <span className="txs tm">One per line</span>
                        </div>
                        <textarea
                          className="fc"
                          rows={3}
                          value={form.objectives}
                          onChange={set("objectives")}
                          placeholder="Inherited from subject syllabus or extracted from file..."
                        />
                      </div>
                    </div>
                    <div className="fhint">This content and curriculum contract will be used as the reference material when generating laboratory exercises.</div>
                  </div>
                )}

                <div className="fac gap8 mt16">
                  <button type="submit" className="btn btn-primary">Save & Generate →</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Topics Table */}
        <div className="card">
          <div className="card-h">
            <h3 style={{ margin: 0 }}>All Lab Topics</h3>
            <span className="txs tm">{myTopics.length} topics</span>
          </div>
          <div className="card-b" style={{ padding: 0 }}>
            {myTopics.length === 0 ? (
              <div className="empty">
                <div className="ei"></div>
                <h3>No lab topics yet</h3>
                <p className="txs tm mt4">Click "+ New Lab Topic" to create your first activity.</p>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Topic Title</th>
                      <th>Subject</th>
                      <th>Curriculum Standards</th>
                      <th>Questions</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myTopics.map(t => {
                      const sub = mySubjects.find(s => String(s.id) === String(t.subjectId));
                      const qCount = DB.questions.filter(q => String(q.topicId) === String(t.id)).length;
                      const cos = getTopicCOs(t, sub);
                      const los = getTopicLOs(t, sub);

                      return (
                        <tr key={t.id}>
                          <td>
                            <div className="fw7">{t.title}</div>
                            <div className="txs tm">{t.createdAt}</div>
                          </td>
                          <td>
                            <span className="badge b-blue">{sub && sub.code}</span>
                          </td>
                          <td>
                            <div className="fac gap6" style={{ flexWrap: "wrap" }}>
                              <span className="badge b-purple" title="Course Learning Outcomes (CO)">
                                {cos.length} COs
                              </span>
                              <span className="badge b-blue" title="Learning Objectives (LO)">
                                {los.length} LOs
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: "1px 6px", fontSize: ".72rem" }}
                                onClick={() => setSelectedTopicForDetails({ ...t, sub, cos, los })}
                                title="View Outcomes & Objectives details"
                              >
                                Show View
                              </button>
                            </div>
                          </td>
                          <td>
                            <span className="fw7">{qCount}</span> <span className="txs tm">q's</span>
                          </td>
                          <td>
                            <span className={"badge " + (t.status === "published" ? "b-green" : "b-gray")}>
                              {t.status === "published" ? "● Published" : "○ Draft"}
                            </span>
                          </td>
                          <td>
                            <div className="fac gap7">
                              <button className="btn btn-primary btn-sm" onClick={() => setPage("generate:" + t.id)}>
                                Generate
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(t)}>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Topic Standards Details Modal */}
        {selectedTopicForDetails && (
          <div className="modal-backdrop">
            <div className="modal" style={{ maxWidth: 680 }}>
              <div className="modal-h">
                <div>
                  <div className="fac gap8">
                    <span className="badge b-blue">{selectedTopicForDetails.sub?.code || "Subject"}</span>
                    <span className="txs tm">Topic #{selectedTopicForDetails.id}</span>
                  </div>
                  <h3 style={{ margin: "4px 0 0" }}>{selectedTopicForDetails.title}</h3>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelectedTopicForDetails(null)} aria-label="Close topic details dialog">×</button>
              </div>
              <div className="modal-b">
                {selectedTopicForDetails.description && (
                  <div className="mb16">
                    <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Description</div>
                    <div className="ts tl">{selectedTopicForDetails.description}</div>
                  </div>
                )}

                <div className="mb16">
                  <div className="txs fw7 tm mb6" style={{ textTransform: "uppercase", color: "var(--p)" }}>
                    Course Learning Outcomes ({selectedTopicForDetails.cos.length} COs)
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {selectedTopicForDetails.cos.map((co, i) => (
                      <div key={i} style={{ padding: "8px 12px", background: "rgba(30, 58, 138, 0.04)", borderRadius: 6, border: "1px solid rgba(30, 58, 138, 0.12)", fontSize: ".84rem" }}>
                        {co}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mb16">
                  <div className="txs fw7 tm mb6" style={{ textTransform: "uppercase", color: "var(--s)" }}>
                    Learning Objectives ({selectedTopicForDetails.los.length} LOs)
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 220, overflowY: "auto" }}>
                    {selectedTopicForDetails.los.map((lo, i) => (
                      <div key={i} style={{ padding: "8px 12px", background: "#f8fafc", borderRadius: 6, border: "1px solid var(--b0)", fontSize: ".84rem" }}>
                        {lo}
                      </div>
                    ))}
                  </div>
                </div>

                {selectedTopicForDetails.materials && (
                  <div>
                    <div className="txs fw7 tm mb4" style={{ textTransform: "uppercase" }}>Materials / Equipment</div>
                    <div className="ts tl" style={{ whiteSpace: "pre-line" }}>{selectedTopicForDetails.materials}</div>
                  </div>
                )}
              </div>
              <div className="modal-f fb">
                <button className="btn btn-primary" onClick={() => { const tid = selectedTopicForDetails.id; setSelectedTopicForDetails(null); setPage("generate:" + tid); }}>
                  Go to AI Generator
                </button>
                <button className="btn btn-ghost" onClick={() => setSelectedTopicForDetails(null)}>Close</button>
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          open={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={() => deleteTopic(deleteConfirm)}
          title="Delete Lab Topic?"
          message={"This permanently deletes \"" + (deleteConfirm && deleteConfirm.title) + "\" and all " + (deleteConfirm ? DB.questions.filter(q => q.topicId === deleteConfirm.id).length : 0) + " questions attached to it. Student submissions tied to this topic will remain but lose their question context. This cannot be undone."}
          requireTextMatch={deleteConfirm ? deleteConfirm.title : ""}
          confirmLabel="Delete Topic"
          danger
        />
      </main>
    </div>
  );
}
