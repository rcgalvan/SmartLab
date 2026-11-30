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

async function listUsers() {
  const auth = await postJson(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  const token = auth.data.idToken;

  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users`;
  const res = await getJson(url, token);
  for (const doc of res.data.documents) {
    const docId = doc.name.split("/").pop();
    const data = parseFields(doc.fields);
    console.log(`Doc ID: ${docId}`);
    console.log(`  email: ${data.email}, role: ${data.role}, name: ${data.name || data.fullName}, uid: ${data.uid}, status: ${data.status}`);
  }
}

listUsers().catch(console.error);
