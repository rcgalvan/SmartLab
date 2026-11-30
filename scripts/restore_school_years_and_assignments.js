import https from "https";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";
const PROJECT_ID = "smartlab-aaea9";

function postJson(url, payload, token = null) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const u = new URL(url);
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(data),
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "POST",
        headers,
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

function patchJson(url, payload, token) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const u = new URL(url);
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(data),
      Authorization: `Bearer ${token}`,
    };

    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "PATCH",
        headers,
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

async function main() {
  console.log("Signing in as admin@smartlab.edu...");
  const authRes = await postJson(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "admin@smartlab.edu", password: "Admin@123", returnSecureToken: true }
  );

  if (authRes.status !== 200) {
    console.error("Auth failed:", authRes.data);
    return;
  }

  const token = authRes.data.idToken;
  console.log("Logged in! UID:", authRes.data.localId);

  // 1. Seed schoolYears
  const schoolYears = [
    {
      id: "sy_2026_2027",
      schoolYearId: "sy_2026_2027",
      schoolYearName: "2026–2027",
      isActive: true,
      createdAt: "2026-08-01T00:00:00.000Z",
    },
    {
      id: "sy_2025_2026",
      schoolYearId: "sy_2025_2026",
      schoolYearName: "2025–2026",
      isActive: false,
      createdAt: "2025-08-01T00:00:00.000Z",
    },
    {
      id: "sy_2027_2028",
      schoolYearId: "sy_2027_2028",
      schoolYearName: "2027–2028",
      isActive: false,
      createdAt: "2027-08-01T00:00:00.000Z",
    },
  ];

  for (const sy of schoolYears) {
    console.log(`Writing schoolYears/${sy.id}...`);
    const docUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/schoolYears/${sy.id}`;
    const payload = { fields: toFirestoreFields(sy) };
    const res = await patchJson(docUrl, payload, token);
    console.log(`schoolYears/${sy.id} write status:`, res.status);
    if (res.status !== 200) console.log("Response:", res.data);
  }

  // 2. Check and fix subject assignments facultyId
  console.log("\nChecking subject assignments...");
  const asgnList = await getJson(
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjectAssignments`,
    token
  );
  if (asgnList.status === 200 && asgnList.data.documents) {
    for (const doc of asgnList.data.documents) {
      const docId = doc.name.split("/").pop();
      const facultyId = doc.fields?.facultyId?.stringValue;
      console.log(`Assignment ${docId}: facultyId = ${facultyId}`);
      if (facultyId === "NCLSUyF3nVhX0vydo0c2yxL8LwE3") {
        console.log(`Fixing casing on assignment ${docId} to NClSUyF3nVhX0vydo0c2yxL8LwE3...`);
        const patchUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/subjectAssignments/${docId}?updateMask.fieldPaths=facultyId`;
        const res = await patchJson(
          patchUrl,
          { fields: { facultyId: { stringValue: "NClSUyF3nVhX0vydo0c2yxL8LwE3" } } },
          token
        );
        console.log(`Update status:`, res.status);
      }
    }
  }

  console.log("\nDone!");
}

main().catch(console.error);
