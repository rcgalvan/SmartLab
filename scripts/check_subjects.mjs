import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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

async function checkSubjects() {
  await signInWithEmailAndPassword(auth, "superadmin.official@smartlab.edu", "Super@123");
  const snap = await getDocs(collection(db, "subjects"));
  console.log(`Firestore has ${snap.size} documents in 'subjects' collection.`);
  snap.forEach(d => {
    console.log(`- ID: ${d.id} | Code: ${d.data().code} | Name: ${d.data().name} | AccessCode: ${d.data().accessCode}`);
  });
  
  const enrollSnap = await getDocs(collection(db, "enrollments"));
  console.log(`\nFirestore has ${enrollSnap.size} documents in 'enrollments' collection.`);
  enrollSnap.forEach(d => {
    console.log(`- ID: ${d.id} | studentId: ${d.data().studentId} | subjectId: ${d.data().subjectId}`);
  });
  process.exit(0);
}

checkSubjects().catch(console.error);

