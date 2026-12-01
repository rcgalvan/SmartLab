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
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method,
        headers,
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, data: body ? JSON.parse(body) : {} });
          } catch (e) {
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

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) {
      fields[k] = { nullValue: null };
    } else if (typeof v === "boolean") {
      fields[k] = { booleanValue: v };
    } else if (typeof v === "number") {
      if (Number.isInteger(v)) {
        fields[k] = { integerValue: v.toString() };
      } else {
        fields[k] = { doubleValue: v };
      }
    } else if (typeof v === "string") {
      fields[k] = { stringValue: v };
    } else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map((item) => {
            if (typeof item === "string") return { stringValue: item };
            if (typeof item === "boolean") return { booleanValue: item };
            if (typeof item === "number") return { integerValue: item.toString() };
            return { stringValue: JSON.stringify(item) };
          }),
        },
      };
    } else if (typeof v === "object") {
      fields[k] = { mapValue: { fields: toFirestoreFields(v) } };
    }
  }
  return fields;
}

// Official BSIT Curriculum from user screenshots (ONLY source of truth)
const OFFICIAL_CURRICULUM = [
  // FIRST YEAR - FIRST SEMESTER (9 subjects: 22 LEC, 2 LAB, 24 TOTAL)
  { code: "CITE1004", name: "Introduction to Computing", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: [] },
  { code: "CITE1003", name: "Computer Programming 1", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: [] },
  { code: "GEDC1002", name: "The Contemporary World", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "STIC1002", name: "Euthenics 1", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 1, labUnits: 0, totalUnits: 1, prerequisites: [] },
  { code: "GEDC1016", name: "Purposive Communication", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "NSTP1008", name: "National Service Training Program 1", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "PHED1005", name: "PE/PATHFIT1: Movement Competency Training", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 0, totalUnits: 2, prerequisites: [] },
  { code: "GEDC1041", name: "Philippine Popular Culture", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "GEDC1008", name: "Understanding the Self", yearLevel: "1st Year", yearLevelNum: 1, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },

  // FIRST YEAR - SECOND SEMESTER (9 subjects: 24 LEC, 2 LAB, 26 TOTAL)
  { code: "CITE1006", name: "Computer Programming 2", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1003"] },
  { code: "COSC1002", name: "Discrete Structures 1 (Discrete Mathematics)", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "GEDC1010", name: "Art Appreciation", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "NSTP1010", name: "National Service Training Program 2", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "PHED1006", name: "PE/PATHFIT2: Exercise-based Fitness Activities", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 0, totalUnits: 2, prerequisites: ["PHED1005"] },
  { code: "GEDC1005", name: "Mathematics in the Modern World", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "GEDC1013", name: "Science, Technology, and Society", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "GEDC1009", name: "Ethics", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "INTE1006", name: "Systems Administration and Maintenance", yearLevel: "1st Year", yearLevelNum: 1, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: [] },

  // SECOND YEAR - FIRST SEMESTER (8 subjects: 19 LEC, 4 LAB, 23 TOTAL)
  { code: "COSC1003", name: "Data Structures and Algorithms", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1006"] },
  { code: "GEDC1006", name: "Readings in Philippine History", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "PHED1007", name: "PE/PATHFIT3: Individual-Dual Sports", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 0, totalUnits: 2, prerequisites: ["PHED1005", "PHED1006"] },
  { code: "GEDC1014", name: "Rizal's Life and Works", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "COSC1007", name: "Human-Computer Interaction", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1004"] },
  { code: "INTE1051", name: "IT Elective 1", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: [] },
  { code: "COSC1001", name: "Principles of Communication", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "COSC1008", name: "Platform Technology 1 (Operating Systems)", yearLevel: "2nd Year", yearLevelNum: 2, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: [] },

  // SECOND YEAR - SECOND SEMESTER (8 subjects: 19 LEC, 4 LAB, 23 TOTAL)
  { code: "CITE1011", name: "Information Management", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["COSC1003"] },
  { code: "GEDC1003", name: "The Entrepreneurial Mind", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "PHED1008", name: "PE/PATHFIT4: Team Sports", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 0, totalUnits: 2, prerequisites: ["PHED1005", "PHED1006"] },
  { code: "INTE1005", name: "Network Technology 1", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1004"] },
  { code: "INTE1020", name: "Quantitative Methods", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: ["COSC1002"] },
  { code: "BUSS1013", name: "Technopreneurship", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "INTE1021", name: "Systems Integration and Architecture", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: [] },
  { code: "INTE1010", name: "Integrative Programming", yearLevel: "2nd Year", yearLevelNum: 2, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1006"] },

  // THIRD YEAR - FIRST SEMESTER (7 subjects: 16 LEC, 5 LAB, 21 TOTAL)
  { code: "CITE1008", name: "Application Development and Emerging Technologies", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1006"] },
  { code: "INSY1011", name: "Advanced Database Systems", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1011"] },
  { code: "INTE1024", name: "Event-Driven Programming", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["INTE1010"] },
  { code: "INTE1025", name: "Data and Digital Communications (Data Communications)", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: ["COSC1001"] },
  { code: "INSY1003", name: "Professional Issues in Information Systems and Technology", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: ["CITE1004"] },
  { code: "INTE1019", name: "IT Elective 2", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["3rd year standing"] },
  { code: "INTE1056", name: "Advanced Systems Integration and Architecture", yearLevel: "3rd Year", yearLevelNum: 3, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["INTE1021"] },

  // THIRD YEAR - SECOND SEMESTER (7 subjects: 16 LEC, 5 LAB, 21 TOTAL)
  { code: "INTE 1083", name: "Web Systems and Technologies", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1008"] },
  { code: "INSY1007", name: "Management Information Systems", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "INTE1031", name: "IT Capstone Project 1", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["INSY1011"] },
  { code: "GEDC1045", name: "Great Books", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "INTE1027", name: "IT Elective 3", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["3rd year standing"] },
  { code: "INTE1084", name: "Mobile Systems and Technologies", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1008"] },
  { code: "INSY1010", name: "Information Assurance and Security (Cybersecurity Fundamentals)", yearLevel: "3rd Year", yearLevelNum: 3, semester: "2nd Semester", semesterNum: 2, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1011"] },

  // FOURTH YEAR - FIRST SEMESTER (7 subjects: 14 LEC, 5 LAB, 19 TOTAL)
  { code: "STIC1007", name: "Euthenics 2", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 1, labUnits: 0, totalUnits: 1, prerequisites: ["STIC1002"] },
  { code: "INTE1039", name: "IT Capstone Project 2", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["INTE1031"] },
  { code: "INTE1040", name: "IT Elective 4", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["4th year standing"] },
  { code: "INTE1041", name: "Computer Graphics Programming", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["CITE1006"] },
  { code: "INTE1013", name: "IT Service Management", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 3, labUnits: 0, totalUnits: 3, prerequisites: [] },
  { code: "INSY1005", name: "Information Assurance and Security (Data Privacy)", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["INSY1010"] },
  { code: "INTE1030", name: "Network Technology 2", yearLevel: "4th Year", yearLevelNum: 4, semester: "1st Semester", semesterNum: 1, lecUnits: 2, labUnits: 1, totalUnits: 3, prerequisites: ["INTE1005"] },

  // FOURTH YEAR - SECOND SEMESTER (1 subject: 0 LEC, 9 LAB, 9 TOTAL)
  { code: "INTE1043", name: "IT Practicum (486 hours)", yearLevel: "4th Year", yearLevelNum: 4, semester: "2nd Semester", semesterNum: 2, lecUnits: 0, labUnits: 9, totalUnits: 9, prerequisites: ["Candidate for Graduation"] },
];

function verifyTotals() {
  const groups = {};
  let grandLec = 0;
  let grandLab = 0;
  let grandTotal = 0;

  for (const s of OFFICIAL_CURRICULUM) {
    const key = `${s.yearLevel} - ${s.semester}`;
    if (!groups[key]) groups[key] = { lec: 0, lab: 0, total: 0, count: 0 };
    groups[key].lec += s.lecUnits;
    groups[key].lab += s.labUnits;
    groups[key].total += s.totalUnits;
    groups[key].count += 1;
    grandLec += s.lecUnits;
    grandLab += s.labUnits;
    grandTotal += s.totalUnits;
  }

  console.log("=== CURRICULUM MATH VERIFICATION ===");
  for (const [k, v] of Object.entries(groups)) {
    console.log(`${k}: ${v.count} subjects | LEC=${v.lec}, LAB=${v.lab}, TOTAL=${v.total}`);
  }
  console.log(`GRAND TOTAL: ${OFFICIAL_CURRICULUM.length} subjects | LEC=${grandLec}, LAB=${grandLab}, TOTAL=${grandTotal}`);
  if (grandLec !== 130 || grandLab !== 36 || grandTotal !== 166) {
    throw new Error(`Grand total mismatch! Expected 130/36/166, got ${grandLec}/${grandLab}/${grandTotal}`);
  }
  console.log("✓ Math verified: 130 LEC, 36 LAB, 166 TOTAL across 56 subjects!\n");
}

function formatCredit(lec, lab) {
  const parts = [];
  if (lec > 0) parts.push(`${lec} ${lec === 1 ? "unit" : "units"} lec`);
  if (lab > 0) parts.push(`${lab} ${lab === 1 ? "unit" : "units"} lab`);
  return parts.join(", ") || "0 units";
}

async function main() {
  verifyTotals();

  console.log("Signing in as superadmin@smartlab.edu...");
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  if (authRes.status !== 200) {
    throw new Error(`Auth failed: ${JSON.stringify(authRes.data)}`);
  }
  const token = authRes.data.idToken;
  console.log("✓ Authenticated as Super Admin.\n");

  // 1. Fetch existing subjects in Firestore
  const existingRes = await requestJson(
    "GET",
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`,
    null,
    token
  );
  const existingDocs = existingRes.data?.documents || [];
  console.log(`Found ${existingDocs.length} existing subject document(s) in Firestore.`);

  // Remove all existing outdated subjects
  for (const doc of existingDocs) {
    const docId = doc.name.split("/").pop();
    const delRes = await requestJson(
      "DELETE",
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects/${encodeURIComponent(docId)}`,
      null,
      token
    );
    console.log(`  Deleted old subject '${docId}': status ${delRes.status}`);
  }

  // 2. Write all 56 official curriculum subjects to Firestore
  console.log("\nWriting 56 official SY 2026–2027 curriculum subjects to Firestore...");
  const now = new Date().toISOString();
  for (let i = 0; i < OFFICIAL_CURRICULUM.length; i++) {
    const item = OFFICIAL_CURRICULUM[i];
    const docId = item.code.replace(/\s+/g, "");
    const creditStr = formatCredit(item.lecUnits, item.labUnits);
    const prereqStr = item.prerequisites.length > 0 ? item.prerequisites.join("; ") : "None";

    const docData = {
      id: docId,
      code: item.code,
      courseCode: item.code,
      name: item.name,
      title: item.name,
      description: "",
      yearLevel: item.yearLevel,
      yearLevelNum: item.yearLevelNum,
      semester: item.semester,
      semesterNum: item.semesterNum,
      yearSemester: `${item.yearLevel}, ${item.semester}`,
      lecUnits: item.lecUnits,
      labUnits: item.labUnits,
      totalUnits: item.totalUnits,
      credit: creditStr,
      units: creditStr,
      prerequisites: item.prerequisites,
      prerequisite: prereqStr,
      schoolYearId: "sy_2026_2027",
      schoolYearName: "2026–2027",
      accessCode: docId,
      sortOrder: i + 1,
      status: "active",
      isCurriculum: true,
      createdAt: now,
      updatedAt: now,
    };

    const writeRes = await requestJson(
      "PATCH",
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects/${encodeURIComponent(docId)}`,
      { fields: toFirestoreFields(docData) },
      token
    );
    if (writeRes.status !== 200) {
      throw new Error(`Failed writing ${docId}: ${JSON.stringify(writeRes.data)}`);
    }
  }
  console.log(`✓ Successfully wrote ${OFFICIAL_CURRICULUM.length} subjects to Firestore.`);

  // 3. Reconcile existing subjectAssignments so matching codes (INTE1051, INTE1019, INTE1027, INTE1021) point to new doc IDs
  const asgnRes = await requestJson(
    "GET",
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjectAssignments?pageSize=200`,
    null,
    token
  );
  const asgnDocs = asgnRes.data?.documents || [];
  const legacyToNewMap = {
    "103": { id: "INTE1051", code: "INTE1051", name: "IT Elective 1" },
    "102": { id: "INTE1019", code: "INTE1019", name: "IT Elective 2" },
    "106": { id: "INTE1027", code: "INTE1027", name: "IT Elective 3" },
    "109": { id: "INTE1021", code: "INTE1021", name: "Systems Integration and Architecture" },
  };
  for (const doc of asgnDocs) {
    const docId = doc.name.split("/").pop();
    const oldSubId = doc.fields?.subjectId?.stringValue || String(doc.fields?.subjectId?.integerValue || "");
    if (legacyToNewMap[oldSubId]) {
      const mapped = legacyToNewMap[oldSubId];
      await requestJson(
        "PATCH",
        `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjectAssignments/${encodeURIComponent(docId)}?updateMask.fieldPaths=subjectId&updateMask.fieldPaths=subjectCode&updateMask.fieldPaths=subjectName`,
        {
          fields: toFirestoreFields({
            subjectId: mapped.id,
            subjectCode: mapped.code,
            subjectName: mapped.name,
          }),
        },
        token
      );
      console.log(`  Reconciled assignment ${docId} -> ${mapped.id} (${mapped.name})`);
    }
  }

  // 4. Verify saved Firestore subjects count & totals
  const verifyRes = await requestJson(
    "GET",
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects?pageSize=200`,
    null,
    token
  );
  const savedDocs = verifyRes.data?.documents || [];
  let savedLec = 0;
  let savedLab = 0;
  let savedTotal = 0;
  for (const d of savedDocs) {
    savedLec += Number(d.fields?.lecUnits?.integerValue || 0);
    savedLab += Number(d.fields?.labUnits?.integerValue || 0);
    savedTotal += Number(d.fields?.totalUnits?.integerValue || 0);
  }
  console.log(`\n=== FIRESTORE VERIFICATION ===`);
  console.log(`Saved subjects count: ${savedDocs.length}`);
  console.log(`Saved GRAND TOTAL UNITS: LEC=${savedLec}, LAB=${savedLab}, TOTAL=${savedTotal}`);
  if (savedDocs.length !== 56 || savedLec !== 130 || savedLab !== 36 || savedTotal !== 166) {
    throw new Error("Firestore verification failed!");
  }
  console.log("✓ Firestore curriculum replacement verified 100%!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
