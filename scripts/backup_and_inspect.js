import https from "https";
import fs from "fs";
import path from "path";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";
const PROJECT_ID = "smartlab-aaea9";

const COLLECTIONS = [
  "users",
  "pendingAccounts",
  "subjects",
  "topics",
  "questions",
  "enrollments",
  "submissions",
  "answers",
  "manuals",
  "schoolYears",
  "subjectAssignments",
  "classListImports",
  "auditLog",
];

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
        headers: {
          Authorization: `Bearer ${token}`,
        },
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

function parseFirestoreFields(fields) {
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
        if ("mapValue" in val) return parseFirestoreFields(val.mapValue.fields);
        return val;
      });
    } else if ("mapValue" in v) {
      out[k] = parseFirestoreFields(v.mapValue.fields);
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function login() {
  const credentials = [
    { email: "superadmin@smartlab.edu", password: "Super@123" },
    { email: "admin@smartlab.edu", password: "Admin@123" },
    { email: "instructor@smartlab.edu", password: "Admin@123" },
  ];

  for (const cred of credentials) {
    console.log(`Trying auth as ${cred.email}...`);
    const res = await postJson(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      {
        email: cred.email,
        password: cred.password,
        returnSecureToken: true,
      }
    );

    if (res.status === 200 && res.data && res.data.idToken) {
      console.log(`Successfully authenticated as ${cred.email} (UID: ${res.data.localId})`);
      return res.data;
    } else {
      console.warn(`Auth failed for ${cred.email}:`, res.data?.error?.message || res.data);
    }
  }

  throw new Error("Could not authenticate with any known staff account.");
}

async function main() {
  console.log("=== SmartLab Database Investigation & Backup ===");
  const authData = await login();
  const token = authData.idToken;

  const backupData = {
    timestamp: new Date().toISOString(),
    callerUid: authData.localId,
    callerEmail: authData.email,
    collections: {},
  };

  for (const colName of COLLECTIONS) {
    console.log(`Fetching collection '${colName}'...`);
    let pageToken = "";
    const docs = [];

    do {
      let url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${colName}?pageSize=100`;
      if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;

      const res = await getJson(url, token);
      if (res.status === 200 && res.data) {
        if (res.data.documents) {
          for (const doc of res.data.documents) {
            const id = doc.name.split("/").pop();
            const parsed = parseFirestoreFields(doc.fields);
            docs.push({ id, ...parsed });
          }
        }
        pageToken = res.data.nextPageToken || "";
      } else {
        console.warn(`Collection '${colName}' returned status ${res.status}:`, res.data?.error?.message || "Not found or forbidden");
        break;
      }
    } while (pageToken);

    backupData.collections[colName] = docs;
    console.log(`  -> ${colName}: ${docs.length} document(s) retrieved.`);
  }

  const backupDir = path.resolve("backups");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestampStr = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFilePath = path.join(backupDir, `backup_firestore_${timestampStr}.json`);
  fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), "utf8");

  console.log(`\n✅ BACKUP SAVED SUCCESSFULLY TO: ${backupFilePath}`);
  console.log("\n=== COLLECTION SUMMARY ===");
  for (const [col, items] of Object.entries(backupData.collections)) {
    console.log(`  ${col.padEnd(22)}: ${items.length} records`);
  }

  console.log("\n=== DETAILED USER ACCOUNTS ===");
  const users = backupData.collections.users || [];
  if (users.length === 0) {
    console.log("  ⚠️ No users found in 'users' collection!");
  } else {
    users.forEach((u) => {
      console.log(`  - [${u.role}] ${u.email || u.username} (${u.name || u.fullName}) | status: ${u.status || u.accountStatus} | uid: ${u.id}`);
    });
  }

  console.log("\n=== DETAILED PENDING ACCOUNTS ===");
  const pending = backupData.collections.pendingAccounts || [];
  if (pending.length === 0) {
    console.log("  (None)");
  } else {
    pending.forEach((p) => {
      console.log(`  - [${p.role}] ${p.email || p.username} (${p.name || p.fullName}) | status: ${p.status} | uid: ${p.id}`);
    });
  }
}

main().catch(console.error);
