import React from "react";
import STILabManualHeader from "../common/STILabManualHeader";
import COSC1003ManualDocument from "./COSC1003ManualDocument";
import {
  STI_VISION_MISSION,
  OFFICIAL_RUBRICS,
  LAB_POINTS,
  BSCS_PROGRAM_OUTCOMES,
  SYLLABUS_GRADING_DISTRIBUTION,
  SYLLABUS_SIGNATURE_ROLES,
} from "../../constants/syllabusConfig";

function SignatureRow({ signatories = {}, tableStyle, tdCell }) {
  return (
    <table style={{ ...tableStyle, marginBottom: "18px" }}>
      <tbody>
        <tr>
          {SYLLABUS_SIGNATURE_ROLES.map((sig) => {
            const nameVal = signatories?.[sig.key]?.name || "";
            const titleVal = signatories?.[sig.key]?.title || sig.role;
            return (
              <td key={sig.key} style={{ ...tdCell, width: "33.33%", padding: "6px 10px" }}>
                <div style={{ fontSize: "11px", marginBottom: "18px" }}>{sig.label}</div>
                <div style={{ fontWeight: "bold", fontSize: "11.5px", minHeight: "15px" }}>
                  {nameVal}
                </div>
                <div style={{ fontSize: "11px", color: "#334155" }}>{titleVal}</div>
              </td>
            );
          })}
        </tr>
      </tbody>
    </table>
  );
}

/**
 * OfficialLabManualTableDoc
 *
 * Landscape syllabus-aligned laboratory manual format matching the STI WNU CICT
 * reference syllabus PDFs: thin black borders, #FFFF00 yellow headers, Page 1 VMO/IO & Course Outcomes
 * with PO 1-10 matrix, Page 2 References & Grading System, Course Content table with shaded period rows,
 * interactive Pre-Lab/In-Lab/Post-Lab & Rubric, 3-cell Signature row, and Attachment A.
 *
 * All course-specific content is populated strictly from the uploaded syllabus & AI-generated manual.
 */
