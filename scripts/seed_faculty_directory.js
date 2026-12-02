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
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method, headers }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, data: body ? JSON.parse(body) : {} }));
    });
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
    else if (typeof v === "number") fields[k] = Number.isInteger(v) ? { integerValue: v.toString() } : { doubleValue: v };
    else if (typeof v === "string") fields[k] = { stringValue: v };
  }
  return fields;
}

const FULL_TIME = [
  "Adarle, Louther Jan C.",
  "Alvior, Neil Vincent D.",
  "Angus, Cherry Ann A.",
  "Balangue, Orvilla V.",
  "Braza, Andrew C.",
  "Bucao, Winna F.",
  "Cancio, Jehan D.",
  "Casañares, Angel Bien N.",
  "Cruz, Reijus M.",
  "Duazo, Danica S.",
  "Escototo, Edreian R.",
  "Gonzales, Danly S.",
  "Leganada, Alejandro B.",
  "Legaspi, John Joshua Rey M.",
  "Lontes, Jerome Christian",
  "Pacibo, Myca",
  "Pacris II, Samuel C.",
  "Pasion, Charis B.",
  "Taburada, Jose Marie Clyde B.",
  "Tamayo, Herman A.",
  "Timola, Cennedy Jay O.",
];

const PART_TIME = [
  "Ablian, Roland S.",
  "Arquero, Emilverchristian V.",
  "Cabigo, Rebecca S.",
  "Cablara, Elvon S.",
  "Dairo, Christine Faith T.",
  "Diaz, Jeffrey A.",
  "Eduardo, Josephine T.",
  "Escauso, Irene May C.",
  "Evangelista, Ryan S.",
  "Gayamo Jr, Crisanto B.",
  "Juaniza, Klent John D.",
  "Lascuña, Luigi Miguel B.",
  "Laserna, John Ramon A.",
  "Pagarigan, Japhet R.",
  "Palermo, Lyle Ross",
  "Peñoso, Rodel J.",
  "Tolentino, Rodelin B.",
  "Siason, Angela Beatriz C.",
];

function slugifyName(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function toDisplayName(lastFirst) {
  const parts = String(lastFirst || "").split(",");
  if (parts.length < 2) return lastFirst.trim();
  const last = parts[0].trim();
  const first = parts.slice(1).join(",").trim();
  return `${first} ${last}`.replace(/\s+/g, " ").trim();
}

async function main() {
  const authRes = await requestJson(
    "POST",
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { email: "superadmin@smartlab.edu", password: "Super@123", returnSecureToken: true }
  );
  if (authRes.status !== 200) throw new Error("Auth failed");
  const token = authRes.data.idToken;

  // Check existing users & existing facultyDirectory to avoid duplicates
  const [usersRes, dirRes] = await Promise.all([
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users?pageSize=200`, null, token),
    requestJson("GET", `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/facultyDirectory?pageSize=200`, null, token),
  ]);

  const existingUsers = (usersRes.data.documents || []).map((d) => ({
    id: d.name.split("/").pop(),
    name: d.fields?.name?.stringValue || d.fields?.fullName?.stringValue || "",
    role: d.fields?.role?.stringValue || "",
  }));
  const existingDirDocs = new Set(
    (dirRes.data.documents || []).map((d) => d.name.split("/").pop())
  );

  const allEntries = [
    ...FULL_TIME.map((name) => ({ name, employmentType: "Full Time" })),
    ...PART_TIME.map((name) => ({ name, employmentType: "Part Time" })),
  ];

  const now = new Date().toISOString();
  let added = 0;
  let updated = 0;

  for (const entry of allEntries) {
    const docId = `fac_${slugifyName(entry.name)}`;
    const displayName = toDisplayName(entry.name);

    // Check if this faculty member already has an active user account (e.g. Winna Bucao)
    const normLast = entry.name.split(",")[0].trim().toLowerCase();
    const normFirstWord = (entry.name.split(",")[1] || "").trim().split(/\s+/)[0]?.toLowerCase() || "";
    const linkedUser = existingUsers.find((u) => {
      if (u.role !== "instructor") return false;
      const uName = u.name.toLowerCase();
      return uName.includes(normLast) && normFirstWord && uName.includes(normFirstWord);
    });

    const payload = {
      id: docId,
      name: entry.name,
      fullName: entry.name,
      displayName,
      employmentType: entry.employmentType,
      department: "College of Information and Communications Technology",
      role: "instructor",
      accountStatus: linkedUser ? "active" : "unactivated",
      hasAccount: Boolean(linkedUser),
      linkedUserId: linkedUser ? linkedUser.id : null,
      selectionOnly: true,
      createdAt: now,
      updatedAt: now,
    };

    const res = await requestJson(
      "PATCH",
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/facultyDirectory/${encodeURIComponent(docId)}`,
      { fields: toFirestoreFields(payload) },
      token
    );
    if (res.status !== 200) throw new Error(`Failed writing ${docId}: ${JSON.stringify(res.data)}`);
    if (existingDirDocs.has(docId)) updated++;
    else added++;
  }

  console.log(`✓ facultyDirectory synced: ${added} added, ${updated} updated (Total: ${allEntries.length}).`);
  console.log("✓ Zero user accounts, emails, passwords, or Firebase Auth accounts were created.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
