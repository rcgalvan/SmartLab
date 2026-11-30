import https from "https";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";
const PROJECT_ID = "smartlab-aaea9";

function postJson(url, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const u = new URL(url);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data),
        },
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode, data: JSON.parse(body) }));
      }
    );
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

function getJson(url, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode, data: JSON.parse(body) }));
      }
    );
    req.on("error", reject);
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
      out[k] = (v.arrayValue.values || []).map((val) => val.stringValue || val);
    } else if ("mapValue" in v) {
      out[k] = parseFields(v.mapValue.fields);
    }
  }
  return out;
}

async function testAllRoles() {
  const accounts = [
    { role: "Super Admin", email: "superadmin@smartlab.edu", pass: "Super@123" },
    { role: "Admin", email: "admin@smartlab.edu", pass: "Admin@123" },
    { role: "Faculty / Instructor", email: "instructor@smartlab.edu", pass: "Admin@123" },
    { role: "Student", email: "student@smartlab.edu", pass: "Student@123" },
  ];

  console.log("==================================================");
  console.log("TESTING ALL 4 ROLES: AUTHENTICATION & ACCESS");
  console.log("==================================================");

  for (const acc of accounts) {
    console.log(`\n--- Testing ${acc.role} (${acc.email}) ---`);
    const auth = await postJson(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      { email: acc.email, password: acc.pass, returnSecureToken: true }
    );

    if (auth.status !== 200) {
      console.error(`FAILED login for ${acc.role}:`, auth.data);
      continue;
    }

    console.log(`✓ Authentication SUCCESS: UID = ${auth.data.localId}`);
    const token = auth.data.idToken;

    // Read user profile from Firestore
    const userDocRes = await getJson(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${auth.data.localId}`,
      token
    );
    if (userDocRes.status === 200) {
      const profile = parseFields(userDocRes.data.fields);
      console.log(`✓ Firestore Profile found: Name="${profile.name || profile.fullName}", Role="${profile.role}", Status="${profile.status}"`);
    } else {
      console.log(`Firestore Profile status:`, userDocRes.status);
    }

    // Read School Years
    const syRes = await getJson(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/schoolYears`,
      token
    );
    const syCount = syRes.data?.documents ? syRes.data.documents.length : 0;
    console.log(`✓ School Years readable: count = ${syCount}`);

    // Read Subjects
    const subRes = await getJson(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjects`,
      token
    );
    const subCount = subRes.data?.documents ? subRes.data.documents.length : 0;
    console.log(`✓ Subjects readable: count = ${subCount}`);

    // If Faculty, check their assignments
    if (acc.role.includes("Faculty") || acc.role.includes("Instructor")) {
      const asgnRes = await getJson(
        `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjectAssignments`,
        token
      );
      if (asgnRes.status === 200 && asgnRes.data.documents) {
        const myAssignments = asgnRes.data.documents
          .map((d) => parseFields(d.fields))
          .filter((a) => a.facultyId === auth.data.localId);
        console.log(`✓ Faculty Assignments count for active UID: ${myAssignments.length} subjects assigned!`);
        myAssignments.forEach((a) => console.log(`   - ${a.subjectCode}: ${a.subjectName} (${a.schoolYearName || a.schoolYearId})`));
      }
    }

    // If Student, check their enrollments
    if (acc.role === "Student") {
      const enrollRes = await getJson(
        `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/enrollments`,
        token
      );
      if (enrollRes.status === 200 && enrollRes.data.documents) {
        const myEnrollments = enrollRes.data.documents
          .map((d) => parseFields(d.fields))
          .filter((e) => e.studentId === auth.data.localId);
        console.log(`✓ Student Enrollments count for active UID: ${myEnrollments.length} subjects enrolled!`);
        myEnrollments.forEach((e) => console.log(`   - ${e.subjectCode || e.courseCode}: ${e.subjectName}`));
      }
    }
  }

  console.log("\n==================================================");
  console.log("ALL ROLES TEST COMPLETED");
  console.log("==================================================");
}

testAllRoles().catch(console.error);
