/**
 * SmartLab Secure AI Client
 * All OpenAI operations are routed through the secure server-side backend (/api/generate-manual).
 * API keys and secrets are NEVER exposed in frontend code, browser requests, or VITE_ variables.
 */

/**
 * Calls the secure backend to generate a structured laboratory manual
 * @param {Object} params
 * @param {string} params.subject - Subject (e.g. "IT Elective 1", "IT Elective 2", etc.)
 * @param {string} params.topic - Activity / topic title
 * @param {string} [params.objectives] - Learning objectives
 * @param {string} [params.outcomes] - Learning outcomes
 * @param {string} [params.instructions] - Special instructions
 * @param {string} [params.manualSourceText] - Optional extracted/pasted reference text
 * @param {File} [params.file] - Optional PDF/DOCX/TXT file
 * @returns {Promise<Object>} - { success: true, manual: Object, metadata: Object }
 */
export async function generateLabManual(params) {
  const formData = new FormData();
  formData.append("subject", params.subject || "");
  formData.append("topic", params.topic || "");
  if (params.objectives) formData.append("objectives", params.objectives);
  if (params.outcomes) formData.append("outcomes", params.outcomes);
  if (params.instructions) formData.append("instructions", params.instructions);
  if (params.manualSourceText) formData.append("manualSourceText", params.manualSourceText);
  if (params.file) formData.append("file", params.file);

  const response = await fetch("/api/generate-manual", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Generation failed with status ${response.status}`);
  }
  return data;
}

/**
 * Calls the secure backend to generate syllabus-aligned laboratory exercises
 * (Pre-Lab, In-Lab, Post-Lab, Header, LabMeta, Rubric) following STI WNU BSIT standards.
 * @param {Object} params
 * @returns {Promise<Object>}
 */
export async function generateSyllabusLab(params) {
  const response = await fetch("/api/generate-syllabus-lab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Generation failed with status ${response.status}`);
  }
  return data;
}

/**
 * Calls the secure backend to generate an official syllabus week-block laboratory manual
 * with topic-specific labFocus, scaled activities, multi-week parts, subtopic coverage,
 * and automated uniqueness verification.
 * @param {Object} params
 * @returns {Promise<Object>}
 */
export async function generateWeekBlockManual(params) {
  const response = await fetch("/api/generate-week-block-manual", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Generation failed with status ${response.status}`);
  }
  return data;
}

/**
 * Checks server backend health and configuration
 */
export async function checkBackendHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return { online: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    return { online: true, ...json };
  } catch (err) {
    return { online: false, error: err.message };
  }
}
