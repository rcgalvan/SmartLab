import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const isDryRun = process.argv.includes("--dry-run");

async function run() {
  console.log(`=======================================================`);
  console.log(`SMARTLAB TOPICS & ASSIGNMENTS MIGRATION (${isDryRun ? "DRY RUN MODE" : "APPLY MODE"})`);
  console.log(`=======================================================\n`);

  const cred = await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");
  const instructorUid = cred.user.uid;
  console.log(`Authenticated as instructor@smartlab.edu (UID: ${instructorUid})`);

  // Fetch all subjects, topics, and manuals
  const [subjectsSnap, topicsSnap, manualsSnap] = await Promise.all([
    getDocs(collection(db, "subjects")),
    getDocs(collection(db, "topics")),
    getDocs(collection(db, "manuals"))
  ]);

  const subjects = [];
  subjectsSnap.forEach(d => {
    subjects.push({ docId: d.id, ...d.data() });
  });

  console.log(`Loaded ${subjects.length} subjects, ${topicsSnap.size} topics, ${manualsSnap.size} manuals.\n`);

  // Map subjects for robust lookup
  // 101: INTE1015
  // 102: INTE1019
  // 103: INTE1051
  // 104: ENGR1037
  // 105: IT1919
  // 106: INTE1027
  // 107: INTE1049
  // 108: INTE1060
  function resolveTargetSubjectId(title, currentSubjectId) {
    const t = String(title || "").toUpperCase();
    if (t.includes("INTE1019") || t.includes("WEB SYSTEM")) return "102";
    if (t.includes("INTE1015") || (t.includes("COMPUTER") && t.includes("ARCHITECTURE"))) return "101";
    if (t.includes("INTE1027") || t.includes("PROGRAMMING LANGUAGES")) return "106";
    if (t.includes("BSIT SYLLABUS IT ELECTIVE 4") || t.includes("ENGR1037") || t.includes("ROBOTICS & AUTOMATION")) return "104";
    if (t.includes("INTE1049") || t.includes("ROBOTICS FOUNDATIONS")) return "107";
    if (t.includes("IT1919") || t.includes("ROBOT DYNAMICS")) return "105";
    if (t.includes("ENGR3057") || t.includes("INTE1051") || t.includes("ROBOT PROGRAM AND ASSEMBLY")) return "103";
    if (t.includes("SOFTWARE ENGINEERING") || t.includes("INTE1060")) return "108";
    
    // Check if currentSubjectId is already a valid subject ID
    const existing = subjects.find(s => String(s.id) === String(currentSubjectId) || String(s.docId) === String(currentSubjectId));
    if (existing) return String(existing.id || existing.docId);

    return null; // Ambiguous, skip
  }

  // 1. TOPICS REPORT & MIGRATION
  console.log(`--- [1/3] TOPICS MIGRATION REPORT ---`);
  let topicsUpdated = 0;
  for (const d of topicsSnap.docs) {
    const data = d.data();
    const targetSubjectId = resolveTargetSubjectId(data.title, data.subjectId);
    
    const updates = {};
    if (!data.id) updates.id = d.id;
    if (data.instructorId !== instructorUid) updates.instructorId = instructorUid;
    if (data.instructorUid !== instructorUid) updates.instructorUid = instructorUid;
    if (!data.schoolYear) updates.schoolYear = "2026-2027";
    if (!data.semester) updates.semester = "1st";
    if (targetSubjectId && String(data.subjectId) !== String(targetSubjectId)) {
      updates.subjectId = targetSubjectId;
    }

    const needsUpdate = Object.keys(updates).length > 0;
    if (needsUpdate) {
      topicsUpdated++;
      console.log(`Topic "${data.title}" (ID: ${d.id}):`);
      console.log(`  Current: subjectId=${data.subjectId}, instructorId=${data.instructorId}, status=${data.status}`);
      console.log(`  Proposed Updates:`, updates);

      if (!isDryRun) {
        await updateDoc(doc(db, "topics", d.id), updates);
        console.log(`  -> APPLIED.`);
      }
    } else {
      console.log(`Topic "${data.title}" (ID: ${d.id}): Already up-to-date.`);
    }
  }
  console.log(`Topics needing updates: ${topicsUpdated} / ${topicsSnap.size}\n`);

  // 2. SUBJECTS REPORT & MIGRATION
  console.log(`--- [2/3] SUBJECTS ASSIGNMENT REPORT ---`);
  let subjectsUpdated = 0;
  for (const d of subjectsSnap.docs) {
    const data = d.data();
    const updates = {};
    if (data.instructorId !== instructorUid) updates.instructorId = instructorUid;
    if (!data.instructorName) updates.instructorName = "Instructor";

    if (Object.keys(updates).length > 0) {
      subjectsUpdated++;
      console.log(`Subject "${data.code || data.courseCode}" (${data.name || data.title}): Proposed Updates:`, updates);
      if (!isDryRun) {
        await updateDoc(doc(db, "subjects", d.id), updates);
        console.log(`  -> APPLIED.`);
      }
    } else {
      console.log(`Subject "${data.code || data.courseCode}": Already assigned to instructor.`);
    }
  }
  console.log(`Subjects needing updates: ${subjectsUpdated} / ${subjectsSnap.size}\n`);

  // 3. MANUALS REPORT & MIGRATION
  console.log(`--- [3/3] MANUALS ASSIGNMENT REPORT ---`);
  let manualsUpdated = 0;
  for (const d of manualsSnap.docs) {
    const data = d.data();
    const updates = {};
    if (data.instructorId !== instructorUid) updates.instructorId = instructorUid;
    if (data.instructorUid !== instructorUid) updates.instructorUid = instructorUid;

    if (Object.keys(updates).length > 0) {
      manualsUpdated++;
      console.log(`Manual ID "${d.id}" (Course: ${data.courseCode || "N/A"}): Proposed Updates:`, updates);
      if (!isDryRun) {
        await updateDoc(doc(db, "manuals", d.id), updates);
        console.log(`  -> APPLIED.`);
      }
    } else {
      console.log(`Manual ID "${d.id}": Already assigned to instructor.`);
    }
  }
  console.log(`Manuals needing updates: ${manualsUpdated} / ${manualsSnap.size}\n`);

  console.log(`=======================================================`);
  console.log(`MIGRATION ${isDryRun ? "DRY RUN COMPLETE (NO CHANGES MADE)" : "SUCCESSFULLY APPLIED"}`);
  console.log(`=======================================================`);
}

run().catch(console.error);
