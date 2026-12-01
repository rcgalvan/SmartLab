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

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) fields[k] = { nullValue: null };
    else if (typeof v === "boolean") fields[k] = { booleanValue: v };
    else if (typeof v === "number") fields[k] = Number.isInteger(v) ? { integerValue: v.toString() } : { doubleValue: v };
    else if (typeof v === "string") fields[k] = { stringValue: v };
    else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map((item) => ({ stringValue: String(item) })),
        },
      };
    }
  }
  return fields;
}

async function main() {
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  if (authRes.status !== 200) throw new Error("Auth failed");
  const token = authRes.data.idToken;

  // Read the verified 56 subjects from sy_2026_2027 in Firestore
  const subsRes = await requestJson(
    "GET",
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`,
    null,
    token
  );
  const sy2026Subjects = (subsRes.data.documents || [])
    .map((d) => parseFields(d.fields))
    .filter((s) => s.schoolYearId === "sy_2026_2027");

  console.log(`Found ${sy2026Subjects.length} subjects in sy_2026_2027.`);
  if (sy2026Subjects.length !== 56) {
    throw new Error(`Expected 56 subjects in sy_2026_2027, found ${sy2026Subjects.length}`);
  }

  const now = new Date().toISOString();

  // 1. Save into masterCurriculum collection
  console.log("Writing 56 subjects to masterCurriculum...");
  for (const s of sy2026Subjects) {
    const docId = s.code.replace(/\s+/g, "");
    const masterDoc = {
      id: docId,
      code: s.code,
      courseCode: s.courseCode || s.code,
      name: s.name,
      title: s.title || s.name,
      description: s.description || "",
      yearLevel: s.yearLevel,
      yearLevelNum: s.yearLevelNum,
      semester: s.semester,
      semesterNum: s.semesterNum,
      yearSemester: s.yearSemester,
      lecUnits: s.lecUnits,
      labUnits: s.labUnits,
      totalUnits: s.totalUnits,
      credit: s.credit,
      units: s.units,
      prerequisites: s.prerequisites || [],
      prerequisite: s.prerequisite || "None",
      accessCode: docId,
      sortOrder: s.sortOrder,
      status: "active",
      isMaster: true,
      createdAt: now,
      updatedAt: now,
    };
    const res = await requestJson(
      "PATCH",
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/masterCurriculum/${encodeURIComponent(docId)}`,
      { fields: toFirestoreFields(masterDoc) },
      token
    );
    if (res.status !== 200) throw new Error(`Failed writing masterCurriculum/${docId}: ${JSON.stringify(res.data)}`);
  }
  console.log("✓ masterCurriculum seeded with 56 official subjects!");

  // 2. Also initialize sy_2027_2028 if it doesn't have subjects yet
  const existing2027 = (subsRes.data.documents || []).filter(
    (d) => d.fields?.schoolYearId?.stringValue === "sy_2027_2028"
  );
  if (existing2027.length === 0) {
    console.log("Initializing curriculum for sy_2027_2028 from masterCurriculum...");
    for (const s of sy2026Subjects) {
      const codeId = s.code.replace(/\s+/g, "");
      const docId = `sy_2027_2028__${codeId}`;
      const cloned = {
        id: docId,
        code: s.code,
        courseCode: s.courseCode || s.code,
        name: s.name,
        title: s.title || s.name,
        description: s.description || "",
        yearLevel: s.yearLevel,
        yearLevelNum: s.yearLevelNum,
        semester: s.semester,
        semesterNum: s.semesterNum,
        yearSemester: s.yearSemester,
        lecUnits: s.lecUnits,
        labUnits: s.labUnits,
        totalUnits: s.totalUnits,
        credit: s.credit,
        units: s.units,
        prerequisites: s.prerequisites || [],
        prerequisite: s.prerequisite || "None",
        schoolYearId: "sy_2027_2028",
        schoolYearName: "2027–2028",
        masterSubjectId: codeId,
        accessCode: codeId,
        instructorId: null,
        sortOrder: s.sortOrder,
        status: "active",
        isCurriculum: true,
        createdAt: now,
        updatedAt: now,
      };
      const res = await requestJson(
        "PATCH",
        `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects/${encodeURIComponent(docId)}`,
        { fields: toFirestoreFields(cloned) },
        token
      );
      if (res.status !== 200) throw new Error(`Failed writing ${docId}`);
    }
    console.log("✓ sy_2027_2028 initialized with 56 subjects from masterCurriculum!");
  } else {
    console.log(`sy_2027_2028 already has ${existing2027.length} subjects.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
