/**
 * SmartLab Secure AI Client
 * All operations are routed through the secure server-side backend.
 * API keys and secrets are NEVER exposed in frontend code, browser requests, or VITE_ variables.
 */

const API_BASE = (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL)
  ? String(import.meta.env.VITE_API_URL).replace(/\/$/, "")
  : "";

/**
 * Attempts to repair truncated or lightly malformed JSON from LLM completions
 * by closing unclosed quotes, brackets, and braces.
 */
export function repairTruncatedJson(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  let text = rawText.trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);
  if (fenceMatch) text = fenceMatch[1].trim();
  const firstBrace = text.indexOf("{");
  if (firstBrace === -1) return null;
  text = text.substring(firstBrace);

  try {
    return JSON.parse(text);
  } catch (e) {}

  let inString = false;
  let escaped = false;
  const stack = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (char === "{" || char === "[") {
        stack.push(char);
      } else if (char === "}") {
        if (stack.length && stack[stack.length - 1] === "{") stack.pop();
      } else if (char === "]") {
        if (stack.length && stack[stack.length - 1] === "[") stack.pop();
      }
    }
  }

  let repaired = text;
  if (inString) repaired += '"';
  repaired = repaired.replace(/,\s*$/, "").replace(/:\s*$/, ": null");
  while (stack.length > 0) {
    const last = stack.pop();
    if (last === "{") repaired += "}";
    else if (last === "[") repaired += "]";
  }

  try {
    return JSON.parse(repaired);
  } catch (e2) {
    return null;
  }
}

/**
 * Robust safe response parser for SmartLab AI endpoints.
 * Prevents "Failed to execute 'json' on 'Response': Unexpected end of JSON input"
 * and gracefully traps HTML error pages.
 */
export async function parseSafeJsonResponse(response, actionDescription = "AI Request") {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const rawText = await response.text();

  console.log(
    `[SmartLab API] ${actionDescription} status: ${response.status}, content-type: ${contentType}, body length: ${rawText ? rawText.length : 0}`
  );

  // If the server returned HTML instead of JSON (e.g. SPA index.html or 404/500 HTML page)
  if (!contentType.includes("application/json")) {
    const preview = (rawText || "").slice(0, 200).replace(/\s+/g, " ");
    console.error(`[SmartLab API] Non-JSON response received for ${actionDescription}. Body preview (first 200 chars):`, preview);
    throw new Error("Generation service unreachable. Check API route and deployment.");
  }

  let data = null;
  if (rawText && rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch (parseErr) {
      console.warn(
        `[SmartLab API] JSON parse error in ${actionDescription}:`,
        parseErr.message,
        "Raw body:",
        rawText.slice(0, 300)
      );
      data = repairTruncatedJson(rawText);
      if (!data) {
        throw new Error(
          `Invalid JSON response from server (HTTP ${response.status}): ${rawText.slice(0, 150)}...`
        );
      }
    }
  }

  if (!response.ok) {
    const errorMsg =
      data?.error ||
      data?.message ||
      (rawText && !rawText.trim().startsWith("<") ? rawText.trim().slice(0, 200) : `Server error (HTTP ${response.status})`);
    throw new Error(errorMsg);
  }

  if (!data) {
    throw new Error(`Empty response received from server (HTTP ${response.status}).`);
  }

  return data;
}

const inFlightRequests = new Map();

/**
 * Prevents duplicate concurrent generation requests for the same logical operation.
 * Reuses the in-flight Promise if an identical request is already running.
 */
function withSingleFlight(key, factory) {
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }
  const promise = Promise.resolve()
    .then(factory)
    .finally(() => {
      inFlightRequests.delete(key);
    });
  inFlightRequests.set(key, promise);
  return promise;
}

/**
 * Calls the secure backend with timeout, transient-error retry (429, 502+, network),
 * and safe JSON response parsing.
 */
