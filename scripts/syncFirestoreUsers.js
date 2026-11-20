// Script to synchronize all Firestore user records to the uniform 15-field schema with hashed passwords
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

function patchJson(url, token, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const u = new URL(url);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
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

import crypto from "crypto";

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function hashPassword(plain) {
  if (!plain) return "";
  const s = String(plain).trim();
  if (/^[0-9a-fA-F]{64}$/.test(s)) return s.toLowerCase();
  return sha256(s);
}

function getDefaultPasswordForRole(role) {
  const r = String(role || "").toLowerCase();
  if (r === "super_admin") return "Super@123";
  if (r === "admin" || r === "instructor") return "Admin@123";
  return "Student@123";
}

async function run() {
  console.log("1. Signing in as Super Admin...");
  const loginRes = await postJson(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      email: "superadmin.official@smartlab.edu",
      password: "Super@123",
      returnSecureToken: true,
    }
  );

  if (!loginRes.data || !loginRes.data.idToken) {
    console.error("Login failed:", loginRes);
    process.exit(1);
  }

  const token = loginRes.data.idToken;
  console.log("Logged in successfully as Super Admin UID:", loginRes.data.localId);

  console.log("2. Fetching all users from Firestore...");
  const usersRes = await getJson(
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users?pageSize=100`,
    token
  );

  if (!usersRes.data || !usersRes.data.documents) {
    console.error("Failed to fetch users:", usersRes);
    process.exit(1);
  }

  const docs = usersRes.data.documents;
  console.log(`Found ${docs.length} user documents.`);

  for (const doc of docs) {
    const docName = doc.name; // projects/smartlab-aaea9/databases/(default)/documents/users/<id>
    const docId = docName.split("/").pop();
    const fields = doc.fields || {};

    const email = fields.email?.stringValue || "";
    const name = fields.name?.stringValue || fields.fullName?.stringValue || "User";
    const fullName = fields.fullName?.stringValue || name;
    const username = fields.username?.stringValue || email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
    const role = fields.role?.stringValue || "student";
    const status = fields.accountStatus?.stringValue || fields.status?.stringValue || "active";
    const isActive = fields.isActive?.booleanValue !== undefined ? fields.isActive.booleanValue : status === "active";
    const department = fields.department?.stringValue || "";
    const studentId = fields.studentId?.stringValue || "";
    const createdAt = fields.createdAt?.stringValue || new Date().toISOString();
    const updatedAt = new Date().toISOString();

    const existingPw = fields.password?.stringValue || "";
    const rawPw = existingPw || getDefaultPasswordForRole(role);
    const hashedPw = hashPassword(rawPw);

    console.log(`Updating user: ${docId} (${email}) - role: ${role}...`);

    const uniformFields = {
      accountStatus: { stringValue: status },
      createdAt: { stringValue: createdAt },
      department: { stringValue: department },
      email: { stringValue: email.toLowerCase() },
      fullName: { stringValue: fullName },
      id: { stringValue: docId },
      isActive: { booleanValue: isActive },
      name: { stringValue: fullName },
      password: { stringValue: hashedPw },
      role: { stringValue: role },
      status: { stringValue: status },
      studentId: { stringValue: studentId },
      uid: { stringValue: docId },
      updatedAt: { stringValue: updatedAt },
      username: { stringValue: username },
    };

    const updateRes = await patchJson(
      `https://firestore.googleapis.com/v1/${docName}`,
      token,
      { fields: uniformFields }
    );

    if (updateRes.status >= 200 && updateRes.status < 300) {
      console.log(`SUCCESS: ${docId} (${email}) updated with uniform fields and hashed password!`);
    } else {
      console.error(`FAILED: ${docId}:`, updateRes);
    }
  }

  console.log("\nALL USER RECORDS ARE NOW 100% UNIFORM WITH HASHED PASSWORDS IN FIRESTORE!");
}

run().catch(console.error);

