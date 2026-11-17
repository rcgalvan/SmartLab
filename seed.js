import { createRequire } from "module";
const require = createRequire(import.meta.url);

const { initializeApp } = require("firebase/app");
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } = require("firebase/auth");
const { getFirestore, doc, getDoc, setDoc } = require("firebase/firestore");

import { COURSES_DATA } from "./src/constants/courseSyllabusData.js";
import { generateAlignedManualForBlock } from "./src/services/manualTemplateGenerator.js";

const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7",
  measurementId: "G-S02G4XQVZC"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const accounts = [
  { name: "Super Admin", email: "superadmin@smartlab.edu", password: "Super@123", role: "super_admin" },
  { name: "Admin", email: "admin@smartlab.edu", password: "Admin@123", role: "admin" },
  { name: "Instructor", email: "instructor@smartlab.edu", password: "Admin@123", role: "instructor" },
  { name: "Student", email: "student@smartlab.edu", password: "Student@123", role: "student", studentId: "2021-00001" },
];

async function seedUsers() {
  console.log("=== Seeding User Accounts ===");
  for (const acc of accounts) {
    let uid;
    try {
      console.log(`Creating auth user ${acc.email}...`);
      const cred = await createUserWithEmailAndPassword(auth, acc.email, acc.password);
      uid = cred.user.uid;
      console.log(`Created uid: ${uid}`);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') {
        console.log(`User ${acc.email} already exists. Signing in to get uid...`);
        try {
          const cred = await signInWithEmailAndPassword(auth, acc.email, acc.password);
          uid = cred.user.uid;
        } catch (e2) {
          console.error("Failed to sign in to existing account", e2);
          continue;
        }
      } else {
        console.error("Error creating user", acc.email, e);
        continue;
      }
    }

    try {
      const profile = {
        name: acc.name,
        email: acc.email,
        role: acc.role,
        status: "active",
        createdAt: new Date().toISOString()
      };
      if (acc.studentId) profile.studentId = acc.studentId;

      await setDoc(doc(db, "users", uid), profile, { merge: true });
      console.log(`Profile saved for ${acc.email}`);
    } catch (e) {
      console.error("Error saving profile", acc.email, e);
    }
  }
}

async function seedCoursesAndWeekBlocks() {
  console.log("\n=== Seeding Courses and Week-Blocks (Idempotent) ===");

  for (const course of COURSES_DATA) {
    console.log(`\nProcessing Course [${course.code}] ${course.title}...`);

    // 1. Seed courses/{code}
    const courseRef = doc(db, "courses", course.code);
    await setDoc(
      courseRef,
      {
        code: course.code,
        title: course.title,
        units: course.units,
        prerequisite: course.prerequisite,
        description: course.description || "",
      },
      { merge: true }
    );
    console.log(`  ✓ courses/${course.code} saved.`);

    // Special source syllabus notes requested in prompt:
    if (course.code === "INTE1027") {
      // TODO: INTE1027 IT Elective 3 - Programming Languages: Weeks 11-18 pending source syllabus completion
    }
    if (course.code === "IT1919") {
      // TODO: IT1919 Robot Dynamics Fundamentals: Weeks 15-18 pending source syllabus completion
    }

    // 2. Seed weekBlocks and labManual for this course
    for (const block of course.weekBlocks) {
      const blockRef = doc(db, "courses", course.code, "weekBlocks", block.blockId);
      await setDoc(
        blockRef,
        {
          order: block.order,
          weekLabel: block.weekLabel,
          weekStart: block.weekStart,
          weekEnd: block.weekEnd,
          topic: block.topic,
          subtopics: block.subtopics,
          cos: block.cos,
          lecHours: block.lecHours,
          labHours: block.labHours,
          assessmentTasks: block.assessmentTasks,
        },
        { merge: true }
      );
      console.log(`    ✓ weekBlocks/${block.blockId} saved (${block.weekLabel} - ${block.topic})`);

      // 3. Seed labManual/main idempotently
      // CRITICAL RULE: Never overwrite an existing labManual that is draft or published.
      const manualRef = doc(db, "courses", course.code, "weekBlocks", block.blockId, "labManual", "main");
      try {
        const manualSnap = await getDoc(manualRef);
        if (manualSnap.exists()) {
          const currentData = manualSnap.data();
          if (currentData.status === "draft" || currentData.status === "published") {
            console.log(`      ➜ Skipping existing ${currentData.status} labManual for ${course.code}/${block.blockId}`);
            continue;
          }
        }

        // Determine initial status for uncreated/empty manuals:
        // Set w01-02 for INTE1015 and INTE1049 to "published" so students can immediately interact
        let initialStatus = "empty";
        if (block.blockId === "w01-02" && (course.code === "INTE1015" || course.code === "INTE1049")) {
          initialStatus = "published";
        } else if (block.blockId === "w01-02" || block.blockId === "w01-03") {
          initialStatus = "draft";
        }

        let manualData;
        if (initialStatus === "empty") {
          manualData = {
            labFocus: block.labFocus || "",
            preLab: [],
            inLab: [],
            postLab: [],
            status: "empty",
            updatedAt: new Date().toISOString(),
            uniquenessFlag: false,
          };
        } else {
          manualData = generateAlignedManualForBlock(course, block, {
            status: initialStatus,
            uniquenessFlag: false,
          });
        }

        await setDoc(manualRef, manualData, { merge: true });
        console.log(`      ✓ labManual/main initialized with status="${initialStatus}"`);
      } catch (manualErr) {
        console.error(`      ✗ Error saving labManual for ${course.code}/${block.blockId}:`, manualErr.message);
      }
    }
  }
}

async function main() {
  try {
    await seedUsers();
    await seedCoursesAndWeekBlocks();
    console.log("\n✅ All SmartLab seeding completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed with error:", err);
    process.exit(1);
  }
}

main();
