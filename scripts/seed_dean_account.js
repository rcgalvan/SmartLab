import crypto from "crypto";
import https from "https";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";
const PROJECT_ID = "smartlab-aaea9";

const DEAN_EMAIL = "dean@smartlab.edu";
const DEAN_PASSWORD = process.env.DEAN_SEED_PASSWORD || "Dean@123";

function hashPassword(pw) {
  return crypto.createHash("sha256").update(String(pw)).digest("hex");
}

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

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) fields[k] = { nullValue: null };
    else if (typeof v === "boolean") fields[k] = { booleanValue: v };
    else if (typeof v === "number") fields[k] = Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    else fields[k] = { stringValue: String(v) };
  }
  return fields;
}

async function main() {
  console.log("1. Signing in as Super Admin to authorize Firestore write...");
  const superSignIn = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      email: "superadmin@smartlab.edu",
      password: process.env.SUPERADMIN_PASSWORD || "Super@123",
      returnSecureToken: true,
    }
  );
  if (superSignIn.status !== 200) {
    throw new Error(`Super Admin auth failed: ${JSON.stringify(superSignIn.data)}`);
  }
  const adminToken = superSignIn.data.idToken;

  console.log(`2. Ensuring Firebase Auth user exists for ${DEAN_EMAIL}...`);
  let deanUid = null;
  const signUpRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    { email: DEAN_EMAIL, password: DEAN_PASSWORD, returnSecureToken: true }
  );

  if (signUpRes.status === 200) {
    deanUid = signUpRes.data.localId;
    console.log(`Created new Auth user for Dean: ${deanUid}`);
  } else if (signUpRes.data?.error?.message === "EMAIL_EXISTS") {
    const signInRes = await requestJson(
      "POST",
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      { email: DEAN_EMAIL, password: DEAN_PASSWORD, returnSecureToken: true }
    );
    if (signInRes.status === 200) {
      deanUid = signInRes.data.localId;
      console.log(`Dean Auth user already exists (idempotent): ${deanUid}`);
    } else {
      throw new Error(`Dean email exists in Auth, could not retrieve UID: ${JSON.stringify(signInRes.data)}`);
    }
  } else {
    throw new Error(`Failed to create Dean Auth user: ${JSON.stringify(signUpRes.data)}`);
  }

  const now = new Date().toISOString();
  const docUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${deanUid}`;
  const existingDoc = await requestJson("GET", docUrl, null, adminToken);
  if (existingDoc.status === 200 && existingDoc.data?.fields) {
    console.log("Dean Firestore profile already exists; updating position/status idempotently...");
  }

  const deanDoc = {
    id: deanUid,
    uid: deanUid,
    name: "College Dean",
    fullName: "College Dean",
    firstName: "College",
    lastName: "Dean",
    middleName: "",
    email: DEAN_EMAIL,
    username: "dean",
    role: "instructor",
    position: "Dean",
    programCode: "",
    department: "CICT & CICS",
    password: hashPassword(DEAN_PASSWORD),
    status: "active",
    accountStatus: "active",
    isActive: true,
    mustChangePassword: true,
    temporaryPasswordIssued: true,
    createdAt: existingDoc.data?.fields?.createdAt?.stringValue || now,
    updatedAt: now,
  };

  const patchRes = await requestJson("PATCH", docUrl, { fields: toFirestoreFields(deanDoc) }, adminToken);
  if (patchRes.status !== 200) {
    throw new Error(`Failed to write Dean Firestore profile: ${JSON.stringify(patchRes.data)}`);
  }
  console.log(`✓ Dean account ready (${DEAN_EMAIL}, uid=${deanUid}, mustChangePassword=true).`);
}

main().catch((err) => {
  console.error("Seed Dean error:", err);
  process.exit(1);
});
