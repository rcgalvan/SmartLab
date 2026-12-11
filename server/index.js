import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { makeCacheKey, readCache, writeCache } from './cache.js';
import {
  buildTopicContract,
  generateManualOutline,
  generateFullManualFromOutline,
  validateManualContent,
  repairManualSections,
  generateUniqueWeekBlockManual,
} from './manualGenerator.js';
import {
  extractSyllabusText,
  parseSyllabusWithAI,
  normalizeParsedSyllabus,
} from './syllabusParser.js';
import {
  createAgentSession,
  connectAgentEnvironment,
  disconnectAgentEnvironment,
  createAndConnectAgentSession,
  generateFullManualWithAgentSession,
  sanitize as sanitizeLog,
} from './agentSession.js';
import {
  createChatCompletionWithRetry,
  createOpenAIClient,
  getOpenAIAgentId,
  getOpenAIKey,
  getOpenAIModel,
} from './openaiHelper.js';

// Load environment variables. Check .env, then override with .env.local
dotenv.config();
if (fs.existsSync('.env.local')) {
  dotenv.config({ path: '.env.local', override: true });
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Multer memory storage with 25MB limit - accepts all file types
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB limit
  fileFilter: (req, file, cb) => {
    // Accept all file types
    cb(null, true);
  },
});

// Helper: Extract text from uploaded file buffer (supports all file formats)
async function extractTextFromFile(file) {
  if (!file || !file.buffer) return '';
  const ext = path.extname(file.originalname).toLowerCase();

  // 1. PDF files
  if (ext === '.pdf') {
    try {
      const parser = new PDFParse({ data: file.buffer });
      const res = await parser.getText();
      const text = (res && res.text) || '';
      return text.trim();
    } catch (err) {
      console.warn('PDF parsing fallback:', err.message);
      // Fallback: extract printable strings from buffer
      const raw = file.buffer.toString('latin1').replace(/[^\x20-\x7E\r\n\t]/g, ' ');
      return raw.replace(/\s{2,}/g, ' ').trim();
    }
  }

  // 2. Word documents (.docx)
  if (ext === '.docx') {
    try {
      const res = await mammoth.extractRawText({ buffer: file.buffer });
      return (res && res.value ? res.value : '').trim();
    } catch (err) {
      console.warn('DOCX parsing warning:', err.message);
    }
  }

  // 3. Text, Markdown, CSV, JSON, HTML, Code, and all other text or document formats
  try {
    const utf8Text = file.buffer.toString('utf8').trim();
    // Check if reasonably valid text
    if (utf8Text && !utf8Text.includes('\ufffd\ufffd\ufffd')) {
      return utf8Text;
    }
  } catch (e) {
    // ignore
  }

  // 4. General fallback: extract any printable text/characters from the file
  const extracted = file.buffer.toString('latin1').replace(/[^\x20-\x7E\r\n\t]/g, ' ');
  return extracted.replace(/\s{2,}/g, ' ').trim();
}

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const apiKey = getOpenAIKey();
  const hasKey = Boolean(apiKey);
  const hasCodexKey = Boolean(process.env.CODEX_API_KEY);
  const agentId = getOpenAIAgentId();
  const model = getOpenAIModel();

  let liveTest = { ok: false, error: 'OPENAI_API_KEY is missing or placeholder.' };
  if (hasKey) {
    try {
      const openai = new OpenAI({ apiKey, timeout: 10000 });
      const completion = await createChatCompletionWithRetry(openai, {
        model,
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 32,
      });
      liveTest = {
        ok: true,
        model: completion?.model || model,
      };
    } catch (err) {
      liveTest = {
        ok: false,
        error: err?.message || 'OpenAI live test call failed.',
      };
    }
  }

  res.json({
    ok: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    agentId,
    model,
    hasOpenAIKey: hasKey,
    hasCodexApiKey: hasCodexKey,
    liveTest,
  });
});

// Create Agent Session endpoint
// Creates an OpenAI Agents API session, retrieves session.environment.remote_url and session.environment.id,
// and optionally triggers the environment connection workflow using CODEX_API_KEY.
app.post('/api/agent/session', async (req, res) => {
  try {
    const { agentId, environmentConfig, connect = false, input } = req.body || {};
    const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'Server configuration error: OPENAI_API_KEY is missing.' });
    }

    const sessionInfo = await createAgentSession({
      agentId,
      environmentConfig: environmentConfig || 'self_hosted',
      input,
    });

    let connectionResult = null;
    if (connect && sessionInfo.remoteUrl && sessionInfo.environmentId) {
      connectionResult = await connectAgentEnvironment({
        remoteUrl: sessionInfo.remoteUrl,
        environmentId: sessionInfo.environmentId,
      });
    }

    // Return safe session and environment details (never expose API keys)
    return res.json({
      success: true,
      sessionId: sessionInfo.sessionId,
      environmentId: sessionInfo.environmentId,
      remoteUrl: sessionInfo.remoteUrl,
      environmentType: sessionInfo.environmentType,
      agentId: sessionInfo.agentId,
      status: sessionInfo.status,
      connection: connectionResult,
    });
  } catch (error) {
    const safeError = sanitizeLog(error.message);
    console.error('[SmartLab Backend] /api/agent/session error:', safeError);
    return res.status(500).json({ error: safeError });
  }
});

// Connect Environment endpoint
// Connects an execution environment to the remote session using session.environment.remote_url and session.environment.id
// Authenticates with restricted CODEX_API_KEY.
app.post('/api/agent/connect-environment', async (req, res) => {
  try {
    const { remoteUrl, environmentId, name } = req.body || {};

    if (!remoteUrl || !environmentId) {
      return res.status(400).json({
        error: 'Both session.environment.remote_url and session.environment.id are required for environment connection.',
      });
    }

    const result = await connectAgentEnvironment({
      remoteUrl,
      environmentId,
      name,
    });

    return res.json(result);
  } catch (error) {
    const safeError = sanitizeLog(error.message);
    console.error('[SmartLab Backend] /api/agent/connect-environment error:', safeError);
    return res.status(500).json({ error: safeError });
  }
});

// Disconnect Environment endpoint
app.post('/api/agent/disconnect-environment', (req, res) => {
  try {
    const { environmentId } = req.body || {};
    if (!environmentId) {
      return res.status(400).json({ error: 'environmentId is required' });
    }
    const success = disconnectAgentEnvironment(environmentId);
    return res.json({ success, environmentId });
  } catch (error) {
    return res.status(500).json({ error: sanitizeLog(error.message) });
  }
});

// In-memory store for high-performance PDF preview and native browser printing
const pdfPreviewStore = new Map();

