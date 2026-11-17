/**
 * SmartLab AI Manual Generation API Client
 * Modular API client layer for topic-locked, two-step generation and validation.
 * No hardcoded API keys. All calls are routed through the secure server-side backend.
 */

/**
 * Step A: Generates the structured outline strictly locked to the Topic Contract.
 * @param {Object} params
 * @param {Object} params.topicContract - Immutable topic contract
 * @param {string} [params.userNotes] - Advisory instructor notes
 * @param {File} [params.file] - Optional reference file
 * @param {string} [params.manualSourceText] - Optional reference text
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

  const res = await fetch('/api/manual/generate-outline', {
    method: 'POST',
    body: fd,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to generate outline (HTTP ${res.status}).`);
  }

  return data;
}

/**
 * Step B: Generates the complete laboratory manual from the approved outline.
 * Automatically runs the academic validation pass and auto-heals failing sections.
 * @param {Object} params
 * @param {Object} params.topicContract - Immutable topic contract
 * @param {Object} params.approvedOutline - Approved outline object
 * @param {File} [params.file] - Optional reference file
 * @param {string} [params.manualSourceText] - Optional reference text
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

  const res = await fetch('/api/manual/generate-full', {
    method: 'POST',
    body: fd,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to generate complete manual (HTTP ${res.status}).`);
  }

  return data;
}

/**
 * Runs a standalone validation pass for any manual against its topic contract.
 * @param {Object} params
 * @param {Object} params.topicContract
 * @param {Object} params.manual
 * @returns {Promise<{ success: boolean, validation: Object }>}
 */
export async function validateManual(params) {
  const { topicContract, manual } = params;

  const res = await fetch('/api/manual/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topicContract, manual }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to validate manual (HTTP ${res.status}).`);
  }

  return data;
}
