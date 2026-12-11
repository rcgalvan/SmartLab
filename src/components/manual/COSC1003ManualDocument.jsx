import React from "react";
import campusImg from "../../assets/stiwnu-campus.jpg";
import refIcon from "../../assets/ref-icon.png";
import STILabManualHeader from "../common/STILabManualHeader";
import { buildCourseManualModel } from "../../services/coscManualBuilder";

export default function COSC1003ManualDocument({
  manual,
  activeCourse,
  block,
  activities = null,
  isInstructorCopy = false,
  studentAnswers = {},
  onAnswerChange = null,
  signatories = null,
}) {
  const model = buildCourseManualModel({
    subject: activeCourse || {},
    topic: { ...manual, ...(block || {}) },
    activities,
    signatories,
  });

  const { sti, cict, programOutcomes, frontMatter, activities: acts } = model;
  const poCodes = programOutcomes.map((p) => p.code);

  const renderAnswerBox = (key, answerText, placeholder = "Write your answer here...") => {
    if (isInstructorCopy) {
      return (
        <div className="cosc-answer-box cosc-answer-box--instructor">
          {answerText ? (
            <>
              <span className="cosc-key-badge">MODEL ANSWER:</span> {answerText}
            </>
          ) : (
            <span className="cosc-muted">[Instructor Answer Key]</span>
          )}
        </div>
      );
    }
    if (onAnswerChange) {
      return (
        <div className="cosc-answer-box">
          <textarea
            className="cosc-answer-textarea"
            rows={3}
            value={studentAnswers[key] || ""}
            onChange={(e) => onAnswerChange(key, e.target.value)}
            placeholder={placeholder}
          />
        </div>
      );
    }
    return <div className="cosc-answer-box cosc-answer-box--empty" />;
  };

  return (
    <div className="cosc-doc-root">
      {/* 1. FIRST PAGE WITH OFFICIAL STI HEADER + TITLE & FRONT MATTER */}
      <section className="cosc-page cosc-front-matter">
        <STILabManualHeader
          courseCode={frontMatter.courseCode}
          title="LABORATORY MANUAL"
          isInstructorCopy={isInstructorCopy}
          style={{ marginBottom: 18 }}
        />
        <h1 className="cosc-program-title">{frontMatter.program}</h1>
        <div className="cosc-campus-wrap">
          <img src={campusImg} alt="STI WNU Campus" className="cosc-campus-img" />
        </div>

        <table className="cosc-meta-lines">
          <tbody>
            <tr>
              <td className="cosc-meta-lbl">Course Name and Course Code</td>
              <td className="cosc-meta-sep">:</td>
              <td className="cosc-meta-val">
                <u>
                  {frontMatter.courseTitle}
                  {frontMatter.courseCode ? ` (${frontMatter.courseCode})` : ""}
                </u>
              </td>
            </tr>
            <tr>
              <td className="cosc-meta-lbl">Year and Semester</td>
              <td className="cosc-meta-sep">:</td>
              <td className="cosc-meta-val">
                <u>{frontMatter.yearAndSemester}</u>
              </td>
            </tr>
            <tr>
              <td className="cosc-meta-lbl">Prepared and Compiled by</td>
              <td className="cosc-meta-sep">:</td>
              <td className="cosc-meta-val">
                <u>{frontMatter.preparedBy}</u>
              </td>
            </tr>
          </tbody>
        </table>

        <h2 className="cosc-underlined-section">STIWNU VISION AND MISSION</h2>
        <h3 className="cosc-blue-sub">STIWNU VISION</h3>
        <p className="cosc-body-tnr">{sti.vision}</p>

        <h3 className="cosc-blue-sub">STIWNU MISSION</h3>
        <p className="cosc-body-tnr">{sti.mission}</p>

        <h3 className="cosc-blue-sub">STI WNU INSTITUTIONAL OUTCOMES</h3>
        {sti.institutionalOutcomes.map((io) => (
          <p key={io.code} className="cosc-body-tnr">
            <strong>{io.title} ({io.code}):</strong> {io.text}
          </p>
        ))}

        <h2 className="cosc-underlined-section">CICT VISION AND MISSION</h2>
        <h3 className="cosc-blue-sub">CICT VISION</h3>
        <p className="cosc-body-tnr">{cict.vision}</p>

        <h3 className="cosc-blue-sub">CICT MISSION</h3>
        <p className="cosc-body-tnr">{cict.mission}</p>

        <h3 className="cosc-blue-sub">CICT GOALS</h3>
        <p className="cosc-body-tnr">{cict.goals}</p>

        <h3 className="cosc-blue-sub">CICT OBJECTIVES</h3>
        <p className="cosc-body-tnr" style={{ marginBottom: 4 }}>To produce graduates who are:</p>
        <ul className="cosc-bullets-tnr">
          {cict.objectives.map((obj, i) => (
            <li key={i}>{obj}</li>
          ))}
        </ul>

        <h3 className="cosc-blue-sub cosc-underlined-blue">BSIT PROGRAM OUTCOMES</h3>
        {programOutcomes.map((po) => (
          <p key={po.code} className="cosc-body-tnr">
            <strong>{po.code}.</strong> {po.text}
          </p>
        ))}

        <div className="cosc-page-footer">1</div>
      </section>

      {/* 3. COURSE INFORMATION SHEET, COURSE OUTCOMES, MAPPING, TEXTBOOKS, LIST OF ACTIVITIES */}
      <section className="cosc-page cosc-front-matter">
        <h2 className="cosc-underlined-section">COURSE INFORMATION SHEET</h2>
        <table className="cosc-bordered-table">
          <tbody>
            <tr>
              <td colSpan={2} className="cosc-cis-top">
                <strong>PROGRAM: {frontMatter.program}</strong>
              </td>
            </tr>
            <tr>
              <td style={{ width: "68%" }}>
                <strong>COURSE TITLE: {frontMatter.courseTitle.toUpperCase()}</strong>
              </td>
              <td style={{ width: "32%" }}>
                <strong>COURSE CODE: {frontMatter.courseCode}</strong>
              </td>
            </tr>
            <tr>
              <td>
                <strong>COURSE TYPE: {frontMatter.courseType}</strong>
              </td>
              <td>
                <strong>CONTACT HOURS: {frontMatter.contactHours}</strong>
              </td>
            </tr>
            <tr>
              <td>
                <strong>COURSE DESCRIPTION:</strong>
                <div style={{ marginTop: 4 }}>{frontMatter.courseDescription || "Laboratory course covering core concepts and hands-on exercises."}</div>
              </td>
              <td>
                <strong>CREDIT:</strong> {frontMatter.credit}
                <div style={{ marginTop: 10 }}>
                  <strong>PRE-REQUISITE:</strong> {frontMatter.prerequisite}
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <h2 className="cosc-underlined-section" style={{ marginTop: 18 }}>COURSE OUTCOMES</h2>
        <div className="cosc-outcomes-box">
          <div><strong>COURSE OUTCOMES:</strong></div>
          {frontMatter.courseOutcomes.length > 0 ? (
            frontMatter.courseOutcomes.map((co) => (
              <div key={co.code} style={{ marginTop: 3 }}>
                <strong>{co.code}.</strong> {co.text}
              </div>
            ))
          ) : (
            <div style={{ marginTop: 3 }}>
              <strong>CO1.</strong> Apply laboratory skills and domain concepts to solve practical problems.
            </div>
          )}
        </div>

        <h2 className="cosc-underlined-section" style={{ marginTop: 18 }}>MAPPING OF LO&apos;S WITH PO&apos;S</h2>
        <table className="cosc-matrix-table">
          <thead>
            <tr>
              <th rowSpan={2} style={{ width: 64 }} />
              <th colSpan={poCodes.length}>BSIT Program Outcomes</th>
            </tr>
            <tr>
              {poCodes.map((po) => (
                <th key={po}>{po}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(frontMatter.courseOutcomes.length > 0
              ? frontMatter.courseOutcomes
              : [{ code: "CO1" }, { code: "CO2" }, { code: "CO3" }]
            ).map((co) => (
              <tr key={co.code}>
                <td style={{ fontWeight: "bold", textAlign: "center" }}>{co.code}</td>
                {poCodes.map((po) => (
                  <td key={po} style={{ textAlign: "center", fontWeight: "bold" }}>
                    {frontMatter.poMatrix?.[co.code]?.[po] || ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="cosc-legend">
          <strong>Legend:</strong> I-Introduce (Concepts &amp; Theories), <strong>E</strong>-Evaluation (Applications), <strong>D</strong>-Demonstrate (I+E)
        </div>

        <h3 className="cosc-textbooks-heading">TEXTBOOKS:</h3>
        {frontMatter.textbooks.length > 0 ? (
          frontMatter.textbooks.map((tb, i) => (
            <div key={i} className="cosc-body-tnr" style={{ marginBottom: 4 }}>
              {tb}
            </div>
          ))
        ) : (
          <div className="cosc-body-tnr">Course syllabus textbooks and official references.</div>
        )}

        <h2 className="cosc-underlined-section" style={{ marginTop: 20 }}>LIST OF LABORATORY ACTIVITIES</h2>
        <table className="cosc-bordered-table cosc-la-table">
          <thead>
            <tr>
              <th style={{ width: 68, textAlign: "center" }}>LA No.</th>
              <th>Title of Laboratory Activity</th>
              <th style={{ width: 110, textAlign: "center" }}>SCORE</th>
            </tr>
          </thead>
          <tbody>
            {acts.map((act, idx) => (
              <tr key={idx}>
                <td style={{ textAlign: "center", fontWeight: "bold" }}>{idx + 1}</td>
                <td>
                  <div>{act.title}</div>
                  {act.objectives[0] && (
                    <div className="cosc-la-obj">
                      <em>Objective: {act.objectives[0]}</em> ({act.cos.join(", ")})
                    </div>
                  )}
                </td>
                <td />
              </tr>
            ))}
          </tbody>
        </table>

        <div className="cosc-page-footer">2</div>
      </section>

      {/* 4. LABORATORY ACTIVITY SECTIONS (Arial, starts on new page) */}
      {acts.map((act, idx) => (
        <section key={idx} className="cosc-page cosc-activity-section">
          <div className="cosc-act-header">
            <span>LAB ACTIVITY {act.laNo}</span>
            <span>{act.labHours} HOURS</span>
          </div>

          <h3 className="cosc-act-h3">Description</h3>
          <p className="cosc-act-indent">{act.description}</p>

          <h3 className="cosc-act-h3">Objectives</h3>
          <div className="cosc-act-indent">
            <div>In this activity, you should be able to:</div>
            <ul className="cosc-act-bullets">
              {act.objectives.map((obj, oi) => (
                <li key={oi}>{obj}</li>
              ))}
            </ul>
          </div>

          <h3 className="cosc-act-h3">Pre-Lab Activity</h3>
          <p className="cosc-act-indent">{act.preLabInstructions}</p>
          {act.preLabQuestions.map((q, qi) => (
            <div key={q.id || qi} className="cosc-q-block">
              <div className="cosc-q-text">
                { /^\d+\./.test(q.question) ? q.question : `${qi + 1}. ${q.question}` }
              </div>
              {renderAnswerBox(`pre-${idx}-${qi}`, q.answer)}
            </div>
          ))}

          <h3 className="cosc-act-h3">In-Lab Activity</h3>
          <p className="cosc-act-indent">{act.softwareRequirement}</p>
          {act.tasks.map((task, ti) => (
            <div key={ti} className="cosc-task-block">
              <div className="cosc-task-title">
                <span className="cosc-task-red">Task #{ti + 1}:</span>{" "}
                <span>{task.title}</span>
              </div>
              <div className="cosc-proc-label">Procedure:</div>
              <ol className="cosc-proc-list">
                {task.procedure.map((step, si) => (
                  <li key={si}>
                    <div>{step.text}</div>
                    {Array.isArray(step.subSteps) && step.subSteps.length > 0 && (
                      <div className="cosc-substeps">
                        {step.subSteps.map((sub, ssi) => (
                          <div key={ssi}>{sub}</div>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>

              {Array.isArray(task.sampleSyntaxTable) && task.sampleSyntaxTable.length > 0 && (
                <table className="cosc-syntax-table">
                  <thead>
                    <tr>
                      <th style={{ width: "28%" }}>Task</th>
                      <th style={{ width: "42%" }}>Sample Syntax</th>
                      <th style={{ width: "30%" }}>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {task.sampleSyntaxTable.map((row, ri) => (
                      <tr key={ri}>
                        <td>{row.task}</td>
                        <td className="cosc-mono">{row.sampleSyntax}</td>
                        <td>{row.remarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {isInstructorCopy && task.expectedOutput && (
                <div className="cosc-answer-box cosc-answer-box--instructor">
                  <span className="cosc-key-badge">EXPECTED OUTPUT / KEY:</span> {task.expectedOutput}
                </div>
              )}
            </div>
          ))}

          <h3 className="cosc-act-h3">Post-lab Activity</h3>
          {act.postLabQuestions.map((q, qi) => (
            <div key={q.id || qi} className="cosc-q-block">
              <div className="cosc-q-text">{q.question}</div>
              {renderAnswerBox(`post-${idx}-${qi}`, q.answer)}
            </div>
          ))}

          <h3 className="cosc-act-h3">Knowledge Check</h3>
          {act.knowledgeCheck.map((q, qi) => (
            <div key={q.id || qi} className="cosc-q-block">
              <div className="cosc-q-text">
                {/^\d+\./.test(q.question) ? q.question : `${qi + 1}. ${q.question}`}
              </div>
              {renderAnswerBox(`kc-${idx}-${qi}`, q.answer)}
            </div>
          ))}

          <h3 className="cosc-act-h3">Rubrics:</h3>
          <table className="cosc-rubric-table">
            <thead>
              <tr>
                <th style={{ width: "24%" }}>Criterion</th>
                <th style={{ width: "54%" }}>Description</th>
                <th style={{ width: "22%" }}>Max points</th>
              </tr>
            </thead>
            <tbody>
              {act.rubric.map((r, ri) => (
                <tr key={ri}>
                  <td style={{ textAlign: "center" }}>{r.criterion}</td>
                  <td style={{ textAlign: "center" }}>{r.description}</td>
                  <td style={{ textAlign: "center" }}>{r.maxPoints}</td>
                </tr>
              ))}
              <tr>
                <td colSpan={2} style={{ fontWeight: "bold", textAlign: "left" }}>
                  TOTAL
                </td>
                <td style={{ fontWeight: "bold", textAlign: "center" }}>{act.rubricTotal}</td>
              </tr>
            </tbody>
          </table>

          <div className="cosc-ref-header">
            <img src={refIcon} alt="" className="cosc-ref-icon" />
            <h3 className="cosc-act-h3" style={{ margin: 0 }}>References</h3>
          </div>
          <div className="cosc-act-indent">
            {act.references.map((ref, ri) => (
              <div key={ri} style={{ marginBottom: 4 }}>{ref}</div>
            ))}
          </div>

          <div className="cosc-page-footer">{idx + 3}</div>
        </section>
      ))}
    </div>
  );
}