export default function OfficialLabManualTableDoc({
  manual,
  activeCourse,
  block,
  activities = null,
  steps = [],
  preLab = [],
  postLab = [],
  isInstructorCopy = true,
  studentAnswers = {},
  onAnswerChange = null,
  completedSteps = {},
  onToggleStep = null,
  signatories: signatoriesProp = null,
  format = "cosc1003",
}) {
  if (format !== "legacy") {
    return (
      <COSC1003ManualDocument
        manual={manual}
        activeCourse={activeCourse}
        block={block}
        activities={activities}
        isInstructorCopy={isInstructorCopy}
        studentAnswers={studentAnswers}
        onAnswerChange={onAnswerChange}
        signatories={signatoriesProp}
      />
    );
  }
  const syllabus = manual?.syllabus || activeCourse?.parsedSyllabus || activeCourse?.syllabus || {};
  const blk = block || manual?.block || {};

  const courseCode = activeCourse?.code || manual?.courseCode || syllabus?.courseCode || "";
  const courseTitle = activeCourse?.title || activeCourse?.name || manual?.courseTitle || syllabus?.courseTitle || "";
  const credit = activeCourse?.credit || activeCourse?.units || syllabus?.credit || syllabus?.units || "";
  const courseDescription = activeCourse?.description || manual?.courseDescription || syllabus?.courseDescription || "";
  const prerequisite = activeCourse?.prerequisite || syllabus?.prerequisite || syllabus?.prerequisites || "";

  const courseOutcomes = Array.isArray(syllabus?.courseOutcomes)
    ? syllabus.courseOutcomes
    : Array.isArray(manual?.courseOutcomes)
    ? manual.courseOutcomes
    : [];
  const poMatrix = syllabus?.poMatrix || manual?.poMatrix || {};

  const mandatedBook = syllabus?.mandatedBook ?? manual?.mandatedBook ?? "";
  const coursewareRefs = Array.isArray(syllabus?.coursewareReferences)
    ? syllabus.coursewareReferences
    : syllabus?.coursewareReferences
    ? [syllabus.coursewareReferences]
    : [];
  const bookRefs = Array.isArray(syllabus?.bookReferences)
    ? syllabus.bookReferences
    : syllabus?.bookReferences
    ? [syllabus.bookReferences]
    : [];
  const courseReqs = Array.isArray(syllabus?.courseRequirements)
    ? syllabus.courseRequirements
    : syllabus?.courseRequirements
    ? [syllabus.courseRequirements]
    : [];

  const assessmentTask = manual?.assessmentTask || blk?.assessmentTasks?.[0] || "";
  const weekLabel = blk?.weekLabel || manual?.weekLabel || "";
  const lecHours = blk?.lecHours ?? manual?.lecHours ?? "";
  const labHours = blk?.labHours ?? manual?.labHours ?? "";
  const topicTitle = blk?.topic || manual?.topic || manual?.title || "";
  const subtopics = blk?.subtopics || manual?.subtopics || [];
  const teachingActivities = blk?.teachingActivities || manual?.teachingActivities || [];
  const learningObjectives = blk?.learningObjectives || manual?.learningObjectives || [];

  // Build Course Content rows from syllabus contentRows or current week block
  const rawContentRows = Array.isArray(syllabus?.contentRows) && syllabus.contentRows.length > 0
    ? syllabus.contentRows
    : [
        ...(blk?.period ? [{ isPeriodHeader: true, period: blk.period }] : []),
        {
          learningObjectives: learningObjectives.length > 0
            ? learningObjectives
            : manual?.objectives
            ? (Array.isArray(manual.objectives) ? manual.objectives : [manual.objectives])
            : [],
          week: weekLabel,
          lecHrs: lecHours,
          labHrs: labHours,
          topic: topicTitle,
          subtopics,
          teachingActivity: teachingActivities.length > 0 ? teachingActivities : ["Lecture", "Demonstration", "Hands-on Activity"],
          assessmentTask: assessmentTask,
          courseOutcomes: blk?.courseOutcomes || syllabus?.rowCourseOutcomes || "",
          slide: blk?.slide ?? "",
          iGuide: blk?.iGuide ?? "",
          studentHandouts: blk?.studentHandouts ?? "",
        },
      ];

  // Optional columns appear ONLY if the uploaded syllabus includes them
  const hasCOCol = rawContentRows.some((r) => !r.isPeriodHeader && Boolean(r.courseOutcomes));
  const hasSlideCol = rawContentRows.some((r) => !r.isPeriodHeader && r.slide !== undefined && r.slide !== "");
  const hasIGuideCol = rawContentRows.some((r) => !r.isPeriodHeader && r.iGuide !== undefined && r.iGuide !== "");
  const hasHandoutsCol = rawContentRows.some((r) => !r.isPeriodHeader && r.studentHandouts !== undefined && r.studentHandouts !== "");

  const inLabList = steps && steps.length > 0 ? steps : manual?.inLab || [];
  const preLabList = preLab && preLab.length > 0 ? preLab : manual?.preLab || [];
  const postLabList = postLab && postLab.length > 0 ? postLab : manual?.postLab || [];
  const rubricData = manual?.rubric || OFFICIAL_RUBRICS.PROGRAMMING;

  const signatories = {
    preparedBy: {
      name: manual?.signatories?.preparedBy?.name || manual?.instructorName || "",
      title: manual?.signatories?.preparedBy?.title || "Faculty",
    },
    reviewedBy: {
      name: manual?.signatories?.reviewedBy?.name || "",
      title: manual?.signatories?.reviewedBy?.title || "Program Head",
    },
    verifiedBy: {
      name: manual?.signatories?.verifiedBy?.name || "",
      title: manual?.signatories?.verifiedBy?.title || "Dean",
    },
  };

  const tableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    border: "1px solid #000000",
    marginBottom: "12px",
    background: "#ffffff",
    fontSize: "12px",
    lineHeight: "1.4",
    color: "#000000",
  };

  const thYellow = {
    background: "#FFFF00",
    color: "#000000",
    border: "1px solid #000000",
    padding: "6px 8px",
    fontWeight: "bold",
    textAlign: "left",
  };

  const thYellowCenter = {
    ...thYellow,
    textAlign: "center",
  };

  const tdCell = {
    border: "1px solid #000000",
    padding: "6px 8px",
    verticalAlign: "top",
  };

  const tdCellCenter = {
    ...tdCell,
    textAlign: "center",
  };

  const formatHrs = (v) => (v === 0 || v === "0" || v === "" || v === null || v === undefined ? "-" : v);

  let objectiveCounter = 0;

  return (
    <div
      className="official-sti-lab-manual-doc"
      style={{
        background: "#ffffff",
        color: "#000000",
        padding: "18px",
        maxWidth: "1180px",
        margin: "0 auto",
        fontFamily: "Calibri, Arial, sans-serif",
      }}
    >
      {/* ==================== PAGE 1 LAYOUT ==================== */}
      <STILabManualHeader
        courseCode={courseCode}
        title="LABORATORY MANUAL & COURSE SYLLABUS"
        isInstructorCopy={isInstructorCopy}
      />

      {/* Vision, Mission, Core Values (Left) + Institutional Outcomes (Right) */}
      <table style={tableStyle}>
        <tbody>
          <tr>
            <td style={{ ...tdCell, width: "36%", fontSize: "11.5px" }}>
              <div style={{ fontWeight: "bold", marginBottom: 3 }}>STI WNU VISION:</div>
              <div style={{ marginBottom: 10 }}>{STI_VISION_MISSION.vision}</div>
              <div style={{ fontWeight: "bold", marginBottom: 3 }}>STI WNU MISSION:</div>
              <div style={{ marginBottom: 10 }}>{STI_VISION_MISSION.mission}</div>
              <div style={{ fontWeight: "bold", marginBottom: 3 }}>STI WNU CORE VALUES:</div>
              <div>{STI_VISION_MISSION.coreValues}</div>
            </td>
            <td style={{ ...tdCell, width: "64%", fontSize: "11.5px" }}>
              <div style={{ fontWeight: "bold", marginBottom: 6 }}>STI WNU INSTITUTIONAL OUTCOMES:</div>
              {STI_VISION_MISSION.institutionalOutcomes.map((io) => (
                <div key={io.code} style={{ marginBottom: 6 }}>
                  <strong>{io.title} ({io.code}):</strong> {io.text}
                </div>
              ))}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Full-width Course Header Rows in Exact Order */}
      <table style={tableStyle}>
        <tbody>
          <tr>
            <td style={{ ...tdCell, width: "22%" }}>
              <strong>COURSE CODE:</strong> {courseCode}
            </td>
            <td style={{ ...tdCell, width: "50%" }}>
              <strong>COURSE TITLE:</strong> {courseTitle}
            </td>
            <td style={{ ...tdCell, width: "28%", fontWeight: "bold" }}>
              {credit}
            </td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontWeight: "bold" }}>COURSE DESCRIPTION:</td>
            <td colSpan={2} style={tdCell}>
              {courseDescription}
            </td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontWeight: "bold" }}>PRE-REQUISITE:</td>
            <td colSpan={2} style={tdCell}>
              {prerequisite}
            </td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontSize: "11px" }}>
              <div style={{ fontWeight: "bold", marginBottom: 8 }}>COURSE OUTCOMES:</div>
              <div style={{ fontWeight: "bold" }}>Legend:</div>
              <div>I - Introduce (Concepts &amp; Theories)</div>
              <div>E - Evaluation (Applications)</div>
              <div>D - Demonstrate (I+E)</div>
              <div>* - Refer to Attachment A</div>
            </td>
            <td colSpan={2} style={{ ...tdCell, padding: 0 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11.5px" }}>
                <thead>
                  <tr>
                    <th rowSpan={2} style={{ ...tdCell, textAlign: "left", width: "60%", borderTop: "none", borderLeft: "none" }}>
                      At the end of the course, students should be able to:
                    </th>
                    <th colSpan={10} style={{ ...tdCellCenter, fontWeight: "bold", borderTop: "none", borderRight: "none" }}>
                      BSCS Program Outcomes*
                    </th>
                  </tr>
                  <tr>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <th key={n} style={{ ...tdCellCenter, width: "4%", borderRight: n === 10 ? "none" : "1px solid #000" }}>
                        {n}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ ...tdCell, borderBottom: "none", borderLeft: "none" }}>
                      {courseOutcomes.length > 0 ? (
                        courseOutcomes.map((co, idx) => (
                          <div key={idx} style={{ marginBottom: 3 }}>
                            {typeof co === "string" ? co : `${co.code || `CO${idx + 1}`}. ${co.text || co.description || ""}`}
                          </div>
                        ))
                      ) : null}
                    </td>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <td key={n} style={{ ...tdCellCenter, fontWeight: "bold", borderBottom: "none", borderRight: n === 10 ? "none" : "1px solid #000" }}>
                        {poMatrix?.[n] || poMatrix?.[String(n)] || ""}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      <SignatureRow signatories={signatories} tableStyle={tableStyle} tdCell={tdCell} />

      {/* ==================== PAGE 2 LAYOUT ==================== */}
      <table style={tableStyle}>
        <tbody>
          <tr>
            <td style={{ ...tdCell, width: "24%", fontWeight: "bold" }}>MANDATED BOOK:</td>
            <td style={{ ...tdCell, width: "76%" }}>{mandatedBook}</td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontWeight: "bold" }}>COURSEWARE REFERENCES:</td>
            <td style={tdCell}>
              {coursewareRefs.map((ref, idx) => (
                <div key={idx}>{ref}</div>
              ))}
            </td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontWeight: "bold" }}>BOOK REFERENCES:</td>
            <td style={tdCell}>
              {bookRefs.map((ref, idx) => (
                <div key={idx}>{ref}</div>
              ))}
            </td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontWeight: "bold" }}>COURSE REQUIREMENTS:</td>
            <td style={tdCell}>
              {courseReqs.map((req, idx) => (
                <div key={idx}>{req}</div>
              ))}
            </td>
          </tr>
          <tr>
            <td style={{ ...tdCell, fontWeight: "bold" }}>GRADING SYSTEM:</td>
            <td style={tdCell}>
              <div style={{ marginBottom: 4 }}>The following percentage distribution shall be followed:</div>
              <table style={{ width: "260px", borderCollapse: "collapse", fontSize: "11.5px", marginBottom: 10 }}>
                <tbody>
                  {SYLLABUS_GRADING_DISTRIBUTION.terms.map((t) => (
                    <tr key={t.label}>
                      <td style={{ padding: "1px 4px" }}>{t.label}</td>
                      <td style={{ padding: "1px 4px", textAlign: "right" }}>{t.weight}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "1px solid #000", fontWeight: "bold" }}>
                    <td style={{ padding: "2px 4px" }}>Total</td>
                    <td style={{ padding: "2px 4px", textAlign: "right" }}>100%</td>
                  </tr>
                </tbody>
              </table>
              <div style={{ marginBottom: 4 }}>The following are the recommended periodical grade components for this course:</div>
              <div style={{ fontWeight: "bold" }}>Lecture:</div>
              <table style={{ width: "340px", borderCollapse: "collapse", fontSize: "11.5px", marginBottom: 8 }}>
                <tbody>
                  {SYLLABUS_GRADING_DISTRIBUTION.lectureComponents.map((c) => (
                    <tr key={c.label}>
                      <td style={{ padding: "1px 4px 1px 14px" }}>{c.label}</td>
                      <td style={{ padding: "1px 4px", textAlign: "right" }}>{c.weight}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "1px solid #000", fontWeight: "bold" }}>
                    <td style={{ padding: "2px 4px 2px 14px" }}>Total</td>
                    <td style={{ padding: "2px 4px", textAlign: "right" }}>100%</td>
                  </tr>
                </tbody>
              </table>
              <div style={{ fontWeight: "bold" }}>Laboratory:</div>
              <table style={{ width: "340px", borderCollapse: "collapse", fontSize: "11.5px" }}>
                <tbody>
                  {SYLLABUS_GRADING_DISTRIBUTION.laboratoryComponents.map((c) => (
                    <tr key={c.label}>
                      <td style={{ padding: "1px 4px 1px 14px" }}>{c.label}</td>
                      <td style={{ padding: "1px 4px", textAlign: "right" }}>{c.weight}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      <SignatureRow signatories={signatories} tableStyle={tableStyle} tdCell={tdCell} />

      {/* ==================== COURSE CONTENT TABLE ==================== */}
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "13px", marginBottom: 6 }}>
        Course Content
      </div>
      <table style={tableStyle}>
        <thead>
          <tr>
            {hasCOCol && <th style={{ ...thYellowCenter, width: "7%" }}>COURSE OUTCOMES</th>}
            <th style={{ ...thYellowCenter, width: "26%" }}>LEARNING OBJECTIVES</th>
            <th style={{ ...thYellowCenter, width: "6%" }}>Week</th>
            <th style={{ ...thYellowCenter, width: "5%" }}>LEC Hrs</th>
            <th style={{ ...thYellowCenter, width: "5%" }}>LAB Hrs</th>
            <th style={{ ...thYellowCenter, width: "24%" }}>TOPICS</th>
            {hasSlideCol && <th style={{ ...thYellowCenter, width: "5%" }}>SLIDE</th>}
            {hasIGuideCol && <th style={{ ...thYellowCenter, width: "5%" }}>I-GUIDE</th>}
            {hasHandoutsCol && <th style={{ ...thYellowCenter, width: "6%" }}>Student Handouts</th>}
            <th style={{ ...thYellowCenter, width: "16%" }}>TEACHING AND LEARNING ACTIVITY</th>
            <th style={{ ...thYellowCenter, width: "15%" }}>ASSESSMENT TASK</th>
          </tr>
        </thead>
        <tbody>
          {rawContentRows.map((row, rIdx) => {
            const colCount =
              7 +
              (hasCOCol ? 1 : 0) +
              (hasSlideCol ? 1 : 0) +
              (hasIGuideCol ? 1 : 0) +
              (hasHandoutsCol ? 1 : 0);

            if (row.isPeriodHeader) {
              return (
                <tr key={`period-${rIdx}`}>
                  <td colSpan={colCount} style={{ ...tdCell, background: "#B4C6E7", fontWeight: "bold", textTransform: "uppercase" }}>
                    {row.period}
                  </td>
                </tr>
              );
            }

            const objs = Array.isArray(row.learningObjectives) ? row.learningObjectives : [];
            const subs = Array.isArray(row.subtopics) ? row.subtopics : [];
            const tlas = Array.isArray(row.teachingActivity)
              ? row.teachingActivity
              : row.teachingActivity
              ? [row.teachingActivity]
              : [];
            const tasks = Array.isArray(row.assessmentTask)
              ? row.assessmentTask
              : row.assessmentTask
              ? [row.assessmentTask]
              : [];

            return (
              <tr key={`row-${rIdx}`}>
                {hasCOCol && <td style={tdCellCenter}>{row.courseOutcomes || ""}</td>}
                <td style={tdCell}>
                  {objs.map((obj, oIdx) => {
                    objectiveCounter += 1;
                    const text = typeof obj === "string" ? obj : obj.text || obj.objective || "";
                    return (
                      <div key={oIdx} style={{ display: "flex", gap: 6, marginBottom: 3 }}>
                        <span style={{ minWidth: 18, fontWeight: "bold" }}>{row.isExam ? "" : objectiveCounter}</span>
                        <span>{text}</span>
                      </div>
                    );
                  })}
                </td>
                <td style={tdCellCenter}>{row.week || ""}</td>
                <td style={tdCellCenter}>{formatHrs(row.lecHrs)}</td>
                <td style={tdCellCenter}>{formatHrs(row.labHrs)}</td>
                <td style={tdCell}>
                  {row.topic && <div style={{ fontWeight: "bold", marginBottom: 3 }}>{row.topic}</div>}
                  {subs.map((st, sIdx) => (
                    <div key={sIdx} style={{ marginLeft: 12 }}>
                      {st}
                    </div>
                  ))}
                </td>
                {hasSlideCol && <td style={tdCellCenter}>{row.slide ?? ""}</td>}
                {hasIGuideCol && <td style={tdCellCenter}>{row.iGuide ?? ""}</td>}
                {hasHandoutsCol && <td style={tdCellCenter}>{row.studentHandouts ?? ""}</td>}
                <td style={tdCell}>
                  {tlas.map((t, tIdx) => (
                    <div key={tIdx} style={{ marginBottom: 3 }}>{t}</div>
                  ))}
                </td>
                <td style={tdCell}>
                  {tasks.map((a, aIdx) => (
                    <div key={aIdx} style={{ marginBottom: 3 }}>{a}</div>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ==================== INTERACTIVE LAB ACTIVITIES (PRE-LAB / IN-LAB / POST-LAB / RUBRIC) ==================== */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={5} style={{ ...thYellow, fontSize: "13px" }}>
              PART I: PRE-LABORATORY ACTIVITIES ({LAB_POINTS.PRE_LAB} pts)
            </th>
          </tr>
          <tr>
            <th style={{ ...thYellowCenter, width: "8%" }}>Item #</th>
            <th style={{ ...thYellow, width: "47%" }}>Question / Conceptual Task</th>
            <th style={{ ...thYellowCenter, width: "8%" }}>CO</th>
            <th style={{ ...thYellowCenter, width: "9%" }}>Points</th>
            <th style={{ ...thYellow, width: "28%" }}>
              {isInstructorCopy ? "Model Answer / Key" : "Student Answer / Workspace"}
            </th>
          </tr>
        </thead>
        <tbody>
          {preLabList && preLabList.length > 0 ? (
            preLabList.map((q, idx) => {
              const qId = q.id || `prelab-${idx}`;
              const answerKey = q.answer || "";
              const options = q.options || q.choices || {};
              return (
                <tr key={qId}>
                  <td style={tdCellCenter}><strong>Q{idx + 1}</strong></td>
                  <td style={tdCell}>
                    <div>{q.question || q.task}</div>
                    {options && Object.keys(options).length > 0 && (
                      <div style={{ marginTop: "6px", fontSize: "11.5px", color: "#334155" }}>
                        {Object.entries(options).map(([k, v]) => (
                          <div key={k} style={{ marginLeft: "10px" }}>
                            <strong>{k.toUpperCase()}.</strong> {v}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td style={tdCellCenter}><strong>{q.co || "CO1"}</strong></td>
                  <td style={tdCellCenter}>{q.points || 5} pts</td>
                  <td style={{ ...tdCell, background: isInstructorCopy ? "#fffbeb" : "#ffffff" }}>
                    {isInstructorCopy ? (
                      q.type === "multiple_choice" || Object.keys(options).length > 0 ? (
                        <div style={{ color: "#0056b3", fontWeight: "bold" }}>
                          KEY: [ {answerKey.toUpperCase()} ]
                          {options[answerKey.toLowerCase()] && (
                            <span style={{ fontWeight: "normal", color: "#334155" }}> — {options[answerKey.toLowerCase()]}</span>
                          )}
                        </div>
                      ) : (
                        <div style={{ fontSize: "11.5px", whiteSpace: "pre-wrap" }}>{answerKey}</div>
                      )
                    ) : onAnswerChange ? (
                      <textarea
                        value={studentAnswers[qId] || ""}
                        onChange={(e) => onAnswerChange(qId, e.target.value)}
                        placeholder="Type your answer here..."
                        rows={3}
                        style={{ width: "100%", padding: "4px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "4px" }}
                      />
                    ) : (
                      <div style={{ minHeight: "40px", fontStyle: "italic", color: "#94a3b8" }}>[ Student Response Space ]</div>
                    )}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={5} style={{ ...tdCellCenter, fontStyle: "italic", color: "#64748b" }}>
                No pre-laboratory questions assigned.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={6} style={{ ...thYellow, fontSize: "13px" }}>
              PART II: IN-LABORATORY HANDS-ON PROCEDURES ({LAB_POINTS.IN_LAB} pts)
            </th>
          </tr>
          <tr>
            <th style={{ ...thYellowCenter, width: "8%" }}>Step #</th>
            <th style={{ ...thYellow, width: "35%" }}>Task / Procedure Instructions</th>
            <th style={{ ...thYellow, width: "20%" }}>Expected Verification</th>
            <th style={{ ...thYellowCenter, width: "6%" }}>CO</th>
            <th style={{ ...thYellowCenter, width: "7%" }}>Points</th>
            <th style={{ ...thYellow, width: "24%" }}>
              {isInstructorCopy ? "Verification Criteria" : "Student Telemetry & Verification"}
            </th>
          </tr>
        </thead>
        <tbody>
          {inLabList && inLabList.length > 0 ? (
            inLabList.map((step, idx) => {
              const stepNum = step.step || idx + 1;
              const title = step.t || step.task || `Step ${stepNum}`;
              const instruction = step.i || step.instruction || "";
              const expectedOutput = step.g || step.expectedOutput || "";
              const criteria = step.v || step.verificationCriteria || "";
              const part = step.part || "";
              const points = step.pts || step.points || 10;
              const co = step.co || "CO1";
              return (
                <tr key={idx}>
                  <td style={tdCellCenter}><strong>Step {stepNum}</strong></td>
                  <td style={tdCell}>
                    {part && <div style={{ color: "#0056b3", fontSize: "11px", fontWeight: "bold" }}>[{part}]</div>}
                    <div style={{ fontWeight: "bold", margin: "2px 0 4px" }}>{title}</div>
                    {instruction && <div style={{ fontSize: "11.5px", whiteSpace: "pre-wrap" }}>{instruction}</div>}
                  </td>
                  <td style={{ ...tdCell, fontSize: "11.5px" }}>{expectedOutput}</td>
                  <td style={tdCellCenter}><strong>{co}</strong></td>
                  <td style={tdCellCenter}>{points} pts</td>
                  <td style={{ ...tdCell, background: isInstructorCopy ? "#f8fafc" : "#ffffff", fontSize: "11.5px" }}>
                    {isInstructorCopy ? (
                      <div>
                        <div style={{ marginBottom: 4 }}>{expectedOutput}</div>
                        <div style={{ whiteSpace: "pre-wrap" }}>{criteria}</div>
                      </div>
                    ) : (
                      <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: onToggleStep ? "pointer" : "default" }}>
                        <input
                          type="checkbox"
                          checked={Boolean(completedSteps[idx])}
                          onChange={() => onToggleStep && onToggleStep(idx)}
                          disabled={!onToggleStep}
                        />
                        <span style={{ fontWeight: "bold", fontSize: "11px" }}>Step Completed &amp; Verified</span>
                      </label>
                    )}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={6} style={{ ...tdCellCenter, fontStyle: "italic", color: "#64748b" }}>
                No hands-on procedures assigned.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={5} style={{ ...thYellow, fontSize: "13px" }}>
              PART III: POST-LABORATORY EVALUATION &amp; REFLECTION ({LAB_POINTS.POST_LAB} pts)
            </th>
          </tr>
          <tr>
            <th style={{ ...thYellowCenter, width: "8%" }}>Item #</th>
            <th style={{ ...thYellow, width: "47%" }}>Analysis / Reflection Question</th>
            <th style={{ ...thYellowCenter, width: "8%" }}>CO</th>
            <th style={{ ...thYellowCenter, width: "9%" }}>Points</th>
            <th style={{ ...thYellow, width: "28%" }}>
              {isInstructorCopy ? "Model Answer / Rubric" : "Student Analysis Space"}
            </th>
          </tr>
        </thead>
        <tbody>
          {postLabList && postLabList.length > 0 ? (
            postLabList.map((q, idx) => {
              const qId = q.id || `postlab-${idx}`;
              const answerKey = q.answer || "";
              return (
                <tr key={qId}>
                  <td style={tdCellCenter}><strong>Item {idx + 1}</strong></td>
                  <td style={tdCell}>{q.question || q.task}</td>
                  <td style={tdCellCenter}><strong>{q.co || "CO1"}</strong></td>
                  <td style={tdCellCenter}>{q.points || 10} pts</td>
                  <td style={{ ...tdCell, background: isInstructorCopy ? "#fffbeb" : "#ffffff" }}>
                    {isInstructorCopy ? (
                      <div style={{ fontSize: "11.5px", whiteSpace: "pre-wrap" }}>{answerKey}</div>
                    ) : onAnswerChange ? (
                      <textarea
                        value={studentAnswers[qId] || ""}
                        onChange={(e) => onAnswerChange(qId, e.target.value)}
                        placeholder="Provide your analytical response..."
                        rows={3}
                        style={{ width: "100%", padding: "4px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "4px" }}
                      />
                    ) : (
                      <div style={{ minHeight: "40px", fontStyle: "italic", color: "#94a3b8" }}>[ Student Reflection Space ]</div>
                    )}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={5} style={{ ...tdCellCenter, fontStyle: "italic", color: "#64748b" }}>
                No post-laboratory reflections assigned.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Grading Rubric */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={6} style={{ ...thYellow, fontSize: "13px" }}>
              OFFICIAL STI WNU CICT LABORATORY GRADING RUBRIC (4/3/2/1/0 Scale)
            </th>
          </tr>
          <tr>
            <th style={{ ...thYellow, width: "18%" }}>Criteria</th>
            <th style={{ ...thYellow, width: "17%" }}>4 - Exemplary</th>
            <th style={{ ...thYellow, width: "17%" }}>3 - Proficient</th>
            <th style={{ ...thYellow, width: "17%" }}>2 - Developing</th>
            <th style={{ ...thYellow, width: "17%" }}>1 - Beginning</th>
            <th style={{ ...thYellow, width: "14%" }}>0 - Incomplete</th>
          </tr>
        </thead>
        <tbody>
          {rubricData.map((r, idx) => (
            <tr key={idx}>
              <td style={{ ...tdCell, fontWeight: "bold" }}>{r.criteria}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["4"] || ""}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["3"] || ""}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["2"] || ""}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["1"] || ""}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["0"] || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div
        style={{
          border: "1px solid #000000",
          background: "#ffffff",
          textAlign: "center",
          fontWeight: "bold",
          padding: "7px",
          marginBottom: "12px",
          fontSize: "12.5px",
        }}
      >
        TOTAL POINTS: Pre-Lab ({LAB_POINTS.PRE_LAB} pts) + In-Lab ({LAB_POINTS.IN_LAB} pts) + Post-Lab ({LAB_POINTS.POST_LAB} pts) = 100 pts.
      </div>

      <SignatureRow signatories={signatories} tableStyle={tableStyle} tdCell={tdCell} />

      {/* ==================== LAST PAGE: ATTACHMENT A ==================== */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={2} style={{ ...thYellowCenter, fontSize: "13px" }}>
              ATTACHMENT A<br />BSCS Program Outcomes
            </th>
          </tr>
          <tr>
            <th style={{ ...tdCellCenter, background: "#E2E8F0", fontWeight: "bold", width: "12%" }}>Code</th>
            <th style={{ ...tdCellCenter, background: "#E2E8F0", fontWeight: "bold", width: "88%" }}>
              Program Outcomes/Competencies
            </th>
          </tr>
        </thead>
        <tbody>
          {BSCS_PROGRAM_OUTCOMES.map((po) => (
            <tr key={po.code}>
              <td style={{ ...tdCellCenter, fontWeight: "bold" }}>{po.code}</td>
              <td style={{ ...tdCell, fontSize: "11.5px" }}>{po.description}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <SignatureRow signatories={signatories} tableStyle={tableStyle} tdCell={tdCell} />
    </div>
  );
}
