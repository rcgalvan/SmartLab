import React from "react";
import STILabManualHeader from "../common/STILabManualHeader";
import {
  STI_VISION_MISSION,
  OFFICIAL_SIGNATORIES,
  OFFICIAL_RUBRICS,
  LAB_POINTS,
} from "../../constants/syllabusConfig";

/**
 * OfficialLabManualTableDoc
 * 
 * Formal academic table document format matching the official STI West Negros University
 * CICT laboratory manual format (formal black borders, #FFFF00 yellow headers, 
 * pre-lab, in-lab procedures, post-lab reflections, rubric, and 4-column signature block).
 */
export default function OfficialLabManualTableDoc({
  manual,
  activeCourse,
  block,
  steps = [],
  preLab = [],
  postLab = [],
  isInstructorCopy = true,
  studentAnswers = {},
  onAnswerChange = null,
  completedSteps = {},
  onToggleStep = null,
  studentUser = null,
}) {
  const courseCode = activeCourse?.code || manual?.courseCode || "INTE1019";
  const courseTitle = activeCourse?.title || manual?.courseTitle || activeCourse?.name || "Laboratory Course";
  const credit = activeCourse?.credit || activeCourse?.units || "2 units lec, 1 unit lab";
  const prerequisite = activeCourse?.prerequisite || "None";

  const blk = block || manual?.block || {};
  const assessmentTask = manual?.assessmentTask || blk?.assessmentTasks?.[0] || "01 Laboratory Exercise 1";
  const weekLabel = blk?.weekLabel || manual?.weekLabel || "Weeks 1-2";
  const labHours = blk?.labHours || manual?.labHours || 10;
  const topicTitle = blk?.topic || manual?.topic || manual?.title || "Laboratory Activity";
  const subtopics = blk?.subtopics || manual?.subtopics || [];

  const inLabList = (steps && steps.length > 0) ? steps : (manual?.inLab || []);
  const preLabList = (preLab && preLab.length > 0) ? preLab : (manual?.preLab || []);
  const postLabList = (postLab && postLab.length > 0) ? postLab : (manual?.postLab || []);

  const rubricData = manual?.rubric || OFFICIAL_RUBRICS.PROGRAMMING;

  const tableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    border: "1.5px solid #000000",
    marginBottom: "16px",
    background: "#ffffff",
    fontSize: "12.5px",
    lineHeight: "1.45",
    color: "#000000",
  };

  const thYellow = {
    background: "#FFFF00",
    color: "#000000",
    border: "1.5px solid #000000",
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

  return (
    <div className="official-sti-lab-manual-doc" style={{ background: "#ffffff", color: "#000000", padding: "16px", maxWidth: "960px", margin: "0 auto", fontFamily: "Calibri, Arial, sans-serif" }}>
      {/* 1. Official STI Letterhead Header (Top of Page) */}
      <STILabManualHeader
        courseCode={courseCode}
        isInstructorCopy={isInstructorCopy}
      />

      {/* 2. Institutional Statements Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thYellow}>STI WEST NEGROS UNIVERSITY — INSTITUTIONAL STATEMENTS</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ ...tdCell, padding: "8px 10px", fontSize: "11.5px" }}>
              <p style={{ margin: "0 0 6px" }}><strong>VISION:</strong> {STI_VISION_MISSION.vision}</p>
              <p style={{ margin: "0 0 6px" }}><strong>MISSION:</strong> {STI_VISION_MISSION.mission}</p>
              <p style={{ margin: 0 }}><strong>CORE VALUES:</strong> {STI_VISION_MISSION.coreValues}</p>
            </td>
          </tr>
        </tbody>
      </table>

      {/* 3. Document Version Banner Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={{ ...thYellowCenter, background: isInstructorCopy ? "#FFFF00" : "#E0F2FE", color: isInstructorCopy ? "#000000" : "#0369A1", fontSize: "13.5px" }}>
              {isInstructorCopy ? "INSTRUCTOR VERSION – WITH ANSWER KEY" : "STUDENT VERSION – WITHOUT ANSWER KEY"}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ ...tdCellCenter, padding: "8px 10px", fontSize: "11px", color: "#334155" }}>
              {isInstructorCopy ? (
                <>
                  <strong>CONFIDENTIAL FACULTY EVALUATION COPY</strong><br />
                  Includes complete answer keys, expected outputs, verification benchmarks, teaching guidance, and rubrics.
                </>
              ) : (
                <>
                  <strong>OFFICIAL STUDENT LABORATORY MANUAL</strong><br />
                  Complete all assigned Pre-Lab questions, In-Lab hands-on procedures, and Post-Lab reflection analysis.
                </>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      {/* 4. Course Information Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={{ ...thYellow, width: "22%" }}>Course Code</th>
            <th style={{ ...thYellow, width: "43%" }}>Course Title</th>
            <th style={{ ...thYellow, width: "20%" }}>Credit</th>
            <th style={{ ...thYellow, width: "15%" }}>Prerequisite</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={tdCell}><strong>{courseCode}</strong></td>
            <td style={tdCell}>{courseTitle}</td>
            <td style={tdCell}>{credit}</td>
            <td style={tdCell}>{prerequisite}</td>
          </tr>
        </tbody>
      </table>

      {/* 5. Laboratory Assessment Details Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={{ ...thYellow, width: "22%" }}>Assessment Task</th>
            <th style={{ ...thYellow, width: "15%" }}>Week</th>
            <th style={{ ...thYellow, width: "13%" }}>Lab Hours</th>
            <th style={{ ...thYellow, width: "25%" }}>Topic</th>
            <th style={{ ...thYellow, width: "25%" }}>Teaching Activity</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={tdCell}>{assessmentTask}</td>
            <td style={tdCell}>{weekLabel}</td>
            <td style={tdCell}>{labHours} hrs</td>
            <td style={tdCell}><strong>{topicTitle}</strong></td>
            <td style={tdCell}>Lecture-Demonstration / Hands-on Lab</td>
          </tr>
          <tr>
            <td colSpan={5} style={{ ...tdCell, background: "#fafafa", fontSize: "12px" }}>
              <strong>Subtopics Covered:</strong><br />
              {subtopics && subtopics.length > 0 ? (
                subtopics.map((s, idx) => (
                  <span key={idx} style={{ display: "block", marginLeft: "10px" }}>• {s}</span>
                ))
              ) : (
                <span style={{ marginLeft: "10px" }}>• {topicTitle}</span>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      {/* 6. Learning Objectives Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={{ ...thYellowCenter, width: "10%" }}>LO #</th>
            <th style={{ ...thYellow, width: "55%" }}>Learning Objective</th>
            <th style={{ ...thYellowCenter, width: "20%" }}>Bloom's Level</th>
            <th style={{ ...thYellowCenter, width: "15%" }}>Course Outcome (CO)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={tdCellCenter}><strong>LO1</strong></td>
            <td style={tdCell}>Explain and demonstrate theoretical concepts</td>
            <td style={tdCellCenter}>Understanding</td>
            <td style={tdCellCenter}><strong>CO1</strong></td>
          </tr>
          <tr>
            <td style={tdCellCenter}><strong>LO2</strong></td>
            <td style={tdCell}>Execute hands-on laboratory procedures and verify output</td>
            <td style={tdCellCenter}>Applying</td>
            <td style={tdCellCenter}><strong>CO2</strong></td>
          </tr>
          <tr>
            <td style={tdCellCenter}><strong>LO3</strong></td>
            <td style={tdCell}>Analyze findings and synthesize evaluation results</td>
            <td style={tdCellCenter}>Evaluating</td>
            <td style={tdCellCenter}><strong>CO3</strong></td>
          </tr>
        </tbody>
      </table>

      {/* 7. PART I: PRE-LABORATORY ACTIVITIES Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={5} style={{ ...thYellow, fontSize: "13px" }}>
              PART I: PRE-LABORATORY ACTIVITIES (Prior Knowledge & Concepts — {LAB_POINTS.PRE_LAB} pts)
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
                        <strong>Options:</strong>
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
                      <div>
                        {q.type === "multiple_choice" || Object.keys(options).length > 0 ? (
                          <div style={{ color: "#0056b3", fontWeight: "bold" }}>
                            ✓ KEY: [ {answerKey.toUpperCase()} ]
                            {options[answerKey.toLowerCase()] && (
                              <span style={{ fontWeight: "normal", color: "#334155" }}> — {options[answerKey.toLowerCase()]}</span>
                            )}
                          </div>
                        ) : (
                          <div style={{ fontSize: "11.5px" }}>
                            <strong style={{ color: "#b45309" }}>Model Answer / Rubric:</strong>
                            <div style={{ marginTop: "3px", whiteSpace: "pre-wrap" }}>{answerKey || "Verified conceptual explanation."}</div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        {onAnswerChange ? (
                          <textarea
                            value={studentAnswers[qId] || ""}
                            onChange={(e) => onAnswerChange(qId, e.target.value)}
                            placeholder="Type your answer here..."
                            rows={3}
                            style={{ width: "100%", padding: "4px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "4px" }}
                          />
                        ) : (
                          <div style={{ minHeight: "45px", fontStyle: "italic", color: "#94a3b8" }}>
                            [ Student Response Space ]
                          </div>
                        )}
                      </div>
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

      {/* 8. PART II: IN-LABORATORY HANDS-ON PROCEDURES Table */}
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
              const title = step.t || step.task || `Step ${stepNum} Procedure`;
              const instruction = step.i || step.instruction || "";
              const expectedOutput = step.g || step.expectedOutput || "Verified output under test conditions with zero errors.";
              const criteria = step.v || step.verificationCriteria || "Output meets specified benchmark.";
              const part = step.part || `Part 1 (Week ${Math.min(idx + 1, 2)})`;
              const points = step.pts || step.points || 10;
              const co = step.co || "CO1";

              return (
                <tr key={idx}>
                  <td style={tdCellCenter}><strong>Step {stepNum}</strong></td>
                  <td style={tdCell}>
                    <div style={{ color: "#0056b3", fontSize: "11px", fontWeight: "bold" }}>[{part}]</div>
                    <div style={{ fontWeight: "bold", margin: "2px 0 4px" }}>{title}</div>
                    {instruction && (
                      <div style={{ fontSize: "11.5px", whiteSpace: "pre-wrap", color: "#334155" }}>
                        <strong>Instructions:</strong><br />
                        {instruction}
                      </div>
                    )}
                  </td>
                  <td style={{ ...tdCell, fontSize: "11.5px" }}>
                    {expectedOutput}
                  </td>
                  <td style={tdCellCenter}><strong>{co}</strong></td>
                  <td style={tdCellCenter}>{points} pts</td>
                  <td style={{ ...tdCell, background: isInstructorCopy ? "#f8fafc" : "#ffffff", fontSize: "11.5px" }}>
                    {isInstructorCopy ? (
                      <div>
                        <strong style={{ color: "#4338ca" }}>Model Verification / Expectation:</strong>
                        <div style={{ margin: "2px 0 6px", color: "#334155" }}>{expectedOutput}</div>
                        <strong style={{ color: "#059669" }}>Validation Criteria:</strong>
                        <div style={{ marginTop: "2px", whiteSpace: "pre-wrap", color: "#334155" }}>{criteria}</div>
                      </div>
                    ) : (
                      <div>
                        <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: onToggleStep ? "pointer" : "default" }}>
                          <input
                            type="checkbox"
                            checked={Boolean(completedSteps[idx])}
                            onChange={() => onToggleStep && onToggleStep(idx)}
                            disabled={!onToggleStep}
                          />
                          <span style={{ fontWeight: "bold", fontSize: "11px" }}>Step Completed & Verified</span>
                        </label>
                        <div style={{ marginTop: "6px", fontStyle: "italic", color: "#94a3b8" }}>
                          Observation telemetry recorded in lab deliverable.
                        </div>
                      </div>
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

      {/* 9. PART III: POST-LABORATORY EVALUATION & REFLECTION Table */}
      <table style={tableStyle}>
        <thead>
          <tr>
            <th colSpan={5} style={{ ...thYellow, fontSize: "13px" }}>
              PART III: POST-LABORATORY EVALUATION & REFLECTION ({LAB_POINTS.POST_LAB} pts)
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
                  <td style={tdCell}>
                    <div>{q.question || q.task}</div>
                  </td>
                  <td style={tdCellCenter}><strong>{q.co || "CO1"}</strong></td>
                  <td style={tdCellCenter}>{q.points || 10} pts</td>
                  <td style={{ ...tdCell, background: isInstructorCopy ? "#fffbeb" : "#ffffff" }}>
                    {isInstructorCopy ? (
                      <div style={{ fontSize: "11.5px" }}>
                        <strong style={{ color: "#b45309" }}>Model Answer / Rubric:</strong>
                        <div style={{ marginTop: "3px", whiteSpace: "pre-wrap", color: "#334155" }}>
                          {answerKey || "Student should provide data-backed evaluation comparing measured outputs against theoretical baseline."}
                        </div>
                      </div>
                    ) : (
                      <div>
                        {onAnswerChange ? (
                          <textarea
                            value={studentAnswers[qId] || ""}
                            onChange={(e) => onAnswerChange(qId, e.target.value)}
                            placeholder="Provide your analytical response..."
                            rows={3}
                            style={{ width: "100%", padding: "4px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "4px" }}
                          />
                        ) : (
                          <div style={{ minHeight: "45px", fontStyle: "italic", color: "#94a3b8" }}>
                            [ Student Reflection Space ]
                          </div>
                        )}
                      </div>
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

      {/* 10. OFFICIAL STI WNU CICT LABORATORY GRADING RUBRIC Table */}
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
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["4"] || "100% complete"}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["3"] || "75% complete"}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["2"] || "50% complete"}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["1"] || "< 50% complete"}</td>
              <td style={{ ...tdCell, fontSize: "11px" }}>{r.scale?.["0"] || "No progress"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 11. Total Points Banner */}
      <div
        style={{
          border: "1.5px solid #000000",
          background: "#ffffff",
          textAlign: "center",
          fontWeight: "bold",
          padding: "8px",
          marginBottom: "16px",
          fontSize: "13px",
        }}
      >
        TOTAL POINTS: Pre-Lab ({LAB_POINTS.PRE_LAB} pts) + In-Lab ({LAB_POINTS.IN_LAB} pts) + Post-Lab ({LAB_POINTS.POST_LAB} pts) = 100 pts.
      </div>

      {/* 12. 4-Column Official Signature Block */}
      <table style={{ ...tableStyle, marginBottom: "24px" }}>
        <thead>
          <tr>
            <th style={{ ...thYellow, width: "25%" }}>Prepared by:</th>
            <th style={{ ...thYellow, width: "25%" }}>Reviewed by:</th>
            <th style={{ ...thYellow, width: "25%" }}>Verified by:</th>
            <th style={{ ...thYellow, width: "25%" }}>Approved by:</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ ...tdCell, height: "45px" }} />
            <td style={{ ...tdCell, height: "45px" }} />
            <td style={{ ...tdCell, height: "45px" }} />
            <td style={{ ...tdCell, height: "45px" }} />
          </tr>
          <tr>
            <td style={{ ...tdCell, fontSize: "11.5px" }}>
              <strong>{OFFICIAL_SIGNATORIES.preparedBy.name}</strong><br />
              <span style={{ color: "#475569" }}>{OFFICIAL_SIGNATORIES.preparedBy.title}</span>
            </td>
            <td style={{ ...tdCell, fontSize: "11.5px" }}>
              <strong>{OFFICIAL_SIGNATORIES.reviewedBy.name}</strong><br />
              <span style={{ color: "#475569" }}>{OFFICIAL_SIGNATORIES.reviewedBy.title}</span>
            </td>
            <td style={{ ...tdCell, fontSize: "11.5px" }}>
              <strong>{OFFICIAL_SIGNATORIES.verifiedBy.name}</strong><br />
              <span style={{ color: "#475569" }}>{OFFICIAL_SIGNATORIES.verifiedBy.title}</span>
            </td>
            <td style={{ ...tdCell, fontSize: "11.5px" }}>
              <strong>{OFFICIAL_SIGNATORIES.approvedBy.name}</strong><br />
              <span style={{ color: "#475569" }}>{OFFICIAL_SIGNATORIES.approvedBy.title}</span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* 13. Running Footer */}
      <div style={{ textAlign: "center", fontSize: "11.5px", color: "#64748b", borderTop: "1px solid #cbd5e1", paddingTop: "8px" }}>
        {courseCode} - {assessmentTask} — Page 1 of 4
      </div>
    </div>
  );
}
