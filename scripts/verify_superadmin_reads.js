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
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

async function verifySuperAdmin() {
  console.log("Signing in as Super Admin...");
  const auth = await postJson(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );

  if (auth.status !== 200) {
    console.error("Auth failed:", auth.data);
    return;
  }
  const token = auth.data.idToken;
  console.log("Super Admin authenticated successfully. UID:", auth.data.localId);

  const collections = [
    "users",
    "subjects",
    "topics",
    "questions",
    "enrollments",
    "manuals",
    "schoolYears",
    "subjectAssignments",
    "pendingAccounts",
    "auditLog",
    "classListImports",
  ];

  console.log("\nTesting Firestore collection access as Super Admin:");
  for (const col of collections) {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${col}`;
    const res = await getJson(url, token);
    const count = res.data?.documents ? res.data.documents.length : 0;
    console.log(`- ${col}: status ${res.status}, count = ${count}`);
    if (res.status !== 200) {
      console.log(`  Error:`, res.data);
    }
  }
}

verifySuperAdmin().catch(console.error);
