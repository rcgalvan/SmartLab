import fs from "fs";
import path from "path";

const files = fs.readdirSync("backups").filter(f => f.endsWith(".json"));
const latest = path.join("backups", files[files.length - 1]);
const data = JSON.parse(fs.readFileSync(latest, "utf8"));

const superUser = data.collections.users.find(u => u.email === "superadmin@smartlab.edu" || u.role === "super_admin");
console.log("SuperAdmin Doc in Firestore:", JSON.stringify(superUser, null, 2));
