import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";
import { PREPARSED_SYLLABI } from "../src/constants/preparsedSyllabi.js";

const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const INSTRUCTOR_ID = "NClSUyF3nVhX0vydo0c2yxL8LwE3";
const INSTRUCTOR_NAME = "Instructor";
const SY_ID = "sy_2026_2027";
const SEMESTER = "1st Semester";

async function run() {
  console.log("Signing in as admin@smartlab.edu...");
  await signInWithEmailAndPassword(auth, "admin@smartlab.edu", "Admin@123");

  const engr = PREPARSED_SYLLABI["ENGR1037"];
  if (!engr) throw new Error("ENGR1037 not found in PREPARSED_SYLLABI");

  const now = new Date().toISOString();
  const confirmedSyllabus = {
    ...engr,
    course: {
      ...engr.course,
      code: "INTE1040",
      sourceCode: "ENGR1037",
      title: "IT Elective 4",
    },
    fileName: "ENGR1037-IT-ELECTIVE-4.pdf",
    confirmedAt: now,
    confirmedBy: INSTRUCTOR_NAME,
    version: 1,
  };

  // 1. Update subjects/INTE1040 (assign BSIT 4-A to instructor@smartlab.edu, attach confirmedSyllabus)
  const subRef = doc(db, "subjects", "INTE1040");
  const subSnap = await getDoc(subRef);
  const existing = subSnap.exists() ? subSnap.data() : {};
  const existingSections = Array.isArray(existing.sections) ? existing.sections : [];
  const updatedSections = existingSections.map((sec) =>
    sec.letter === "A" || sec.name === "BSIT 4-A"
      ? { ...sec, facultyId: INSTRUCTOR_ID, facultyName: INSTRUCTOR_NAME }
      : sec
  );

  await setDoc(
    subRef,
    {
      instructorId: INSTRUCTOR_ID,
      instructorName: INSTRUCTOR_NAME,
      description: engr.course.description,
      prerequisite: engr.course.prerequisite || "None",
      units: engr.course.units || "3 Units (2 lec, 3 lab)",
      lecUnits: 2,
      labUnits: 3,
      totalUnits: 3,
      sections: updatedSections,
      confirmedSyllabus,
      syllabusFileName: "ENGR1037-IT-ELECTIVE-4.pdf",
      updatedAt: now,
    },
    { merge: true }
  );
  console.log("Updated subjects/INTE1040 with instructor & confirmedSyllabus.");

  // 2. Create deterministic subjectAssignment for BSIT 4-A
  const asgnId = `asgn_INTE1040_${SY_ID}_1st_Semester_BSIT_4-A`;
  await setDoc(
    doc(db, "subjectAssignments", asgnId),
    {
      id: asgnId,
      subjectId: "INTE1040",
      subjectCode: "INTE1040",
      subjectTitle: "IT Elective 4",
      schoolYearId: SY_ID,
      semester: SEMESTER,
      section: "BSIT 4-A",
      sectionId: "INTE1040_A",
      facultyId: INSTRUCTOR_ID,
      facultyName: INSTRUCTOR_NAME,
      assignedAt: now,
      assignedBy: INSTRUCTOR_NAME,
    },
    { merge: true }
  );
  console.log("Created/updated assignment:", asgnId);

  // 3. Push course metadata and all 9 week-blocks (Weeks 1–17) to courses/INTE1040 and courses/ENGR1037
  for (const cid of ["INTE1040", "ENGR1037"]) {
    await setDoc(
      doc(db, "courses", cid),
      {
        id: cid,
        code: cid,
        courseCode: cid,
        title: "IT Elective 4",
        name: "IT Elective 4",
        description: engr.course.description,
        prerequisite: engr.course.prerequisite || "None",
        units: engr.course.units || "3 Units",
        instructorId: INSTRUCTOR_ID,
        instructorName: INSTRUCTOR_NAME,
        schoolYearId: SY_ID,
        semester: SEMESTER,
        confirmedSyllabus,
        updatedAt: now,
      },
      { merge: true }
    );

    for (let i = 0; i < engr.weekBlocks.length; i++) {
      const wb = engr.weekBlocks[i];
      const bid = wb.blockId || wb.id;
      await setDoc(
        doc(db, "courses", cid, "weekBlocks", bid),
        {
          ...wb,
          blockId: bid,
          weekLabel: wb.weekLabel || wb.weeksLabel || bid,
          courseId: cid,
          courseCode: cid,
          order: i + 1,
          updatedAt: now,
        },
        { merge: true }
      );
    }
    console.log(`Pushed ${engr.weekBlocks.length} weekBlocks to courses/${cid}/weekBlocks.`);
  }

  console.log("\nDone! Total instructional week-blocks:", engr.weekBlocks.length, "(covering Weeks 1–17 + 4 exam weeks).");
  process.exit(0);
}

run().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
