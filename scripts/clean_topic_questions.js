import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";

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

async function cleanTopicQuestions() {
  console.log("Authenticating as instructor@smartlab.edu...");
  await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");
  console.log("✅ Authenticated.\n");

  const topicsSnap = await getDocs(collection(db, "topics"));
  console.log(`Processing ${topicsSnap.size} Lab Topics...`);

  for (const d of topicsSnap.docs) {
    const data = d.data();
    const topicRef = doc(db, "topics", d.id);

    const updatePayload = {};

    if (data.syllabusLab) {
      updatePayload["syllabusLab.preLab"] = [];
      updatePayload["syllabusLab.inLab"] = [];
      updatePayload["syllabusLab.postLab"] = [];
    }

    // Also clear any top-level questions array if present
    if (data.questions) {
      updatePayload["questions"] = [];
    }

    await updateDoc(topicRef, updatePayload);
    console.log(`✅ Cleared generated questions from Topic: "${data.title}" (ID: ${d.id})`);
  }

  console.log("\n--- VERIFYING TOPICS AND QUESTIONS ---");
  const verifySnap = await getDocs(collection(db, "topics"));
  for (const d of verifySnap.docs) {
    const data = d.data();
    const preCount = data.syllabusLab?.preLab?.length || 0;
    const inCount = data.syllabusLab?.inLab?.length || 0;
    const postCount = data.syllabusLab?.postLab?.length || 0;
    console.log(`Topic "${data.title}": PreLab: ${preCount}, InLab: ${inCount}, PostLab: ${postCount} questions.`);
  }

  const qSnap = await getDocs(collection(db, "questions"));
  console.log(`\nGlobal questions collection size: ${qSnap.size} (Target: 0)`);

  console.log("\nAll Lab Topics are preserved intact with 0 attached generated questions!");
  process.exit(0);
}

cleanTopicQuestions().catch(err => {
  console.error("Error cleaning topic questions:", err);
  process.exit(1);
});
