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

function deleteDoc(docPath, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${docPath}`
    );
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode, data: body }));
      }
    );
    req.on("error", reject);
    req.end();
  });
}

async function removeDuplicates() {
  const auth = await postJson(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  const token = auth.data.idToken;

  const duplicates = ["users/31WBJrsnZTgJmeYyp0I0UfsZwQ93", "users/NCLSUyF3nVhX0vydo0c2yxL8LwE3"];
  for (const docPath of duplicates) {
    console.log(`Deleting duplicate ${docPath}...`);
    const res = await deleteDoc(docPath, token);
    console.log(`Status:`, res.status);
  }
}

removeDuplicates().catch(console.error);
