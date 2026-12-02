import fs from "fs";

const TARGET_FILES = [
  "src/components/admin/AddSubjectModal.jsx",
  "src/components/admin/SchoolYearManagerModal.jsx",
  "src/components/InstructorManuals.jsx",
  "src/components/StudentManualsView.jsx",
  "src/components/SyllabusReviewModal.jsx",
  "src/components/manual/InstructorManualEditor.jsx",
  "src/components/manual/StudentManualDocument.jsx",
  "src/pages/LandingPage.jsx",
  "src/pages/auth/LoginPage.jsx",
  "src/pages/admin/AdminInstructors.jsx",
  "src/pages/admin/AdminTopics.jsx",
  "src/pages/superAdmin/SuperAdminAccounts.jsx",
  "src/pages/superAdmin/SuperAdminDashboard.jsx",
  "src/pages/instructor/GenerateQuestions.jsx",
  "src/pages/instructor/ImportClassList.jsx",
  "src/pages/instructor/InstructorDashboard.jsx",
  "src/pages/instructor/InstructorSubjects.jsx",
  "src/pages/instructor/InstructorSubmissions.jsx",
  "src/pages/instructor/InstructorTopics.jsx",
  "src/pages/instructor/ViewSubmission.jsx",
  "src/pages/student/LabActivity.jsx",
  "src/pages/student/StudentActivities.jsx",
  "src/pages/student/StudentDashboard.jsx",
];

const CLEANUPS = [
  [/📌\s*/g, ""],
  [/📎\s*/g, ""],
  [/💡\s*/g, ""],
  [/📁\s*/g, ""],
  [/🛠️\s*/g, ""],
  [/🛠\s*/g, ""],
  [/🔐\s*/g, ""],
  [/🛑\s*/g, ""],
  [/📦\s*/g, ""],
  [/📸\s*/g, ""],
  [/🎬\s*/g, ""],
  [/🏛️\s*/g, ""],
  [/🏛\s*/g, ""],
  [/🏫\s*/g, ""],
  [/🎧\s*/g, ""],
  [/📍\s*/g, ""],
  [/✉️\s*/g, ""],
  [/✉\s*/g, ""],
  [/📞\s*/g, ""],
  [/🕒\s*/g, ""],
  [/🤖\s*/g, ""],
  [/📥\s*/g, ""],
  [/👋\s*/g, ""],
  [/🔬\s*/g, ""],
  [/📜\s*/g, ""],
  [/🔑\s*/g, ""],
  [/🎉\s*/g, ""],
  [/✅\s*/g, ""],
  [/❌\s*/g, ""],
  [/👨‍🏫\s*/g, ""],
  [/📋\s*/g, ""],
  [/📚\s*/g, ""],
  [/📑\s*/g, ""],
  [/📊\s*/g, ""],
  [/🏠\s*/g, ""],
  [/🚪\s*/g, ""],
  [/★\s*/g, ""],
  [/✕/g, "×"],
  [/✓\s*/g, ""],
];

for (const filePath of TARGET_FILES) {
  if (!fs.existsSync(filePath)) continue;
  let content = fs.readFileSync(filePath, "utf8");
  const orig = content;
  for (const [rx, rep] of CLEANUPS) {
    content = content.replace(rx, rep);
  }
  if (content !== orig) {
    fs.writeFileSync(filePath, content, "utf8");
    console.log("Cleaned:", filePath);
  }
}
