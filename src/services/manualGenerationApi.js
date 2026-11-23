/**
 * SmartLab AI Manual Generation API Client
 * Modular API client layer for topic-locked, two-step generation and validation.
 * No hardcoded API keys. All calls are routed through the secure server-side backend.
 */
import { parseSafeJsonResponse } from "../agent";

const API_BASE = (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL)
  ? String(import.meta.env.VITE_API_URL).replace(/\/$/, "")
  : "";

async function fetchWithTimeout(url, options = {}, timeoutMs = 120000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (err) {
    if (err.name === "AbortError" || controller.signal?.aborted) {
      throw new Error("Generation request timed out. The server is taking longer than expected. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Step A: Generates the structured outline strictly locked to the Topic Contract.
 * @param {Object} params
 * @returns {Promise<{ success: boolean, outline: Object, topicContract: Object }>}
 */
export async function generateManualOutline(params) {
  const { topicContract, userNotes = '', file = null, manualSourceText = '' } = params;

  if (!topicContract || !topicContract.topicTitle) {
    throw new Error('Topic Contract is required with a valid topic title.');
  }

  const fd = new FormData();
  fd.append('subjectCode', topicContract.subjectCode || '');
  fd.append('subjectName', topicContract.subjectName || '');
  fd.append('topicTitle', topicContract.topicTitle || '');
  fd.append('courseLevel', topicContract.courseLevel || 'Undergraduate (BSIT)');
  fd.append('learningObjectives', JSON.stringify(topicContract.learningObjectives || []));
  fd.append('courseOutcomes', JSON.stringify(topicContract.courseOutcomes || []));
  fd.append('prerequisites', topicContract.prerequisites || '');
  fd.append('subtopics', JSON.stringify(topicContract.subtopics || []));
  fd.append('allowedScope', topicContract.allowedScope || '');
  fd.append('userNotes', userNotes || '');
  fd.append('manualSourceText', manualSourceText || '');

  if (file) {
    fd.append('file', file);
  }

  const res = await fetchWithTimeout(`${API_BASE}/api/manual/generate-outline`, {
    method: 'POST',
    body: fd,
  }, 120000);

  return parseSafeJsonResponse(res, "generateManualOutline");
}

/**
 * Step B: Generates the complete laboratory manual from the approved outline.
 * Automatically runs the academic validation pass and auto-heals failing sections.
 * @param {Object} params
 * @returns {Promise<{ success: boolean, manual: Object, validation: Object, repairAttempts: number }>}
 */
export async function generateFullManualFromApprovedOutline(params) {
  const { topicContract, approvedOutline, file = null, manualSourceText = '' } = params;

  if (!topicContract || !approvedOutline) {
    throw new Error('Both Topic Contract and Approved Outline are required for full manual generation.');
  }

  const fd = new FormData();
  fd.append('topicContract', JSON.stringify(topicContract));
  fd.append('approvedOutline', JSON.stringify(approvedOutline));
  fd.append('manualSourceText', manualSourceText || '');

  if (file) {
    fd.append('file', file);
  }

  const res = await fetchWithTimeout(`${API_BASE}/api/manual/generate-full`, {
    method: 'POST',
    body: fd,
  }, 120000);

  return parseSafeJsonResponse(res, "generateFullManualFromApprovedOutline");
}

/**
 * Runs a standalone validation pass for any manual against its topic contract.
 * @param {Object} params
 * @returns {Promise<{ success: boolean, validation: Object }>}
 */
export async function validateManual(params) {
  const { topicContract, manual } = params;

  const res = await fetchWithTimeout(`${API_BASE}/api/manual/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topicContract, manual }),
  }, 60000);

  return parseSafeJsonResponse(res, "validateManual");
}
