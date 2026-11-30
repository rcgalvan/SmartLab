import fs from "fs";
import path from "path";

const files = fs.readdirSync("backups").filter(f => f.endsWith(".json"));
const latest = path.join("backups", files[files.length - 1]);
const data = JSON.parse(fs.readFileSync(latest, "utf8"));

console.log("Subject Assignments in Firestore (first 3):");
console.log(JSON.stringify(data.collections.subjectAssignments.slice(0, 3), null, 2));
