import https from "https";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";
const PROJECT_ID = "smartlab-aaea9";
const LETTERS = ["A", "B", "C", "D", "E"];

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

    const req = https.request(
      { hostname: u.hostname, path: u.pathname + u.search, method, headers },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, data: body ? JSON.parse(body) : {} });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

function fromFirestoreValue(val) {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) return (val.arrayValue.values || []).map(fromFirestoreValue);
  if ("mapValue" in val) {
    const out = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFirestoreValue) } };
  if (typeof v === "object") {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      fields[k] = toFirestoreValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function parseYearNum(yearLevel, yearSemester) {
  const s = String(yearLevel || yearSemester || "").toLowerCase();
  if (s.includes("1")) return 1;
  if (s.includes("2")) return 2;
  if (s.includes("3")) return 3;
  if (s.includes("4")) return 4;
  return null;
}

async function main() {
  console.log("Signing in as Super Admin...");
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      email: "superadmin@smartlab.edu",
      password: process.env.SUPERADMIN_PASSWORD || "Super@123",
      returnSecureToken: true,
    }
  );
  if (authRes.status !== 200) {
    throw new Error(`Auth failed: ${JSON.stringify(authRes.data)}`);
  }
  const token = authRes.data.idToken;

  // Fetch all subjects (paginated)
  let allDocs = [];
  let pageToken = "";
  do {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=300${
      pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""
    }`;
    const res = await requestJson("GET", url, null, token);
    if (res.status !== 200) throw new Error(`List subjects failed: ${JSON.stringify(res.data)}`);
    allDocs = allDocs.concat(res.data.documents || []);
    pageToken = res.data.nextPageToken || "";
  } while (pageToken);

  console.log(`Found ${allDocs.length} subject document(s) in Firestore.`);
  let updatedCount = 0;
  let skippedPracticum = 0;
  let unchangedCount = 0;

  for (const d of allDocs) {
    const docId = d.name.split("/").pop();
    const fields = d.fields || {};
    const code = String(fromFirestoreValue(fields.code) || fromFirestoreValue(fields.courseCode) || docId).trim();
    const title = String(fromFirestoreValue(fields.name) || fromFirestoreValue(fields.title) || "").trim();

    if (code.toUpperCase() === "INTE1043" || title.toLowerCase().includes("practicum")) {
      skippedPracticum++;
      continue;
    }

    const yearLevel = fromFirestoreValue(fields.yearLevel);
    const yearSemester = fromFirestoreValue(fields.yearSemester);
    const yearNum = parseYearNum(yearLevel, yearSemester);
    const prefix = yearNum ? `BSIT ${yearNum}` : "BSIT ELEC";

    const existingRaw = fromFirestoreValue(fields.sections);
    const existingList = Array.isArray(existingRaw) ? existingRaw : [];

    // Build map of existing sections by letter or name so we NEVER overwrite assigned faculty
    const byLetter = new Map();
    for (const item of existingList) {
      if (item && typeof item === "object") {
        const l = String(item.letter || "").toUpperCase();
        const nm = String(item.name || item.section || "").trim();
        const inferredLetter = l || (nm.match(/-([A-E])$/i)?.[1]?.toUpperCase() || "");
        if (inferredLetter && LETTERS.includes(inferredLetter)) {
          byLetter.set(inferredLetter, {
            id: item.id || `${code}_${inferredLetter}`,
            letter: inferredLetter,
            name: nm || `${prefix}-${inferredLetter}`,
            subjectId: String(item.subjectId || docId),
            subjectCode: String(item.subjectCode || code),
            facultyId: item.facultyId || null,
            facultyName: item.facultyName || null,
          });
        }
      } else if (typeof item === "string") {
        const nm = item.trim();
        const inferredLetter = nm.match(/([A-E])$/i)?.[1]?.toUpperCase() || "";
        if (inferredLetter && LETTERS.includes(inferredLetter)) {
          byLetter.set(inferredLetter, {
            id: `${code}_${inferredLetter}`,
            letter: inferredLetter,
            name: nm,
            subjectId: docId,
            subjectCode: code,
            facultyId: null,
            facultyName: null,
          });
        }
      }
    }

    const mergedSections = LETTERS.map((letter) => {
      if (byLetter.has(letter)) return byLetter.get(letter);
      return {
        id: `${code}_${letter}`,
        letter,
        name: `${prefix}-${letter}`,
        subjectId: docId,
        subjectCode: code,
        facultyId: null,
        facultyName: null,
      };
    });

    const isSame =
      existingList.length === mergedSections.length &&
      JSON.stringify(existingList) === JSON.stringify(mergedSections);

    if (isSame) {
      unchangedCount++;
      continue;
    }

    const patchUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects/${encodeURIComponent(
      docId
    )}?updateMask.fieldPaths=sections`;
    const patchRes = await requestJson(
      "PATCH",
      patchUrl,
      { fields: { sections: toFirestoreValue(mergedSections) } },
      token
    );
    if (patchRes.status !== 200) {
      console.error(`Failed updating ${docId}:`, patchRes.data);
    } else {
      updatedCount++;
    }
  }

  console.log(
    `✓ Done! Updated: ${updatedCount}, Unchanged (already seeded): ${unchangedCount}, Skipped Practicum: ${skippedPracticum}.`
  );
}

main().catch((err) => {
  console.error("Seed sections error:", err);
  process.exit(1);
});
