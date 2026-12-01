import https from "https";
import fs from "fs";
import path from "path";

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
    else if ("timestampValue" in v) out[k] = v.timestampValue;
    else if ("nullValue" in v) out[k] = null;
    else if ("arrayValue" in v) {
      out[k] = (v.arrayValue.values || []).map((val) => {
        if ("stringValue" in val) return val.stringValue;
        if ("mapValue" in val) return parseFields(val.mapValue.fields);
        return val;
      });
    } else if ("mapValue" in v) {
      out[k] = parseFields(v.mapValue.fields);
    }
  }
  return out;
}

async function fetchAllDocs(colPath, token) {
  const res = await requestJson(
    "GET",
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${colPath}?pageSize=300`,
    null,
    token
  );
  if (res.status !== 200) return [];
  return (res.data.documents || []).map((d) => ({
    _docName: d.name,
    _docId: d.name.split("/").pop(),
    ...parseFields(d.fields),
  }));
}

async function main() {
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  if (authRes.status !== 200) throw new Error("Auth failed");
  const token = authRes.data.idToken;

  const [manuals, topics, questions, courses] = await Promise.all([
    fetchAllDocs("manuals", token),
    fetchAllDocs("topics", token),
    fetchAllDocs("questions", token),
    fetchAllDocs("courses", token),
  ]);

  const courseWeekBlockManuals = [];
  for (const c of courses) {
    const blocks = await fetchAllDocs(`courses/${encodeURIComponent(c._docId)}/weekBlocks`, token);
    for (const b of blocks) {
      const lm = await fetchAllDocs(
        `courses/${encodeURIComponent(c._docId)}/weekBlocks/${encodeURIComponent(b._docId)}/labManual`,
        token
      );
      lm.forEach((doc) => {
        courseWeekBlockManuals.push({
          courseId: c._docId,
          blockId: b._docId,
          ...doc,
        });
      });
    }
  }

  console.log("=== GENERATED LAB MANUALS INSPECTION ===");
  console.log(`manuals: ${manuals.length}`);
  manuals.forEach((m) =>
    console.log(`  - [${m._docId}] ${m.title || m.subjectCode || "Untitled"} | storagePath: ${m.storagePath || "none"} | status: ${m.status}`)
  );

  console.log(`topics: ${topics.length}`);
  topics.forEach((t) =>
    console.log(`  - [${t._docId}] ${t.title || "Untitled"} | subjectId: ${t.subjectId} | status: ${t.status}`)
  );

  console.log(`questions: ${questions.length}`);
  console.log(`courses: ${courses.length}`);
  console.log(`courses/*/weekBlocks/*/labManual: ${courseWeekBlockManuals.length}`);
  courseWeekBlockManuals.forEach((lm) =>
    console.log(`  - [${lm.courseId}/${lm.blockId}/${lm._docId}] ${lm.title || "Untitled"}`)
  );

  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join("backups", `backup_lab_manuals_${ts}.json`);
  fs.writeFileSync(
    backupPath,
    JSON.stringify(
      {
        backedUpAt: new Date().toISOString(),
        manuals,
        topics,
        questions,
        courseWeekBlockManuals,
      },
      null,
      2
    )
  );
  console.log(`\n✓ Backup saved to: ${backupPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
