import fs from "fs";
import path from "path";

const files = fs.readdirSync("backups").filter(f => f.endsWith(".json"));
const latest = path.join("backups", files[files.length - 1]);
const data = JSON.parse(fs.readFileSync(latest, "utf8"));

console.log("=== ENROLLMENTS IN FIRESTORE ===");
data.collections.enrollments.forEach(e => {
  console.log(`- Student: ${e.studentId} | Subject: ${e.subjectId} (${e.subjectCode || e.subjectName})`);
});
