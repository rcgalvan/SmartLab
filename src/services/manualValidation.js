/**
 * SmartLab AI & Manual Content Quality Validator
 * Validates laboratory manuals against subject/topic alignment, required sections
 * (Pre-Lab, In-Lab step-by-step instructions, Post-Lab), and completeness before save/publish.
 */

export function validateLabManualQuality(manual, context = {}) {
  const errors = [];
  const warnings = [];

  if (!manual || typeof manual !== "object") {
    return {
      valid: false,
      errors: ["Laboratory manual data is empty or malformed."],
      warnings: [],
      checkedAt: new Date().toISOString(),
    };
  }

  const expectedCode = String(context.courseCode || manual.courseCode || "").trim().toUpperCase();
  const actualCode = String(manual.courseCode || expectedCode).trim().toUpperCase();
  if (expectedCode && actualCode && expectedCode !== actualCode) {
    errors.push(`Subject mismatch: expected ${expectedCode}, but manual is tagged ${actualCode}.`);
  }

  const title = String(manual.title || manual.labFocus || context.topicTitle || "").trim();
  if (!title) {
    errors.push("Laboratory manual title / lab focus is missing.");
  }

  const preLab = Array.isArray(manual.preLab) ? manual.preLab : [];
  const inLab = Array.isArray(manual.inLab) ? manual.inLab : [];
  const postLab = Array.isArray(manual.postLab) ? manual.postLab : [];

  if (preLab.length === 0) {
    errors.push("Pre-Lab section is missing. At least 1 Pre-Lab question/activity is required.");
  } else {
    const incompletePre = preLab.filter((q) => !String(q?.question || q?.text || "").trim());
    if (incompletePre.length > 0) {
      errors.push(`${incompletePre.length} Pre-Lab item(s) have empty question text.`);
    }
  }

  if (inLab.length === 0) {
    errors.push("In-Lab procedures section is missing. At least 1 step-by-step instruction is required.");
  } else {
    const incompleteIn = inLab.filter((step) => !String(step?.task || step?.instruction || step?.text || "").trim());
    if (incompleteIn.length > 0) {
      errors.push(`${incompleteIn.length} In-Lab step(s) have empty instructions.`);
    }
  }

  if (postLab.length === 0) {
    errors.push("Post-Lab section is missing. At least 1 Post-Lab assessment/reflection is required.");
  } else {
    const incompletePost = postLab.filter((q) => !String(q?.question || q?.text || "").trim());
    if (incompletePost.length > 0) {
      errors.push(`${incompletePost.length} Post-Lab item(s) have empty question text.`);
    }
  }

  if (!String(manual.labFocus || "").trim()) {
    warnings.push("Lab Focus summary is blank; consider adding a brief objective statement.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    counts: {
      preLab: preLab.length,
      inLab: inLab.length,
      postLab: postLab.length,
    },
    checkedAt: new Date().toISOString(),
  };
}
