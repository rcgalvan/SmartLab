                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    import { DB } from "../dataLayer";

export const genId = () => Date.now() + Math.random();

export const genCode = (prefix) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return (prefix || "LAB") + "-" + s;
};

export const genTempPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s + "!1";
};

export const nowISO = () => new Date().toISOString();

export function logAudit(actorName, action, target) {
  if (DB.auditLog) {
    DB.auditLog.unshift({ id: genId(), actorName, action, target, at: nowISO() });
  }
}

export const phaseName = { prelab: "Pre-Lab", inlab: "In-Lab", postlab: "Post-Lab" };
export const phaseBadge = { prelab: "b-blue", inlab: "b-green", postlab: "b-amber" };
export const roleBadge = { student: "b-blue", instructor: "b-green", admin: "b-amber", super_admin: "b-red" };
export const roleLabel = { student: "Student", instructor: "Instructor", admin: "Admin", super_admin: "Super Admin" };

export function getPhaseStatus(studentId, topicId, phase) {
  return (DB.submissions || []).find(s => s.studentId === studentId && s.topicId === topicId && s.phase === phase)?.status || null;
}

export function getSubmission(studentId, topicId, phase) {
  return (DB.submissions || []).find(s => s.studentId === studentId && s.topicId === topicId && s.phase === phase);
}

export async function callClaude(systemPrompt, userPrompt, maxTokens = 1500) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  const data = await response.json();
  return data.content?.map((b) => b.text || "").join("") || "";
}

export function generateSamples(title, phase, type, count) {
  const pools = {
    prelab: [
      { question: "What is a Primary Key in a relational database?", options: { a: "A key used to encrypt data", b: "A unique identifier for each record that cannot be NULL", c: "A key shared between two tables", d: "A key allowing duplicate values" }, answer: "b", points: 1 },
      { question: "What is a Foreign Key?", options: { a: "A primary key in a different database", b: "A field identifying rows in the same table", c: "A field referencing the primary key of another table", d: "A key used only in NoSQL" }, answer: "c", points: 1 },
      { question: "Which TCP/IP layer handles end-to-end communication?", options: { a: "Network Access Layer", b: "Internet Layer", c: "Transport Layer", d: "Application Layer" }, answer: "c", points: 1 },
      { question: "What does referential integrity ensure?", options: { a: "All data is encrypted", b: "Foreign key values match an existing primary key", c: "Primary keys can be NULL", d: "Tables cannot be deleted" }, answer: "b", points: 1 },
      { question: "Which protocol at the Transport Layer provides reliable delivery?", options: { a: "UDP", b: "IP", c: "TCP", d: "HTTP" }, answer: "c", points: 1 },
    ],
    inlab: [
      { question: "In 'Enrollments', which field links to 'Students' as a Foreign Key?", options: { a: "enrollment_id (PK)", b: "student_id (FK → Students.student_id)", c: "course_name (text)", d: "enrollment_date (date)" }, answer: "b", points: 1 },
      { question: "Which SQL clause creates a Foreign Key constraint?", options: { a: "PRIMARY KEY (col) REFERENCES table(col)", b: "FOREIGN KEY (col) REFERENCES table(col)", c: "LINK KEY (col) TO table(col)", d: "CONNECT (col) TO table.col" }, answer: "b", points: 1 },
      { question: "Inserting a record with a non-existent student_id FK causes what?", options: { a: "Inserts with NULL student_id", b: "Auto-creates a new student", c: "Raises a referential integrity error", d: "Ignores the FK constraint" }, answer: "c", points: 1 },
      { question: "The TCP three-way handshake sequence is:", options: { a: "SYN → ACK → FIN", b: "SYN → SYN-ACK → ACK", c: "ACK → SYN → FIN", d: "SYN → FIN → ACK" }, answer: "b", points: 1 },
      { question: "Which ON DELETE rule removes child records when parent is deleted?", options: { a: "RESTRICT", b: "SET NULL", c: "CASCADE", d: "NO ACTION" }, answer: "c", points: 1 },
    ],
    postlab: [
      { question: "Analyze the importance of Primary and Foreign Key relationships. Using TCP/IP as an analogy, explain how foreign keys act like routing rules. Provide a concrete example with two related tables.", answer: "Primary keys uniquely identify records; foreign keys enforce referential integrity by linking tables — analogous to IP routing delivering packets to correct hosts. Example: Students(student_id PK) linked to Enrollments(enrollment_id PK, student_id FK).", points: 5 },
      { question: "Critically evaluate what happens when a parent record is deleted without cascading rules. Draw a parallel to TCP/IP mid-transmission drops. What mechanisms exist in both systems?", answer: "Without CASCADE, deleting a parent leaves orphaned foreign keys — similar to dropped TCP connections leaving unacknowledged packets. SQL uses CASCADE/SET NULL/RESTRICT; TCP uses retransmission timeouts and RST/FIN packets.", points: 5 },
    ],
  };
  const pool = pools[phase] || pools.prelab;
  const shuffled = [...pool].sort(() => Math.random() - .5);
  return shuffled.slice(0, Math.min(count, pool.length)).map(q => ({ id: genId(), topicId: 0, phase, type: q.options ? "multiple_choice" : "essay", question: q.question, options: q.options || null, answer: q.answer, points: q.points }));
}

