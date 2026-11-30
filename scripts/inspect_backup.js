import fs from "fs";
import path from "path";

const files = fs.readdirSync("backups").filter(f => f.endsWith(".json"));
const latest = path.join("backups", files[files.length - 1]);
const data = JSON.parse(fs.readFileSync(latest, "utf8"));

console.log("=== USERS IN FIRESTORE ===");
data.collections.users.forEach(u => {
  console.log(`- UID: ${u.id} | Email: ${u.email} | Username: ${u.username} | Name: ${u.name || u.fullName} | Role: ${u.role} | Status: ${u.status || u.accountStatus}`);
});

console.log("\n=== SUBJECT ASSIGNMENTS IN FIRESTORE ===");
data.collections.subjectAssignments.forEach(a => {
  console.log(`- Assignment ID: ${a.id} | SubjectId: ${a.subjectId} | Code: ${a.subjectCode} | FacultyId: ${a.facultyId} | SY: ${a.schoolYearId} (${a.schoolYearName})`);
});

console.log("\n=== CLASS LIST IMPORTS ===");
data.collections.classListImports.forEach(c => {
  console.log(`- Import ID: ${c.id} | Subject: ${c.subjectCode} | Students: ${c.studentsCount || c.studentCount || c.students?.length}`);
});

console.log("\n=== SCHOOL YEARS ===");
console.log(data.collections.schoolYears);

console.log("\n=== SUBJECTS ===");
data.collections.subjects.forEach(s => {
  console.log(`- Subject ID: ${s.id} | Code: ${s.code} | Name: ${s.name} | InstructorId: ${s.instructorId}`);
});
