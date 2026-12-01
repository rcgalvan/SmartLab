import https from "https";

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

async function fetchAllDocs(colPath, token) {
  const res = await requestJson(
    "GET",
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${colPath}?pageSize=300`,
    null,
    token
  );
  if (res.status !== 200) return [];
  return (res.data.documents || []).map((d) => ({
    name: d.name,
    id: d.name.split("/").pop(),
  }));
}

async function deleteDocByFullPath(fullName, token) {
  const res = await requestJson("DELETE", `https://firestore.googleapis.com/v1/${fullName}`, null, token);
  if (res.status !== 200) {
    throw new Error(`Failed deleting ${fullName}: ${res.status} ${JSON.stringify(res.data)}`);
  }
}

async function main() {
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  if (authRes.status !== 200) throw new Error("Auth failed");
  const token = authRes.data.idToken;

  // 1. Delete top-level manuals
  const manuals = await fetchAllDocs("manuals", token);
  console.log(`Deleting ${manuals.length} document(s) from 'manuals'...`);
  for (const m of manuals) await deleteDocByFullPath(m.name, token);
  console.log("✓ Cleared 'manuals'.");

  // 2. Delete top-level topics
  const topics = await fetchAllDocs("topics", token);
  console.log(`Deleting ${topics.length} document(s) from 'topics'...`);
  for (const t of topics) await deleteDocByFullPath(t.name, token);
  console.log("✓ Cleared 'topics'.");

  // 3. Delete top-level questions (Pre-Lab, In-Lab, Post-Lab)
  const questions = await fetchAllDocs("questions", token);
  console.log(`Deleting ${questions.length} document(s) from 'questions'...`);
  for (const q of questions) await deleteDocByFullPath(q.name, token);
  console.log("✓ Cleared 'questions'.");

  // 4. Delete nested courses/*/weekBlocks/*/labManual/*
  const courses = await fetchAllDocs("courses", token);
  let nestedDeleted = 0;
  for (const c of courses) {
    const blocks = await fetchAllDocs(`courses/${encodeURIComponent(c.id)}/weekBlocks`, token);
    for (const b of blocks) {
      const lmDocs = await fetchAllDocs(
        `courses/${encodeURIComponent(c.id)}/weekBlocks/${encodeURIComponent(b.id)}/labManual`,
        token
      );
      for (const lm of lmDocs) {
        await deleteDocByFullPath(lm.name, token);
        nestedDeleted++;
      }
    }
  }
  console.log(`✓ Cleared ${nestedDeleted} nested document(s) from 'courses/*/weekBlocks/*/labManual'.`);

  // 5. Verify counts after deletion AND verify preserved collections
  const [remManuals, remTopics, remQuestions, subjects, master, users, assignments, schoolYears] =
    await Promise.all([
      fetchAllDocs("manuals", token),
      fetchAllDocs("topics", token),
      fetchAllDocs("questions", token),
      fetchAllDocs("subjects", token),
      fetchAllDocs("masterCurriculum", token),
      fetchAllDocs("users", token),
      fetchAllDocs("subjectAssignments", token),
      fetchAllDocs("schoolYears", token),
    ]);

  console.log("\n=== POST-DELETION VERIFICATION ===");
  console.log(`Cleared -> manuals: ${remManuals.length}, topics: ${remTopics.length}, questions: ${remQuestions.length}`);
  console.log(
    `Preserved -> subjects: ${subjects.length}, masterCurriculum: ${master.length}, users: ${users.length}, subjectAssignments: ${assignments.length}, schoolYears: ${schoolYears.length}`
  );

  if (remManuals.length !== 0 || remTopics.length !== 0 || remQuestions.length !== 0) {
    throw new Error("Some generated manual records were not cleared!");
  }
  if (subjects.length < 112 || master.length !== 56 || users.length !== 9) {
    throw new Error("Preserved collection count mismatch!");
  }
  console.log("✓ All generated lab manuals cleared and all subjects, users, and assignments preserved!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