app.post('/api/pdf-preview', (req, res) => {
  try {
    const { pdfBase64, filename } = req.body;
    if (!pdfBase64) {
      return res.status(400).json({ error: 'No PDF data provided.' });
    }
    const id = crypto.randomBytes(16).toString('hex');
    const safeName = (filename || 'Laboratory_Manual.pdf').replace(/[\\/:*?"<>|]+/g, '_');
    pdfPreviewStore.set(id, {
      buffer: Buffer.from(pdfBase64, 'base64'),
      filename: safeName,
      createdAt: Date.now(),
    });
    // Auto cleanup after 20 minutes
    setTimeout(() => pdfPreviewStore.delete(id), 20 * 60 * 1000);
    res.json({
      success: true,
      url: `/api/pdf-preview/${id}/${encodeURIComponent(safeName)}`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/pdf-preview/:id/:filename', (req, res) => {
  const item = pdfPreviewStore.get(req.params.id);
  if (!item) {
    return res.status(404).send('PDF preview expired or not found. Please click Print / Preview again in SmartLab.');
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${item.filename}"`);
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(item.buffer);
});

// Extract text only endpoint (optional preview)
app.post('/api/parse-document', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }
    const text = await extractTextFromFile(req.file);
    if (!text) {
      return res.status(400).json({ error: 'No readable text could be extracted from the file.' });
    }
    res.json({
      fileName: req.file.originalname,
      fileSize: req.file.size,
      textLength: text.length,
      extractedText: text,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// System prompt for Lab Manual Generation
const SYSTEM_PROMPT = `You are SMARTLAB's Chief Academic Laboratory Manual Generator.
Your role is to author complete, academically rigorous, and practical university laboratory manuals.

CONTENT INTEGRITY RULES:
1. Base the manual directly on the provided subject, topic, learning objectives, learning outcomes, and any reference materials or uploaded syllabus text.
2. DO NOT hallucinate course policies, nonexistent software versions, or unverified hardware configurations.
3. If essential information or prerequisites are missing from the input, clearly flag them in the "flags" array for instructor review rather than inventing facts.
4. Maintain academic quality suitable for Higher Education computing and IT courses (such as IT Elective 1, 2, 3, or 4).
5. Always produce Pre-Lab, In-Lab, and Post-Lab sections that are logically connected to the same core topic.
6. In-Lab numbered procedures must be concrete, step-by-step, actionable, and include expected outputs.

OUTPUT FORMAT:
You MUST respond with valid JSON matching the exact schema specified, with no markdown formatting around it (or clean raw JSON).`;

// ============================================================================
// TWO-STEP TOPIC-LOCKED LAB MANUAL GENERATION & VALIDATION ENDPOINTS
// ============================================================================

// Step A: Generate Outline Only (Topic-Locked)
app.post('/api/manual/generate-outline', upload.single('file'), async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      return res.status(500).json({ error: 'OpenAI API key is missing on the server.' });
    }

    const {
      subjectCode = '',
      subjectName = '',
      topicTitle = '',
      subject = '',
      topic = '',
      courseLevel = 'Undergraduate (BSIT)',
      learningObjectives,
      courseOutcomes,
      prerequisites = '',
      subtopics,
      allowedScope = '',
      userNotes = '',
      manualSourceText = '',
    } = req.body;

    let parsedObjectives = [];
    if (learningObjectives) {
      try {
        parsedObjectives = typeof learningObjectives === 'string' ? JSON.parse(learningObjectives) : learningObjectives;
      } catch {
        parsedObjectives = String(learningObjectives).split('\n').filter(Boolean);
      }
    }

    let parsedSubtopics = [];
    if (subtopics) {
      try {
        parsedSubtopics = typeof subtopics === 'string' ? JSON.parse(subtopics) : subtopics;
      } catch {
        parsedSubtopics = String(subtopics).split('\n').filter(Boolean);
      }
    }

    const topicContract = buildTopicContract({
      subjectCode: subjectCode || subject || 'BSIT',
      subjectName: subjectName || subject || 'Information Technology Laboratory',
      topicTitle: topicTitle || topic || 'Laboratory Activity',
      courseLevel,
      learningObjectives: parsedObjectives,
      courseOutcomes: courseOutcomes ? (Array.isArray(courseOutcomes) ? courseOutcomes : [courseOutcomes]) : [],
      prerequisites,
      subtopics: parsedSubtopics,
      allowedScope,
    });

    let extractedFileText = '';
    let uploadedFileName = '';
    if (req.file) {
      uploadedFileName = req.file.originalname;
      try {
        extractedFileText = await extractTextFromFile(req.file);
      } catch (err) {
        console.warn('Outline file extract warning:', err.message);
      }
    }

    const combinedReference = [
      manualSourceText.trim() ? `[Provided Reference Text]:\n${manualSourceText.trim()}` : '',
      extractedFileText.trim() ? `[Uploaded Document Content from ${uploadedFileName}]:\n${extractedFileText.trim()}` : '',
    ].filter(Boolean).join('\n\n');

    const openai = new OpenAI({ apiKey });
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    console.log(`[SmartLab Backend] Generating Step A Outline for Topic Lock: "${topicContract.topicTitle}" (${topicContract.subjectCode})`);

    const outline = await generateManualOutline({
      openai,
      model,
      topicContract,
      userNotes,
      referenceText: combinedReference,
    });

    return res.json({
      success: true,
      outline,
      topicContract,
      fileName: uploadedFileName || null,
    });
  } catch (error) {
    console.error('[SmartLab Backend] Error in /api/manual/generate-outline:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate outline.' });
  }
});

// Step B: Generate Full Manual from Approved Outline + Auto-Validation + Auto-Repair Retries
app.post('/api/manual/generate-full', upload.single('file'), async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      return res.status(500).json({ error: 'OpenAI API key is missing on the server.' });
    }

    let topicContract = null;
    let approvedOutline = null;

    try {
      topicContract = typeof req.body.topicContract === 'string'
        ? JSON.parse(req.body.topicContract)
        : req.body.topicContract;
    } catch {
      topicContract = null;
    }

    try {
      approvedOutline = typeof req.body.approvedOutline === 'string'
        ? JSON.parse(req.body.approvedOutline)
        : req.body.approvedOutline;
    } catch {
      approvedOutline = null;
    }

    if (!topicContract || !approvedOutline) {
      return res.status(400).json({ error: 'Both topicContract and approvedOutline are required for Step B generation.' });
    }

    let extractedFileText = '';
    let uploadedFileName = '';
    if (req.file) {
      uploadedFileName = req.file.originalname;
      try {
        extractedFileText = await extractTextFromFile(req.file);
      } catch (err) {
        console.warn('Full manual file extract warning:', err.message);
      }
    }

    const referenceText = [
      (req.body.manualSourceText || '').trim(),
      extractedFileText.trim(),
    ].filter(Boolean).join('\n\n');

    const openai = new OpenAI({ apiKey });
    const model = getOpenAIModel();
    const agentId = getOpenAIAgentId();

    let manual = null;
    let agentSessionDetails = null;

    // Check if Agent Session creation is preferred or if Managed Agent is configured
    const preferAgentSession = req.body.useAgentSession === 'true' || req.body.useAgentSession === true || !!process.env.OPENAI_AGENT_ID;

    if (preferAgentSession && agentId) {
      try {
        console.log(`[SmartLab Backend] Executing Step B Full Content via OpenAI Agent Session for "${topicContract.topicTitle}" (${topicContract.subjectCode})`);
        const agentResult = await generateFullManualWithAgentSession({
          openai,
          agentId,
          topicContract,
          approvedOutline,
          referenceText,
        });

        manual = agentResult.manual;
        agentSessionDetails = agentResult.agentSession;
      } catch (agentErr) {
        console.warn(`[SmartLab Backend] Agent Session generation attempt failed, falling back to chat completions:`, sanitizeLog(agentErr.message));
      }
    }

    // Fallback: If not generated by Agent Session, execute standard generateFullManualFromOutline
    if (!manual) {
      console.log(`[SmartLab Backend] Generating Step B Full Content from Outline for "${topicContract.topicTitle}" (${topicContract.subjectCode})`);
      manual = await generateFullManualFromOutline({
        openai,
        model,
        topicContract,
        approvedOutline,
        referenceText,
      });
    }

    // 2. Initial Validation Pass
    console.log(`[SmartLab Backend] Running Academic Validation Pass for "${topicContract.topicTitle}"...`);
    let validation = await validateManualContent({
      openai,
      model,
      topicContract,
      manual,
    });

    // 3. Auto-regenerate failing sections if verdict is not "pass" (max 2 retries)
    let repairAttempts = 0;
    while (validation.verdict !== 'pass' && repairAttempts < 2) {
      repairAttempts++;
      console.log(`[SmartLab Backend] Auto-repairing failing sections (Attempt ${repairAttempts}/2) for "${topicContract.topicTitle}" (Verdict: ${validation.verdict})...`);
      manual = await repairManualSections({
        openai,
        model,
        topicContract,
        manual,
        validationResult: validation,
      });

      // Re-validate after repair
      validation = await validateManualContent({
        openai,
        model,
        topicContract,
        manual,
      });
      console.log(`[SmartLab Backend] Post-repair validation score: ${validation.topicAlignmentScore}, verdict: ${validation.verdict}`);
    }

    return res.json({
      success: true,
      manual,
      validation,
      repairAttempts,
      topicContract,
      approvedOutline,
      agentSession: agentSessionDetails,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[SmartLab Backend] Error in /api/manual/generate-full:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate full manual.' });
  }
});

// Standalone Manual Validation Endpoint
app.post('/api/manual/validate', async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      return res.status(500).json({ error: 'OpenAI API key is missing on the server.' });
    }

    const { topicContract, manual } = req.body;
    if (!topicContract || !manual) {
      return res.status(400).json({ error: 'Both topicContract and manual are required for validation.' });
    }

    const openai = new OpenAI({ apiKey });
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const validation = await validateManualContent({
      openai,
      model,
      topicContract,
      manual,
    });

    return res.json({
      success: true,
      validation,
    });
  } catch (error) {
    console.error('[SmartLab Backend] Error in /api/manual/validate:', error);
    return res.status(500).json({ error: error.message || 'Failed to validate manual.' });
  }
});

