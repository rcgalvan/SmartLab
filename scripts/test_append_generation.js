// Test append and non-duplication behavior
async function testAppend() {
  console.log("Testing Re-generation with existing questions (Non-duplication / Append rule)...");

  const existingQuestions = {
    preLab: ["Which type of memory is faster but more expensive?", "What is the primary function of cache memory?"],
    inLab: ["Set up the memory simulation software and load the memory hierarchy model."],
    postLab: ["Compare the performance implications of using cache memory versus traditional RAM."]
  };

  const payload = {
    subject: { code: "INTE1015", name: "Computer Systems Architecture" },
    topic: { title: "Memory" },
    description: "Memory Hierarchy, Semiconductor Memory, Cache and RAM/ROM operations",
    week: "8-9",
    assessmentTask: "04 Laboratory Exercise 1",
    existingQuestions,
    pointsDistribution: { preLab: 20, inLab: 50, postLab: 30 }
  };

  const res = await fetch("http://localhost:5173/api/generate-syllabus-lab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  console.log("HTTP Status:", res.status);
  const data = await res.json();

  const newPreLab = data.preLab || [];
  const newInLab = data.inLab || [];
  const newPostLab = data.postLab || [];

  console.log("Generated Pre-Lab Questions:", newPreLab.map(q => q.question));
  console.log("Generated In-Lab Tasks:", newInLab.map(q => q.task || q.question));
  console.log("Generated Post-Lab Questions:", newPostLab.map(q => q.question));

  // Verify that none of the existing questions are repeated
  const allExisting = [
    ...existingQuestions.preLab,
    ...existingQuestions.inLab,
    ...existingQuestions.postLab
  ].map(s => s.toLowerCase());

  const allGenerated = [
    ...newPreLab.map(q => q.question),
    ...newInLab.map(q => q.task || q.question),
    ...newPostLab.map(q => q.question)
  ].map(s => s.toLowerCase());

  const duplicates = allGenerated.filter(g => allExisting.includes(g));
  if (duplicates.length === 0) {
    console.log("✅ SUCCESS: No duplicates found! New distinct questions generated.");
  } else {
    console.warn("⚠️ Duplicates found:", duplicates);
  }
}

testAppend().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
