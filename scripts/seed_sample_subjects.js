import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs, doc, setDoc } from "firebase/firestore";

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

async function seedSubjects() {
  const cred = await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");
  const instructorUid = cred.user.uid;

  const subjects = [
    {
      id: 101,
      code: "IT Elective 1",
      name: "IT Service Management (IT2312)",
      description: "Service value chains, ITIL framework, DevOps, and service governance.",
      instructorId: instructorUid,
      accessCode: "ITE1-2312"
    },
    {
      id: 102,
      code: "IT Elective 2",
      name: "Computer Graphics & Geometric Transformations (IT2202)",
      description: "2D and 3D geometric transformations, matrix operations, and frustum projections.",
      instructorId: instructorUid,
      accessCode: "ITE2-2202"
    },
    {
      id: 103,
      code: "IT Elective 3",
      name: "Advanced Web & Systems Development",
      description: "Modern web architectures, enterprise application development, and systems integration.",
      instructorId: instructorUid,
      accessCode: "ITE3-3303"
    },
    {
      id: 104,
      code: "IT Elective 4",
      name: "Cloud Infrastructure & Systems Integration",
      description: "Cloud computing environments, containerization, microservices, and system orchestration.",
      instructorId: instructorUid,
      accessCode: "ITE4-4404"
    }
  ];

  for (const s of subjects) {
    await setDoc(doc(db, "subjects", String(s.id)), s);
    console.log("✅ Seeded subject:", s.code);
  }

  // Get student UID
  try {
    const sCred = await signInWithEmailAndPassword(auth, "student@smartlab.edu", "Student@123");
    const studentUid = sCred.user.uid;
    // Enroll student in IT Elective 1 and IT Elective 2
    for (const s of subjects) {
      await setDoc(doc(db, "enrollments", `${studentUid}_${s.id}`), {
        studentId: studentUid,
        subjectId: s.id
      });
      console.log(`✅ Enrolled student in ${s.code}`);
    }
  } catch (err) {
    console.warn("Student enrollment notice:", err.message);
  }

  process.exit(0);
}

seedSubjects().catch(console.error);