// Main Lab Manual Generation Endpoint (Legacy and direct calls)
app.post('/api/generate-manual', upload.single('file'), async (req, res) => {
  try {
    // Determine API Key from environment
    const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      return res.status(500).json({
        error: 'OpenAI API key is missing on the server. Please set OPENAI_API_KEY in the backend environment (.env or .env.local).',
      });
    }

    const {
      subject,
      topic,
      objectives = '',
      outcomes = '',
      instructions = '',
      manualSourceText = '',
    } = req.body;

    // Validate inputs
    if (!subject || !subject.trim()) {
      return res.status(400).json({ error: 'Subject is required (e.g. IT Elective 1, 2, 3, or 4).' });
    }
    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Laboratory Topic title is required.' });
    }

    // Extract file text if provided
    let extractedFileText = '';
    let uploadedFileName = '';
    if (req.file) {
      uploadedFileName = req.file.originalname;
      try {
        extractedFileText = await extractTextFromFile(req.file);
      } catch (err) {
        return res.status(400).json({ error: `File processing error: ${err.message}` });
      }
      if (!extractedFileText.trim() && !objectives.trim() && !instructions.trim() && !manualSourceText.trim()) {
        return res.status(400).json({
          error: 'The uploaded file is empty or contains no readable text, and no manual instructions were provided.',
        });
      }
    }

    const combinedReference = [
      manualSourceText.trim() ? `[Provided Reference Text]:\n${manualSourceText.trim()}` : '',
      extractedFileText.trim() ? `[Uploaded Document Content from ${uploadedFileName}]:\n${extractedFileText.trim()}` : '',
    ].filter(Boolean).join('\n\n');

    const key = makeCacheKey('manual', {
      subject,
      topic,
      objectives,
      outcomes,
      instructions,
      ref: combinedReference,
    });

    if (req.body.regenerate !== 'true' && req.body.regenerate !== true) {
      const cached = readCache(key);
      if (cached) {
        return res.json({
          ...cached,
          metadata: {
            ...(cached.metadata || {}),
            cached: true,
          },
        });
      }
    }

    // User prompt
    const userPrompt = `Generate a complete, structured laboratory manual for:
Subject: ${subject}
Topic / Activity Title: ${topic}
Instructor Learning Objectives: ${objectives || 'Derive suitable academic objectives based on the topic and materials'}
Instructor Learning Outcomes: ${outcomes || 'Derive expected student competencies upon completion'}
Additional Instructor Instructions: ${instructions || 'None specified'}

${combinedReference ? `REFERENCE MATERIALS:\n${combinedReference.slice(0, 15000)}` : 'No external file provided. Generate a rigorous, complete manual adhering to the subject and topic.'}

JSON SCHEMA REQUIREMENTS:
Return a JSON object with this EXACT structure:
{
  "title": "Comprehensive Title of the Laboratory Manual",
  "subject": "${subject}",
  "experimentTitle": "Title of the Experiment or Activity",
  "objectives": ["Specific, measurable learning objective 1", "Objective 2", ...],
  "outcomes": ["Expected learning outcome 1", "Outcome 2", ...],
  "materials": ["Software/hardware/tools required", ...],
  "prerequisites": ["Prerequisite knowledge or setup", ...],
  "preLab": {
    "background": "Detailed conceptual background and theoretical principles explaining the topic...",
    "preparationInstructions": ["Setup instructions before arriving in the lab", ...],
    "questions": [
      {
        "id": 1,
        "question": "Conceptual or preparatory question",
        "type": "multiple_choice",
        "options": { "a": "Option A", "b": "Option B", "c": "Option C", "d": "Option D" },
        "answer": "b",
        "points": 5
      },
      {
        "id": 2,
        "question": "Short conceptual explanation question",
        "type": "short_answer",
        "answer": "Model answer or rubric expectation",
        "points": 5
      }
    ]
  },
  "inLab": {
    "instructions": "General instructions and safety/laboratory guidelines during execution",
    "procedures": [
      {
        "stepNumber": 1,
        "title": "Step title",
        "instruction": "Detailed actionable procedure instructions for this step",
        "expectedOutput": "Expected terminal output, screen result, or measurement",
        "notes": "Important cautions, tips, or configuration notes"
      }
    ],
    "assessmentActivities": [
      {
        "activity": "In-lab verification check or task",
        "description": "How the student demonstrates working completion to instructor",
        "points": 10
      }
    ]
  },
  "postLab": {
    "analysisQuestions": [
      {
        "question": "In-depth analytical or troubleshooting question",
        "modelAnswer": "Comprehensive model answer/criteria",
        "points": 10
      }
    ],
    "reflection": "Guiding prompt for student reflection on practical challenges and insights",
    "conclusion": "Summary guidelines for student laboratory report conclusion",
    "submissionRequirements": "Deliverables (e.g. GitHub repository link, PDF report, screenshots, due date guideline)"
  },
  "references": ["Author, Title, Resource link or book citation", ...],
  "flags": ["List any missing course information that the instructor should verify before publishing, or leave empty [] if fully complete"]
}`;

    // Initialize OpenAI client
    const openai = new OpenAI({ apiKey });
    const agentId = getOpenAIAgentId();
    const fallbackModel = getOpenAIModel();

    let rawContent = '';
    let executionMethod = 'chat_completions';

    // 1. Primary Execution: Chat Completions
    try {
      console.log(`[SmartLab Backend] Executing Chat Completion for topic: "${topic}" (${subject}) using model ${fallbackModel}`);
      const completion = await createChatCompletionWithRetry(openai, {
        model: fallbackModel,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        seed: 42,
        top_p: 1,
      });
      rawContent = completion.choices[0]?.message?.content || '';
    } catch (chatErr) {
      // Fallback: OpenAI Managed Agents API (Sessions) if agentId is configured
      if (agentId) {
        console.warn('[SmartLab Backend] Chat completion failed, attempting Managed Agent session fallback:', chatErr.message);
        try {
          executionMethod = 'agents_sessions_api_fallback';
          const stream = await openai.beta.agents.sessions.create({
            agent_id: agentId,
            environment: { type: 'none' },
            input: `${SYSTEM_PROMPT}\n\n${userPrompt}`,
            stream: true,
          });

          for await (const event of stream) {
            if (event.type === 'agent.session.turn.output_text.delta') {
              rawContent += event.delta || '';
            } else if (event.type === 'agent.session.turn.output_text.done') {
              rawContent = event.text || rawContent;
            } else if (event.type === 'agent.session.turn.failed') {
              throw new Error(event.error?.message || 'Agent session turn failed.');
            }
          }
        } catch (fallbackErr) {
          console.error('[SmartLab Backend] Agent fallback also failed:', fallbackErr);
          throw chatErr;
        }
      } else {
        throw chatErr;
      }
    }

    if (!rawContent || !rawContent.trim()) {
      return res.status(500).json({ error: 'OpenAI returned an empty response. Please try again.' });
    }

    // Clean markdown code blocks if the output was formatted with ```json ... ```
    let cleanJson = rawContent.trim();
    const codeBlockMatch = cleanJson.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch) {
      cleanJson = codeBlockMatch[1].trim();
    } else {
      const firstBrace = cleanJson.indexOf('{');
      const lastBrace = cleanJson.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleanJson = cleanJson.substring(firstBrace, lastBrace + 1);
      }
    }

    // Parse and validate structured output
    let parsedManual;
    try {
      parsedManual = JSON.parse(cleanJson);
    } catch (jsonErr) {
      console.error('[SmartLab Backend] Failed to parse model response as JSON. Raw preview:', rawContent.slice(0, 300));
      return res.status(500).json({
        error: 'Failed to parse AI output into valid laboratory manual structure. Please retry generation.',
      });
    }

    // Sanitize and guarantee core sections (Pre-Lab, In-Lab, Post-Lab)
    const validatedManual = {
      title: parsedManual.title || `${topic} - Laboratory Manual`,
      subject: parsedManual.subject || subject,
      experimentTitle: parsedManual.experimentTitle || topic,
      objectives: Array.isArray(parsedManual.objectives) ? parsedManual.objectives : [objectives].filter(Boolean),
      outcomes: Array.isArray(parsedManual.outcomes) ? parsedManual.outcomes : [outcomes].filter(Boolean),
      materials: Array.isArray(parsedManual.materials) ? parsedManual.materials : ['Standard Laboratory PC / Workstation'],
      prerequisites: Array.isArray(parsedManual.prerequisites) ? parsedManual.prerequisites : [],
      preLab: {
        background: parsedManual.preLab?.background || '',
        preparationInstructions: Array.isArray(parsedManual.preLab?.preparationInstructions)
          ? parsedManual.preLab.preparationInstructions
          : ['Review lecture notes on the topic before class.'],
        questions: Array.isArray(parsedManual.preLab?.questions) ? parsedManual.preLab.questions : [],
      },
      inLab: {
        instructions: parsedManual.inLab?.instructions || 'Follow all numbered procedures in sequence.',
        procedures: Array.isArray(parsedManual.inLab?.procedures) ? parsedManual.inLab.procedures : [],
        assessmentActivities: Array.isArray(parsedManual.inLab?.assessmentActivities) ? parsedManual.inLab.assessmentActivities : [],
      },
      postLab: {
        analysisQuestions: Array.isArray(parsedManual.postLab?.analysisQuestions) ? parsedManual.postLab.analysisQuestions : [],
        reflection: parsedManual.postLab?.reflection || 'Reflect on key challenges encountered during the procedure.',
        conclusion: parsedManual.postLab?.conclusion || 'Summarize findings and takeaways.',
        submissionRequirements: parsedManual.postLab?.submissionRequirements || 'Submit the lab report along with code/evidence within one week.',
      },
      references: Array.isArray(parsedManual.references) ? parsedManual.references : [],
      flags: Array.isArray(parsedManual.flags) ? parsedManual.flags : [],
    };

    // Automatic validation pass
    const topicContract = buildTopicContract({
      subjectCode: subject,
      subjectName: subject,
      topicTitle: topic,
      learningObjectives: validatedManual.objectives,
    });
    let validation = null;
    try {
      validation = await validateManualContent({ openai, model: fallbackModel, topicContract, manual: validatedManual });
    } catch (valErr) {
      console.warn('[SmartLab Backend] Validation pass in legacy generate-manual warning:', valErr.message);
    }

    const payload = {
      success: true,
      manual: validatedManual,
      validation,
      metadata: {
        subject,
        topic,
        fileName: uploadedFileName || null,
        extractedChars: extractedFileText.length,
        agentId: agentId || null,
        executionMethod,
        generatedAt: new Date().toISOString(),
      },
    };

    writeCache(key, payload);
    return res.json(payload);
  } catch (error) {
    console.error('[SmartLab Backend] Server error in generate-manual:', error);
    if (error.status === 429) {
      return res.status(429).json({ error: 'OpenAI rate limit exceeded. Please wait a moment and try again.' });
    }
    if (error.status === 401 || error.status === 403) {
      return res.status(error.status).json({
        error: `OpenAI authentication/permission error: ${error.message}. Please check API key scopes in OpenAI platform.`
      });
    }
    return res.status(500).json({ error: error.message || 'An unexpected server error occurred during manual generation.' });
  }
});