async function fetchWithRetry(url, optionsFactory, { timeoutMs = 120000, maxAttempts = 3, backoffMs = 1500, label = "SmartLab API" } = {}) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const options = typeof optionsFactory === "function" ? optionsFactory() : optionsFactory;
      const response = await fetchWithTimeout(url, options, timeoutMs);

      if ((response.status === 429 || response.status >= 502) && attempt < maxAttempts) {
        const retryAfter = Number(response.headers?.get("Retry-After")) || 0;
        const waitMs = Math.max(backoffMs * attempt, retryAfter * 1000);
        console.warn(`[${label}] HTTP ${response.status} on attempt ${attempt}/${maxAttempts}; retrying in ${waitMs}ms...`);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }

      return await parseSafeJsonResponse(response, label);
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "");
      const isTransientNetwork =
        err?.name === "TypeError" ||
        msg.includes("Failed to fetch") ||
        msg.includes("NetworkError") ||
        msg.includes("ECONNRESET") ||
        msg.includes("429");

      if (attempt < maxAttempts && isTransientNetwork) {
        const waitMs = backoffMs * attempt;
        console.warn(`[${label}] Transient error on attempt ${attempt}/${maxAttempts}; retrying in ${waitMs}ms...`, msg);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError || new Error(`${label} failed after ${maxAttempts} attempts.`);
}

/**
 * Calls the secure backend to generate a structured laboratory manual
 * @param {Object} params
 * @returns {Promise<Object>}
 */
export async function generateLabManual(params) {
  const key = `generateLabManual:${params.subject || ""}:${params.topic || ""}`;
  return withSingleFlight(key, () =>
    fetchWithRetry(
      `${API_BASE}/api/generate-manual`,
      () => {
        const formData = new FormData();
        formData.append("subject", params.subject || "");
        formData.append("topic", params.topic || "");
        if (params.objectives) formData.append("objectives", params.objectives);
        if (params.outcomes) formData.append("outcomes", params.outcomes);
        if (params.instructions) formData.append("instructions", params.instructions);
        if (params.manualSourceText) formData.append("manualSourceText", params.manualSourceText);
        if (params.file) formData.append("file", params.file);
        return { method: "POST", body: formData };
      },
      { timeoutMs: 120000, maxAttempts: 2, backoffMs: 1500, label: "generateLabManual" }
    )
  );
}

/**
 * Calls the secure backend to generate syllabus-aligned laboratory exercises
 * (Pre-Lab, In-Lab, Post-Lab, Header, LabMeta, Rubric) following STI WNU BSIT standards.
 * @param {Object} params
 * @returns {Promise<Object>}
 */
export async function generateSyllabusLab(params) {
  const key = `generateSyllabusLab:${params.subjectCode || params.subject || ""}:${params.topic || params.weekRange || ""}`;
  return withSingleFlight(key, () =>
    fetchWithRetry(
      `${API_BASE}/api/generate-syllabus-lab`,
      () => ({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      }),
      { timeoutMs: 120000, maxAttempts: 2, backoffMs: 1500, label: "generateSyllabusLab" }
    )
  );
}

/**
 * Helper to fetch with a timeout
 */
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
    if (err.name === "AbortError" || controller.signal.aborted) {
      throw new Error("Generation request timed out. The server is taking longer than expected. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Calls the secure backend to generate an official syllabus week-block laboratory manual
 * with topic-specific labFocus, scaled activities, multi-week parts, subtopic coverage,
 * and automated uniqueness verification.
 * Deduplicates concurrent identical requests and retries transient failures/429s with backoff.
 * @param {Object} params
 * @returns {Promise<Object>}
 */
export async function generateWeekBlockManual(params) {
  const key = `generateWeekBlockManual:${params.subjectId || params.subjectCode || ""}:${params.weekRange || params.topic || ""}:${params.schoolYearId || ""}`;
  return withSingleFlight(key, () =>
    fetchWithRetry(
      `${API_BASE}/api/generate-week-block-manual`,
      () => ({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      }),
      { timeoutMs: 120000, maxAttempts: 3, backoffMs: 1500, label: "generateWeekBlockManual" }
    )
  );
}

/**
 * Checks server backend health and configuration
 */
export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) return { online: false, error: `HTTP ${res.status}` };
    const rawText = await res.text();
    if (!rawText || !rawText.trim()) return { online: false, error: "Empty health check response" };
    const json = JSON.parse(rawText);
    return { online: true, ...json };
  } catch (err) {
    return { online: false, error: err.message };
  }
}
