// Using native Node fetch

async function testGeneration() {
  console.log("Testing POST http://localhost:5173/api/generate-syllabus-lab (via Vite proxy)...");

  const payload = {
    subject: { code: "INTE1015", name: "Computer Systems Architecture" },
    topic: { title: "Memory" },
    description: "Memory Hierarchy, Semiconductor Memory, Cache and RAM/ROM operations",
    week: "8-9",
    assessmentTask: "04 Laboratory Exercise 1",
    pointsDistribution: { preLab: 20, inLab: 50, postLab: 30 }
  };

  const res = await fetch("http://localhost:5173/api/generate-syllabus-lab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  console.log("HTTP Status:", res.status);
  const data = await res.json();
  console.log("\n--- HEADER ---");
  console.log(JSON.stringify(data.header, null, 2));

  console.log("\n--- LAB META ---");
  console.log(JSON.stringify(data.labMeta, null, 2));

  console.log("\n--- PRE-LAB (Count: " + (data.preLab ? data.preLab.length : 0) + ") ---");
  console.log(JSON.stringify(data.preLab, null, 2));

  console.log("\n--- IN-LAB (Count: " + (data.inLab ? data.inLab.length : 0) + ") ---");
  console.log(JSON.stringify(data.inLab, null, 2));

  console.log("\n--- POST-LAB (Count: " + (data.postLab ? data.postLab.length : 0) + ") ---");
  console.log(JSON.stringify(data.postLab, null, 2));

  console.log("\n--- RUBRIC ---");
  console.log(JSON.stringify(data.rubric, null, 2));

  // Check requirements
  const prePts = (data.preLab || []).reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  const inPts = (data.inLab || []).reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  const postPts = (data.postLab || []).reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  console.log(`\nPOINTS CHECK: Pre-Lab: ${prePts} (target 20), In-Lab: ${inPts} (target 50), Post-Lab: ${postPts} (target 30)`);
}

testGeneration().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
