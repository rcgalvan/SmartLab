import https from "https";
import { computeCurriculumTotals } from "../src/utils/curriculumUtils.js";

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

async function main() {
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "admin@smartlab.edu", password: "Admin@123", returnSecureToken: true }
  );
  if (authRes.status !== 200) throw new Error("Admin login failed");
  const token = authRes.data.idToken;

  const [masterRes, subsRes] = await Promise.all([
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/masterCurriculum?pageSize=200`, null, token),
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`, null, token),
  ]);

  const master = (masterRes.data.documents || []).map((d) => parseFields(d.fields));
  const subjects = (subsRes.data.documents || []).map((d) => parseFields(d.fields));

  const sy2026 = subjects.filter((s) => s.schoolYearId === "sy_2026_2027");
  const sy2027 = subjects.filter((s) => s.schoolYearId === "sy_2027_2028");

  const tMaster = computeCurriculumTotals(master);
  const t2026 = computeCurriculumTotals(sy2026);
  const t2027 = computeCurriculumTotals(sy2027);

  console.log(`masterCurriculum: ${tMaster.count} subjects | LEC=${tMaster.lec}, LAB=${tMaster.lab}, TOTAL=${tMaster.total}`);
  console.log(`sy_2026_2027:     ${t2026.count} subjects | LEC=${t2026.lec}, LAB=${t2026.lab}, TOTAL=${t2026.total}`);
  console.log(`sy_2027_2028:     ${t2027.count} subjects | LEC=${t2027.lec}, LAB=${t2027.lab}, TOTAL=${t2027.total}`);

  if (tMaster.count !== 56 || tMaster.total !== 166 || t2026.count !== 56 || t2027.count !== 56) {
    throw new Error("Master or SY curriculum verification failed!");
  }
  console.log("✓ Master Curriculum and per-SY isolated curricula verified 100%!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
