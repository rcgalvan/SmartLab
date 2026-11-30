import https from "https";

const API_KEY = "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk";

function tryLogin(email, password) {
  return new Promise((resolve) => {
    const data = JSON.stringify({ email, password, returnSecureToken: true });
    const u = new URL(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`);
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
            resolve({ password, status: res.statusCode, data: JSON.parse(body) });
          } catch (e) {
            resolve({ password, status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on("error", (err) => resolve({ password, error: err.message }));
    req.write(data);
    req.end();
  });
}

async function testAll() {
  const passwordsToTest = [
    "Super@123",
    "Admin@123",
    "Student@123",
    "Superadmin@123",
    "Smartlab@123",
    "password",
    "password123",
    "superadmin",
    "admin123",
    "SuperAdmin@123",
    "SmartLab@2026",
    "SmartLab@123"
  ];

  console.log("Testing passwords for superadmin@smartlab.edu...");
  for (const pw of passwordsToTest) {
    const res = await tryLogin("superadmin@smartlab.edu", pw);
    if (res.status === 200) {
      console.log(`\n🎉 FOUND PASSWORD FOR superadmin@smartlab.edu: "${pw}"`);
      console.log("UID:", res.data.localId);
      return;
    } else {
      console.log(`- "${pw}": ${res.data?.error?.message}`);
    }
  }

  console.log("\nTesting other accounts to verify their passwords:");
  for (const email of [
    "admin@smartlab.edu",
    "instructor@smartlab.edu",
    "student@smartlab.edu",
    "winna.bucao@wnu.sti.edu.ph"
  ]) {
    for (const pw of ["Admin@123", "Student@123", "Super@123", "Winna@123", "password123"]) {
      const res = await tryLogin(email, pw);
      if (res.status === 200) {
        console.log(`✓ ${email} -> "${pw}" (UID: ${res.data.localId})`);
        break;
      }
    }
  }
}

testAll().catch(console.error);