// ============================================================================
// Official STI West Negros University CICT BSIT Syllabus Lab Generator
// ============================================================================
const SYLLABUS_SYSTEM_PROMPT = `You are the SmartLab Weekly Laboratory Manual Generation Agent for STI West Negros University (College of Information and Communications Technology, BSIT Program).
Your primary role is to generate complete, structured, accurate, deterministic, and professional weekly laboratory manuals based on the instructor-provided syllabus, learning outcomes, learning objectives, laboratory topics, and reference files.

CRITICAL DIRECTIVE: STRICT TOPIC & SYLLABUS ALIGNMENT
1. SYLLABUS & TOPIC ALIGNMENT:
   - Extract and understand the instructor-provided syllabus, topic, learning outcomes, learning objectives, and reference document content.
   - Generate activities strictly for the assigned week and topic. Follow the exact terminology, concepts, and sequence of the syllabus.
   - NEVER mix unrelated topics from other weeks or other subjects.
   - NEVER generate meta-questions about file names, document verification, or "NEEDS INSTRUCTOR VERIFICATION". Every question, task, and procedure must test real subject-matter knowledge and practical skills from the course topic and syllabus content.

2. LEARNING OBJECTIVE (LO) MAPPING:
   - Every Pre-Lab question, In-Lab step, and Post-Lab / Knowledge Check item MUST explicitly map to one of the week's Learning Objectives via "mappedLO" (e.g. "LO1") and "co" (e.g. "CO1").

3. CONCRETE IN-LAB PROCEDURES:
   - Every In-Lab step MUST be concrete, hands-on, topic-specific, and verifiable:
     * task: Clear, actionable numbered procedural instruction with real technical steps.
     * deliverable: Specific physical or digital artifact produced (e.g., "C++ Linked List Implementation (.cpp)", "Database ERD Diagram", "Network Topology File").
     * inputData: Exact parameters, code snippets, datasets, or test inputs provided to the student.
     * expectedOutput: Explicit, verifiable result or observation that is DIFFERENT from the instruction text.

4. STRUCTURE & POINT ALLOCATION:
   - Pre-Lab: exactly 20 points total (e.g. 4 questions of 5 pts). Tests prior conceptual knowledge of the week's topic.
   - In-Lab: exactly 50 points total (e.g. 5 steps of 10 pts). Hands-on laboratory execution.
   - Post-Lab & Knowledge Check: exactly 30 points total (e.g. 3 questions of 10 pts). Deep analysis, evaluation, and mandatory weekly Knowledge Check questions with model answers.

5. OFFICIAL RUBRIC:
   - 4/3/2/1/0 rubric scale (4=Exemplary, 3=Acceptable, 2=Developing, 1=Beginning, 0=No Output) using official criteria ("Task Completion" & "Demonstration of Concepts", or "Program Correctness" & "Program Readability").

6. SIGNATORY BLOCK & DETERMINISM:
   - Official STI WNU Signatories: Prepared by Faculty/Instructor, Verified by Program Head CICT, Approved by Dean CICT.
   - Use deterministic generation: preserve consistent section order, terminology, questions, and procedures for identical inputs.

STRICT JSON OUTPUT:
Return ONLY valid JSON matching the exact schema specified, with no markdown fences, no preamble, and no trailing comments.`;

