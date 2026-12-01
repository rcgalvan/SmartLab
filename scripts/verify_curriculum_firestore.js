import https from "https";
import {
  computeCurriculumTotals,
  validatePrerequisites,
  extractYearAndSemester,
  sortCurriculumSubjects,
} from "../src/utils/curriculumUtils.js";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";
const PROJECT_ID = "smartlab-aaea9";

function requestJson(method, url, payload = null, token = null) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : null;
    const u = new URL(url);
    const headers = {};
    if (data) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(data);
    }
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method, headers }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, data: body ? JSON.parse(body) : {} }));
    });
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

function parseFields(fields) {
  if (!fields) return {};
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if ("stringValue" in v) out[k] = v.stringValue;
    else if ("booleanValue" in v) out[k] = v.booleanValue;
    else if ("integerValue" in v) out[k] = Number(v.integerValue);
    else if ("doubleValue" in v) out[k] = Number(v.doubleValue);
    else if ("nullValue" in v) out[k] = null;
    else if ("arrayValue" in v) {
      out[k] = (v.arrayValue.values || []).map((val) => val.stringValue ?? val);
    }
  }
  return out;
}

async function login(email, password) {
  const res = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email, password, returnSecureToken: true }
  );
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${JSON.stringify(res.data)}`);
  return res.data.idToken;
}

async function main() {
  const adminToken = await login("admin@smartlab.edu", "Admin@123");
  const facultyToken = await login("instructor@smartlab.edu", "Admin@123");
  const studentToken = await login("student@smartlab.edu", "Student@123");

  const [adminSubs, facSubs, stuSubs] = await Promise.all([
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`, null, adminToken),
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`, null, facultyToken),
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`, null, studentToken),
  ]);

  console.log(`Portal Read Counts -> Admin: ${adminSubs.data.documents?.length}, Faculty: ${facSubs.data.documents?.length}, Student: ${stuSubs.data.documents?.length}`);

  const subjects = sortCurriculumSubjects((adminSubs.data.documents || []).map((d) => parseFields(d.fields)));

  // Check semester totals
  const groups = {};
  for (const s of subjects) {
    const { yearLevel, semester } = extractYearAndSemester(s);
    const key = `${yearLevel} - ${semester}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(s);
  }

  console.log("\n=== SEMESTER TOTALS FROM FIRESTORE ===");
  const expected = {
    "1st Year - 1st Semester": { count: 9, lec: 22, lab: 2, total: 24 },
    "1st Year - 2nd Semester": { count: 9, lec: 24, lab: 2, total: 26 },
    "2nd Year - 1st Semester": { count: 8, lec: 19, lab: 4, total: 23 },
    "2nd Year - 2nd Semester": { count: 8, lec: 19, lab: 4, total: 23 },
    "3rd Year - 1st Semester": { count: 7, lec: 16, lab: 5, total: 21 },
    "3rd Year - 2nd Semester": { count: 7, lec: 16, lab: 5, total: 21 },
    "4th Year - 1st Semester": { count: 7, lec: 14, lab: 5, total: 19 },
    "4th Year - 2nd Semester": { count: 1, lec: 0, lab: 9, total: 9 },
  };

  for (const [key, exp] of Object.entries(expected)) {
    const t = computeCurriculumTotals(groups[key] || []);
    console.log(`${key}: count=${t.count}, LEC=${t.lec}, LAB=${t.lab}, TOTAL=${t.total}`);
    if (t.count !== exp.count || t.lec !== exp.lec || t.lab !== exp.lab || t.total !== exp.total) {
      throw new Error(`Mismatch for ${key}: expected ${JSON.stringify(exp)}, got ${JSON.stringify(t)}`);
    }
  }

  const grand = computeCurriculumTotals(subjects);
  console.log(`\nGRAND TOTAL: count=${grand.count}, LEC=${grand.lec}, LAB=${grand.lab}, TOTAL=${grand.total}`);
  if (grand.count !== 56 || grand.lec !== 130 || grand.lab !== 36 || grand.total !== 166) {
    throw new Error("Grand total mismatch!");
  }

  // Validate all saved prerequisites
  for (const s of subjects) {
    const { yearLevel, semester } = extractYearAndSemester(s);
    const err = validatePrerequisites(s.code, yearLevel, semester, s.prerequisites || [], subjects);
    if (err) throw new Error(`Saved prerequisite validation failed for ${s.code}: ${err}`);
  }
  console.log("✓ All 56 subjects' prerequisites passed validation!");

  // Verify invalid prerequisite rejection
  const selfErr = validatePrerequisites("CITE1004", "1st Year", "1st Semester", ["CITE1004"], subjects);
  const futureErr = validatePrerequisites("CITE1004", "1st Year", "1st Semester", ["CITE1006"], subjects);
  if (!selfErr || !futureErr) {
    throw new Error("Prerequisite validator failed to reject invalid self/future prerequisite!");
  }
  console.log("✓ Invalid prerequisite rejection verified (self & future-term blocked)!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
