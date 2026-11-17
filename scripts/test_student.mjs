import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";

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

async function testStudentReads() {
  const cred = await signInWithEmailAndPassword(auth, "student@smartlab.edu", "Student@123");
  console.log("Logged in as student UID:", cred.user.uid);

  try {
    const subjectsSnap = await getDocs(collection(db, "subjects"));
    console.log("Subjects read SUCCESS! Count =", subjectsSnap.size);
  } catch (e) {
    console.error("Subjects read FAILED:", e.code, e.message);
  }

  try {
    const topicsSnap = await getDocs(query(collection(db, "topics"), where("status", "==", "published")));
    console.log("Topics read SUCCESS! Count =", topicsSnap.size);
  } catch (e) {
    console.error("Topics read FAILED:", e.code, e.message);
  }

  try {
    const enrollSnap = await getDocs(query(collection(db, "enrollments"), where("studentId", "==", cred.user.uid)));
    console.log("Enrollments read SUCCESS! Count =", enrollSnap.size);
    enrollSnap.forEach(d => console.log("Enrollment:", d.id, d.data()));
  } catch (e) {
    console.error("Enrollments read FAILED:", e.code, e.message);
  }

  try {
    const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "instructor")));
    console.log("Instructors read SUCCESS! Count =", usersSnap.size);
  } catch (e) {
    console.error("Instructors read FAILED:", e.code, e.message);
  }

  process.exit(0);
}

testStudentReads().catch(console.error);