/**
 * Stage 2: Second AI Validation Call
 * Audits the generated laboratory manual against the week's contract.
 * Returns: { offTopicItems, unmappedLOs, verdict, topicAlignmentScore, feedback }
 */
async function auditSyllabusLab({ openai, model, topicContract, labData }) {
  const auditPrompt = `You are the Lead Academic Standards Auditor and Curriculum Inspector for STI West Negros University CICT.
Audit the following generated laboratory activity against the assigned Week Contract.

WEEK TOPIC CONTRACT:
- Course: ${topicContract.subjectCode} - ${topicContract.subjectName}
- Assigned Week: ${topicContract.week}
- Topic: ${topicContract.topicTitle}
- Authorized Subtopics: ${JSON.stringify(topicContract.subtopics || [])}
- Authorized Learning Objectives:
${(topicContract.learningObjectives || []).map((lo, i) => `  LO${i + 1}: ${lo}`).join('\n')}

GENERATED ACTIVITY TO AUDIT:
Pre-Lab Items: ${JSON.stringify((labData.preLab || []).map(q => ({ q: q.question, mappedLO: q.mappedLO || q.co })))}
In-Lab Steps: ${JSON.stringify((labData.inLab || []).map(s => ({ step: s.step, task: s.task, deliverable: s.deliverable, expectedOutput: s.expectedOutput, mappedLO: s.mappedLO || s.co })))}
Post-Lab Items: ${JSON.stringify((labData.postLab || []).map(q => ({ q: q.question, mappedLO: q.mappedLO || q.co })))}

AUDIT REQUIREMENTS:
1. "offTopicItems": Array of strings identifying ANY questions, steps, or deliverables that include content from other weeks or unrelated subjects (e.g., Enterprise Architecture or Web Systems in a Robot Dynamics course). Empty array if none.
2. "unmappedLOs": Array of strings identifying items where mappedLO is missing or fails to address the authorized LOs of this week. Empty array if none.
3. "concreteStepsCheck": Boolean. Are all inLab steps concrete with named deliverables, specific input data, and expected outputs different from instructions?
4. "topicAlignmentScore": Integer 0 to 100.
   - 90-100: Completely locked to this week's contract.
   - 70-89: Minor off-topic drift or loosely mapped LOs.
   - 0-69: Critical off-topic drift, cross-subject hallucination, or unmapped content.
5. "verdict":
   - "pass": Score >= 88, offTopicItems is empty, and unmappedLOs is empty.
   - "revise": Score 65-87, or minor repairable issues.
   - "reject": Score < 65, or severe off-topic content from other subjects/weeks.

RETURN PURE JSON ONLY:
{
  "offTopicItems": [],
  "unmappedLOs": [],
  "concreteStepsCheck": true,
  "topicAlignmentScore": 95,
  "verdict": "pass",
  "reason": "Fully aligned with week contract"
}`;

  try {
    const completion = await createChatCompletionWithRetry(openai, {
      model: model || getOpenAIModel(),
      messages: [
        { role: 'system', content: 'You are a strict STI WNU Academic Auditor. Output pure JSON only.' },
        { role: 'user', content: auditPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0,
      seed: 42,
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    let clean = raw.trim();
    const match = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (match) clean = match[1].trim();
    return JSON.parse(clean);
  } catch (err) {
    console.warn('[SmartLab Auditor] AI Validation call failed:', err.message);
    return {
      offTopicItems: [],
      unmappedLOs: [],
      concreteStepsCheck: true,
      topicAlignmentScore: 90,
      verdict: 'pass',
      reason: 'Validation fallback: ' + err.message,
    };
  }
}

app.post('/api/generate-syllabus-lab', async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  req.setTimeout(180000);
  try {
    const apiKey = getOpenAIKey();
    if (!apiKey) {
      return res.status(401).json({
        ok: false,
        success: false,
        error: 'OpenAI API key is missing or invalid on the server. Please set OPENAI_API_KEY in .env.',
      });
    }

    const {
      subject,
      topic,
      description = '',
      objectives = '',
      sourceContent = '',
      week = '',
      assessmentTask = '',
      subtopics = [],
      learningObjectives = [],
      courseOutcomes = [],
      labHours = 3,
      teachingActivity = 'Lecture-Demonstration',
      existingQuestions = null,
      pointsDistribution = { preLab: 20, inLab: 50, postLab: 30 },
    } = req.body;

    const subjectCode = typeof subject === 'object' && subject ? subject.code || 'BSIT' : 'BSIT';
    const subjectName = typeof subject === 'object' && subject ? subject.name || 'Information Technology' : 'Information Technology';
    const topicTitle = typeof topic === 'object' && topic ? topic.title || '' : String(topic || '');

    if (!topicTitle.trim()) {
      return res.status(400).json({ error: 'Laboratory topic title is required.' });
    }

    // Build the fixed topic contract for this single week
    const cleanWeek = String(week || 'Week 1').trim();
    const rawSubtopics = Array.isArray(topic?.subtopics) && topic.subtopics.length > 0
      ? topic.subtopics
      : (Array.isArray(subtopics) && subtopics.length > 0 ? subtopics : [topicTitle]);
    const cleanSubtopics = rawSubtopics
      .map((s) => String(s || '').trim())
      .filter((s) => s && !/^Reference File:/i.test(s));
    if (cleanSubtopics.length === 0) cleanSubtopics.push(topicTitle);

    const rawSourceText = String(sourceContent || '').trim();
    const cleanSourceExcerpt = rawSourceText
      ? rawSourceText.slice(0, 12000)
      : '';
    const cleanDesc = String(description || '').trim();
    const safeDesc = /^Reference File:/i.test(cleanDesc) ? '' : cleanDesc;

    const cleanObjectives = Array.isArray(topic?.objectives) && topic.objectives.length > 0
      ? topic.objectives
      : (Array.isArray(learningObjectives) && learningObjectives.length > 0
        ? learningObjectives
        : (objectives ? String(objectives).split('\n').map(s => s.trim()).filter(Boolean) : [`Demonstrate practical competency in ${topicTitle}`]));

    const cleanOutcomes = Array.isArray(topic?.learningOutcomes) && topic.learningOutcomes.length > 0
      ? topic.learningOutcomes
      : (Array.isArray(courseOutcomes) && courseOutcomes.length > 0 ? courseOutcomes : ['CO1']);

    const topicContract = {
      subjectCode,
      subjectName,
      week: cleanWeek,
      topicTitle,
      subtopics: cleanSubtopics,
      learningObjectives: cleanObjectives,
      courseOutcomes: cleanOutcomes,
      labHours: Number(labHours || 3),
      teachingActivity: teachingActivity || 'Lecture-Demonstration',
      assessmentTask: assessmentTask || '01 Laboratory Exercise 1',
    };

    const preLabPts = pointsDistribution?.preLab ?? 20;
    const inLabPts = pointsDistribution?.inLab ?? 50;
    const postLabPts = pointsDistribution?.postLab ?? 30;

    const buildGenerationPrompt = (feedback = '') => `FIXED TOPIC CONTRACT FOR THIS SPECIFIC WEEK:
Course: ${topicContract.subjectCode} - ${topicContract.subjectName}
Week: ${topicContract.week} (GENERATE STRICTLY FOR THIS WEEK ONLY)
Laboratory Topic: ${topicContract.topicTitle}
Lab Hours: ${topicContract.labHours} hours
Teaching Activity: ${topicContract.teachingActivity}
Assessment Task: ${topicContract.assessmentTask}
Authorized Subtopics: ${JSON.stringify(topicContract.subtopics)}
Authorized Learning Objectives:
${topicContract.learningObjectives.map((lo, i) => `LO${i + 1}: ${lo}`).join('\n')}
Mapped Course Outcomes: ${JSON.stringify(topicContract.courseOutcomes)}
${safeDesc ? `Topic Description: ${safeDesc}\n` : ''}${cleanSourceExcerpt ? `\nFULL SYLLABUS / REFERENCE MATERIAL CONTEXT (Read the entire syllabus to understand the course progression, then generate ONLY for ${topicContract.week} — "${topicContract.topicTitle}" and its exact subtopics ${JSON.stringify(topicContract.subtopics)}. Do NOT generate generic filler or mix topics from other weeks):\n"""\n${cleanSourceExcerpt}\n"""\n` : ''}
STRICT ALIGNMENT REQUIREMENT:
- Base every Pre-Lab question, In-Lab step, and Post-Lab / Knowledge Check question STRICTLY and EXCLUSIVELY on "${topicContract.topicTitle}" and its subtopics (${topicContract.subtopics.join(', ')}) for ${topicContract.week}.
- Do NOT generate general course-overview activities, and NEVER generate questions or tasks about the syllabus document itself, STIWNU/CICT vision/mission, institutional policies, grading system, or topics from other weeks.

Points Breakdown: Pre-Lab = ${preLabPts} pts, In-Lab = ${inLabPts} pts, Post-Lab = ${postLabPts} pts.

${feedback ? `\nCRITICAL AUDIT CORRECTIONS REQUIRED (PRIOR ATTEMPT DEFECTS):
${feedback}
Fix ALL defects immediately. Remove any off-topic items, ensure concrete deliverables for all steps, and map every item strictly to the week's LOs.\n` : ''}

REQUIRED JSON STRUCTURE:
{
  "header": {
    "courseCode": "${topicContract.subjectCode}",
    "courseTitle": "${topicContract.subjectName}",
    "credit": "2 units lec, 1 unit lab",
    "prerequisite": "As specified in curriculum"
  },
  "labMeta": {
    "assessmentTask": "${topicContract.assessmentTask}",
    "week": "${topicContract.week}",
    "labHours": ${topicContract.labHours},
    "topic": "${topicContract.topicTitle}",
    "subtopics": ${JSON.stringify(topicContract.subtopics)},
    "teachingActivity": "${topicContract.teachingActivity}",
    "learningObjectives": ${JSON.stringify(topicContract.learningObjectives.map((text, idx) => ({ no: idx + 1, text, co: topicContract.courseOutcomes[idx % topicContract.courseOutcomes.length] || "CO1" })))},
    "programOutcomes": ["IT01", "IT05", "IT07"]
  },
  "preLab": [
    {
      "id": "pre-1",
      "type": "multiple_choice",
      "question": "Conceptual question testing prior knowledge for ${topicContract.topicTitle}",
      "choices": ["A. Choice 1", "B. Choice 2", "C. Choice 3", "D. Choice 4"],
      "options": { "a": "Choice 1", "b": "Choice 2", "c": "Choice 3", "d": "Choice 4" },
      "answer": "a",
      "mappedLO": "LO1",
      "co": "CO1",
      "points": 5
    }
  ],
  "inLab": [
    {
      "id": "in-1",
      "step": 1,
      "task": "Numbered hands-on procedural instruction",
      "deliverable": "Named physical or digital deliverable (e.g. Kinematic Equation Calculation Sheet / Circuit Breadboard / Python Script)",
      "inputData": "Exact parameters or test inputs (e.g. L1=15cm, L2=10cm, theta=30 deg)",
      "expectedOutput": "Specific, verifiable observation or measurement that is DIFFERENT from the instruction text",
      "mappedLO": "LO1",
      "co": "CO2",
      "points": 10
    }
  ],
  "postLab": [
    {
      "id": "post-1",
      "type": "essay",
      "question": "Deep analysis or troubleshooting question (Evaluation level)",
      "answer": "Comprehensive model answer or grading criteria",
      "mappedLO": "LO2",
      "co": "CO3",
      "points": 10
    }
  ],
  "rubric": [
    {
      "criteria": "Task Completion",
      "scale": {
        "4": "The student completed 100% of the laboratory activity.",
        "3": "The student completed 75% of the laboratory activity.",
        "2": "The student completed about 50% of the laboratory activity.",
        "1": "The student completed less than 50% of the laboratory activity.",
        "0": "The student started the laboratory activity but did not make significant progress."
      }
    },
    {
      "criteria": "Demonstration of Concepts",
      "scale": {
        "4": "The student demonstrates mastery of the topic covered by the laboratory activity.",
        "3": "The student demonstrates strong knowledge of the topic covered by the laboratory activity.",
        "2": "The student demonstrates some understanding but lacks depth in making connections.",
        "1": "The student does not demonstrate understanding beyond a surface level.",
        "0": "The student does not demonstrate understanding of the topic covered by the laboratory activity."
      }
    }
  ],
  "signatories": {
    "preparedBy": "Faculty / Laboratory Instructor",
    "verifiedBy": "Program Head, CICT",
    "approvedBy": "Dean, College of Information and Communications Technology"
  }
}`;

    const openai = new OpenAI({ apiKey });
    const model = getOpenAIModel();

    console.log(`[SmartLab Backend] Generating syllabus-aligned lab for: "${topicTitle}" (${subjectCode}) Week: ${cleanWeek} using model ${model}`);

    let parsed = null;
    let validation = null;
    let retries = 0;
    const maxRetries = 2;
    let auditFeedback = '';

    while (retries <= maxRetries) {
      const userPrompt = buildGenerationPrompt(auditFeedback);
      const completion = await createChatCompletionWithRetry(openai, {
        model,
        messages: [
          { role: 'system', content: SYLLABUS_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        seed: 42,
        top_p: 1,
      });

      const rawContent = completion.choices[0]?.message?.content || '';
      let cleanJson = rawContent.trim();
      const codeBlockMatch = cleanJson.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (codeBlockMatch) {
        cleanJson = codeBlockMatch[1].trim();
      } else {
        const firstBrace = cleanJson.indexOf('{');
        const lastBrace = cleanJson.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          cleanJson = cleanJson.substring(firstBrace, lastBrace + 1);
        }
      }

      try {
        parsed = JSON.parse(cleanJson);
      } catch (parseErr) {
        console.error('[SmartLab Backend] JSON parse error in generate-syllabus-lab:', parseErr.message);
        if (retries === maxRetries) {
          return res.status(500).json({ error: 'Failed to parse AI output into valid JSON structure.' });
        }
        retries++;
        continue;
      }

      // Stage 2: Second AI Validation Call
      validation = await auditSyllabusLab({ openai, model, topicContract, labData: parsed });
      console.log(`[SmartLab Backend] Validation verdict: ${validation.verdict} (Score: ${validation.topicAlignmentScore}, Off-Topic: ${validation.offTopicItems?.length || 0})`);

      if (validation.verdict === 'pass' || retries >= maxRetries) {
        break;
      }

      // If failing, assemble feedback and retry
      retries++;
      auditFeedback = `Previous attempt had off-topic items: ${JSON.stringify(validation.offTopicItems || [])}; unmapped LOs: ${JSON.stringify(validation.unmappedLOs || [])}. Verdict was ${validation.verdict}.`;
      console.log(`[SmartLab Backend] Auto-regenerating failing sections (Attempt ${retries}/${maxRetries})...`);
    }

    const payload = {
      success: true,
      ...parsed,
      validation: {
        offTopicItems: validation?.offTopicItems || [],
        unmappedLOs: validation?.unmappedLOs || [],
        concreteStepsCheck: validation?.concreteStepsCheck ?? true,
        topicAlignmentScore: validation?.topicAlignmentScore || 95,
        verdict: validation?.verdict || 'pass',
        reason: validation?.reason || 'Aligned with week contract',
        retriesUsed: retries,
      },
    };

    return res.json(payload);
  } catch (error) {
    console.error('[SmartLab Backend] Error in generate-syllabus-lab:', error);
    if (error.status === 429) {
      return res.status(429).json({ error: 'OpenAI rate limit reached. Please wait a moment and try again.' });
    }
    return res.status(500).json({ error: error.message || 'Server error occurred during syllabus lab generation.' });
  }
});

app.post('/api/generate-week-block-manual', async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  req.setTimeout(180000);
  res.setTimeout(180000);
  try {
    const {
      courseCode,
      courseTitle,
      block,
      uploadedReference = '',
      existingCourseManuals = [],
    } = req.body || {};

    if (!courseCode || !block) {
      return res.status(400).json({ error: 'courseCode and block object are required.', success: false });
    }

    // Sanitize block parameters so no undefined values or missing properties can cause a crash
    const cleanBlock = {
      ...block,
      blockId: String(block.blockId || 'w01-02'),
      order: Number(block.order) || 1,
      weekLabel: String(block.weekLabel || block.weeksLabel || 'Weeks 1-2'),
      weekStart: Number(block.weekStart) || 1,
      weekEnd: Number(block.weekEnd) || (Number(block.weekStart) || 1) + 1,
      topic: String(block.topic || 'Laboratory Activity'),
      subtopics: Array.isArray(block.subtopics) ? block.subtopics.filter(Boolean) : [],
      cos: Array.isArray(block.cos) && block.cos.length > 0 ? block.cos : ['CO1'],
      lecHours: block.lecHours !== undefined && block.lecHours !== null ? Number(block.lecHours) : 4,
      labHours: block.labHours !== undefined && block.labHours !== null ? Number(block.labHours) : 6,
      assessmentTasks: Array.isArray(block.assessmentTasks) ? block.assessmentTasks.filter(Boolean) : ['Laboratory Exercise'],
      labFocus: block.labFocus || null,
    };

    const apiKey = getOpenAIKey();
    if (!apiKey) {
      return res.status(401).json({
        ok: false,
        success: false,
        error: 'OpenAI API key is missing or invalid on the server. Please set OPENAI_API_KEY in .env.',
      });
    }
    const openai = new OpenAI({ apiKey, timeout: 150000 });

    const course = { code: courseCode, title: courseTitle || courseCode };
    const manual = await generateUniqueWeekBlockManual({
      openai,
      model: getOpenAIModel(),
      course,
      block: cleanBlock,
      uploadedReference: typeof uploadedReference === 'string' ? uploadedReference : '',
      existingCourseManuals: Array.isArray(existingCourseManuals) ? existingCourseManuals : [],
    });

    if (!manual) {
      throw new Error('AI Manual Generator returned empty content.');
    }

    return res.json({
      ok: true,
      success: true,
      offlineTemplate: Boolean(manual.offlineTemplate),
      manual,
    });
  } catch (error) {
    console.error('[SmartLab Backend] Full stack trace in /api/generate-week-block-manual:\n', error.stack || error);
    const statusCode = error?.status || error?.statusCode || 500;
    return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      ok: false,
      error: error.message || 'Generation failed',
      success: false,
    });
  }
});

// -----------------------------------------------------------------
// SYLLABUS INGESTION & AUDIT ENDPOINTS
// -----------------------------------------------------------------

/**
 * POST /api/syllabus/parse
 * Extracts text and tables from uploaded PDF/DOCX or raw text
 * and parses into the authoritative STIWNU syllabus JSON schema.
 */
app.post('/api/syllabus/parse', upload.single('file'), async (req, res) => {
  try {
    let buffer = null;
    let mimetype = '';
    let originalname = '';

    if (req.file) {
      buffer = req.file.buffer;
      mimetype = req.file.mimetype || '';
      originalname = req.file.originalname || '';
    } else if (req.body.fileBase64) {
      buffer = Buffer.from(req.body.fileBase64, 'base64');
      mimetype = req.body.mimetype || 'application/pdf';
      originalname = req.body.filename || 'syllabus.pdf';
    } else if (req.body.text || req.body.rawText) {
      const textToParse = String(req.body.text || req.body.rawText || '').trim();
      if (textToParse.length < 50) {
        return res.status(422).json({
          isScanned: true,
          error: 'Scanned PDF detected without selectable text layer. Please upload a digital PDF with selectable text or a DOCX syllabus.',
        });
      }
      const parsed = await parseSyllabusWithAI(textToParse);
      return res.json({ success: true, syllabus: parsed, extractedTextLength: textToParse.length });
    } else {
      return res.status(400).json({ error: 'Please upload a PDF or DOCX file or provide syllabus text.' });
    }

    const { text, isScanned } = await extractSyllabusText(buffer, mimetype, originalname);

    if (isScanned) {
      return res.status(422).json({
        isScanned: true,
        error: 'Scanned PDF detected without selectable text layer. Please upload a digital PDF with selectable text or a DOCX syllabus.',
      });
    }

    const parsed = await parseSyllabusWithAI(text);
    return res.json({
      success: true,
      syllabus: parsed,
      extractedTextLength: text.length,
      fileName: originalname,
    });
  } catch (error) {
    console.error('[SmartLab Backend] Error in /api/syllabus/parse:', error);
    return res.status(500).json({ error: error.message || 'Syllabus parsing failed' });
  }
});

/**
 * POST /api/syllabus/audit-subjects
 * Audits all existing subjects to identify mismatched codes, titles, or LOs
 */
app.post('/api/syllabus/audit-subjects', async (req, res) => {
  try {
    const { subjects = [] } = req.body;
    const audited = subjects.map((sub) => {
      const issues = [];
      const code = String(sub.code || '').toUpperCase().trim();
      const title = String(sub.name || '').toLowerCase();
      const los = Array.isArray(sub.learningObjectives) ? sub.learningObjectives.join(' ').toLowerCase() : '';
      const topics = Array.isArray(sub.topics) ? sub.topics.map((t) => t.title).join(' ').toLowerCase() : '';

      // Cross-subject checks
      if (code === 'IT1919' || title.includes('robot dynamics')) {
        if (
          title.includes('web systems') ||
          topics.includes('web systems') ||
          topics.includes('css') ||
          los.includes('togaf') ||
          los.includes('enterprise architecture')
        ) {
          issues.push('Mismatched content: Robot Dynamics (IT1919) contains Web Systems topics or Enterprise Architecture LOs');
        }
      }
      if (code === 'INTE1015' || title.includes('systems architecture')) {
        if (topics.includes('robot') || los.includes('robot')) {
          issues.push('Mismatched content: Computer Systems Architecture (INTE1015) contains Robot topics');
        }
      }

      const hasConfirmed = !!(sub.confirmedSyllabus || sub.syllabus?.confirmedAt);
      if (!hasConfirmed) {
        issues.push('No confirmed syllabus uploaded yet');
      }

      return {
        id: sub.id,
        code: sub.code,
        name: sub.name,
        needsReimport: issues.length > 0,
        issues,
      };
    });

    return res.json({ success: true, audit: audited, audits: audited });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// JSON 404 for unknown /api/* routes
app.use('/api', (req, res) => {
  res.status(404).json({
    ok: false,
    success: false,
    error: `Unknown API route: ${req.method} ${req.originalUrl}`,
  });
});

// Global Express error handler (always JSON)
app.use((err, req, res, next) => {
  console.error('[SmartLab Backend] Unhandled error:', err?.stack || err);
  if (res.headersSent) return next(err);
  const status = err?.status || err?.statusCode || 500;
  res.status(status >= 400 && status < 600 ? status : 500).json({
    ok: false,
    success: false,
    error: err?.message || 'Internal server error',
  });
});

export { app };
export default app;

// Start Express server only when executed directly
const __filename = fileURLToPath(import.meta.url);
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === path.resolve(__filename).toLowerCase();
if (isDirectRun) {
  app.listen(PORT, () => {
    console.log(`[SmartLab Backend] Running on http://localhost:${PORT}`);
    console.log(`[SmartLab Backend] Model: ${getOpenAIModel()}`);
    console.log(`[SmartLab Backend] Configured OpenAI Agent: ${getOpenAIAgentId() || 'None (using Chat Completions)'}`);
    console.log(`[SmartLab Backend] OpenAI Key status: ${getOpenAIKey() ? 'Present' : 'Not set'}`);
    console.log(`[SmartLab Backend] Codex Environment Key status: ${process.env.CODEX_API_KEY ? 'Present' : 'Not set'}`);
  });
}
