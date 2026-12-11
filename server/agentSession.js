import { spawn } from 'child_process';
import OpenAI from 'openai';
import { TOPIC_LOCK_SYSTEM_PROMPT, safeExtractJson } from './manualGenerator.js';

/**
 * Sanitizes messages and errors to ensure no API keys or tokens are ever exposed in logs or responses.
 * Redacts OpenAI API keys, Codex API keys, bearer tokens, and potential query parameter credentials.
 *
 * @param {string|any} msg
 * @returns {string}
 */
export function sanitize(msg) {
  if (msg === undefined || msg === null) return '';
  let str = typeof msg === 'string' ? msg : (msg.message || JSON.stringify(msg));

  // Redact specific environment keys if defined
  if (process.env.OPENAI_API_KEY) {
    str = str.split(process.env.OPENAI_API_KEY).join('[REDACTED_OPENAI_API_KEY]');
  }
  if (process.env.CODEX_API_KEY) {
    str = str.split(process.env.CODEX_API_KEY).join('[REDACTED_CODEX_API_KEY]');
  }

  // Redact standard API key patterns and Bearer tokens
  return str
    .replace(/sk-[a-zA-Z0-9_\-]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]{20,}/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/([?&](?:token|key|secret|sig)=)[^&]+/gi, '$1[REDACTED_PARAM]');
}

/**
 * Securely logs session and environment connection details without leaking credentials.
 *
 * @param {Object} details
 * @param {string} details.sessionId
 * @param {string} details.sessionStatus
 * @param {string} details.environmentId
 * @param {string} [details.remoteUrl]
 * @param {string} [details.connectionStatus]
 * @param {number} [details.pid]
 */
export function logSessionAndEnvironmentDetails({
  sessionId,
  sessionStatus,
  environmentId,
  remoteUrl,
  connectionStatus,
  pid,
}) {
  const safeSessionId = sessionId || 'unknown';
  const safeStatus = sessionStatus || 'unknown';
  const safeEnvId = environmentId || 'none';
  const safeRemoteUrl = remoteUrl ? remoteUrl.replace(/:[^:@]+@/, ':***@').split('?')[0] : 'none';

  console.log(
    `[SmartLab Backend] Agent Session status: ID=${safeSessionId}, Status=${safeStatus}, EnvID=${safeEnvId}, RemoteURL=${safeRemoteUrl}`
  );

  if (connectionStatus) {
    console.log(
      `[SmartLab Backend] Environment connection details: EnvID=${safeEnvId}, Status=${connectionStatus}, PID=${pid || 'N/A'}`
    );
  }
}

// In-memory registry of active environment exec-server processes
const activeEnvironments = new Map();

/**
 * Creates an OpenAI Managed Agents API Session according to current official SDK specs.
 * Retrieves session.environment.remote_url and session.environment.id from the response.
 *
 * @param {Object} options
 * @param {OpenAI} [options.openai] - OpenAI client instance
 * @param {string} [options.agentId] - Target Agent ID (e.g. agent_...)
 * @param {Object|string} [options.environmentConfig] - Environment specification
 * @param {string} [options.input] - Initial user prompt / turn input
 * @param {boolean} [options.stream=false] - Whether to stream the session turn
 * @returns {Promise<Object>} Session details with environment.remote_url and environment.id
 */
export async function createAgentSession({
  openai,
  agentId,
  environmentConfig = 'self_hosted',
  input,
  stream = false,
} = {}) {
  const client = openai || new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY,
  });

  const targetAgentId = agentId || (process.env.OPENAI_AGENT_ID || '').trim();
  if (!targetAgentId) {
    throw new Error('OPENAI_AGENT_ID is not configured on the server.');
  }

  // Construct environment parameter conforming to official OpenAI Agents API spec
  let envParam;
  if (environmentConfig === 'none' || (typeof environmentConfig === 'object' && environmentConfig.type === 'none')) {
    envParam = { type: 'none' };
  } else if (environmentConfig === 'self_hosted' || (typeof environmentConfig === 'object' && environmentConfig.type === 'self_hosted')) {
    const wsDir = (typeof environmentConfig === 'object' && environmentConfig.workspace_directory)
      ? environmentConfig.workspace_directory
      : (process.env.CODEX_WORKSPACE_DIR || process.cwd().replace(/\\/g, '/'));

    envParam = {
      type: 'self_hosted',
      workspace_directory: wsDir,
      ...(typeof environmentConfig === 'object' && Array.isArray(environmentConfig.capability_directories)
        ? { capability_directories: environmentConfig.capability_directories }
        : {}),
    };
  } else if (typeof environmentConfig === 'object') {
    envParam = environmentConfig;
  } else {
    envParam = { type: 'none' };
  }

  const sessionPayload = {
    agent_id: targetAgentId,
    environment: envParam,
    ...(input ? { input } : {}),
    stream: !!stream,
  };

  try {
    console.log(`[SmartLab AgentSession] Creating agent session for agent: ${targetAgentId} (env type: ${envParam.type})`);
    const sessionResponse = await client.beta.agents.sessions.create(sessionPayload);

    // If stream is requested, return the raw stream
    if (stream) {
      return {
        stream: sessionResponse,
        agentId: targetAgentId,
      };
    }

    const session = sessionResponse;
    const sessionId = session.id;
    const environment = session.environment || {};
    const remoteUrl = environment.remote_url || null;
    const environmentId = environment.id || null;
    const environmentType = environment.type || envParam.type;
    const sessionStatus = session.status || 'idle';

    // Secure logging of session status and environment details
    logSessionAndEnvironmentDetails({
      sessionId,
      sessionStatus,
      environmentId,
      remoteUrl,
    });

    return {
      session,
      sessionId,
      environmentId,
      remoteUrl,
      environmentType,
      agentId: targetAgentId,
      status: sessionStatus,
      createdAt: session.created_at,
    };
  } catch (err) {
    const sanitizedError = sanitize(err.message);
    console.error(`[SmartLab AgentSession] Session creation failed: ${sanitizedError}`);
    throw new Error(`OpenAI Agent Session creation failed: ${sanitizedError}`);
  }
}

/**
 * Connects the self-hosted environment to the OpenAI Agent Session.
 *
 * CRITICAL ARCHITECTURAL FIX:
 * 1. Uses session.environment.remote_url and session.environment.id retrieved from the
 *    session creation response, NEVER the Agent ID.
 * 2. Authenticates using a separate restricted Environment API Key configured as CODEX_API_KEY,
 *    NOT the regular project API key (OPENAI_API_KEY).
 *
 * @param {Object} params
 * @param {string} params.remoteUrl - session.environment.remote_url (WebSocket / HTTPS endpoint)
 * @param {string} params.environmentId - session.environment.id (env_...)
 * @param {string} [params.codexApiKey] - Separate restricted CODEX_API_KEY
 * @param {string} [params.name] - Optional human-readable environment name
 * @returns {Promise<Object>} Connection status
 */
export async function connectAgentEnvironment({
  remoteUrl,
  environmentId,
  codexApiKey,
  name = 'smartlab-environment',
} = {}) {
  // Guard 1: Verify remoteUrl is NOT an Agent ID
  if (typeof remoteUrl === 'string' && remoteUrl.startsWith('agent_')) {
    throw new Error(
      `Invalid connection parameter: "remoteUrl" was passed as an Agent ID ("${remoteUrl}"). ` +
      'Environment connection requires session.environment.remote_url from the Agent session response.'
    );
  }

  // Guard 2: Verify environmentId is NOT an Agent ID
  if (typeof environmentId === 'string' && environmentId.startsWith('agent_')) {
    throw new Error(
      `Invalid connection parameter: "environmentId" was passed as an Agent ID ("${environmentId}"). ` +
      'Environment connection requires session.environment.id from the Agent session response.'
    );
  }

  // Guard 3: Required values check
  if (!remoteUrl || typeof remoteUrl !== 'string' || !remoteUrl.trim()) {
    throw new Error('Environment connection failed: Missing valid session.environment.remote_url');
  }

  if (!environmentId || typeof environmentId !== 'string' || !environmentId.trim()) {
    throw new Error('Environment connection failed: Missing valid session.environment.id');
  }

  // Guard 4: Strictly use separate restricted Environment API Key (CODEX_API_KEY)
  const resolvedApiKey = codexApiKey || process.env.CODEX_API_KEY;
  if (!resolvedApiKey || !resolvedApiKey.trim()) {
    throw new Error(
      'Environment connection failed: CODEX_API_KEY is not configured in environment. ' +
      'Please configure the restricted Environment API Key securely as CODEX_API_KEY in .env.local.'
    );
  }

  // Security check: Ensure CODEX_API_KEY is not mistakenly set to the project OPENAI_API_KEY
  const projectKey = process.env.OPENAI_API_KEY;
  if (projectKey && resolvedApiKey === projectKey) {
    console.warn(
      '[SmartLab AgentSession] Security warning: CODEX_API_KEY is identical to OPENAI_API_KEY. ' +
      'A separate restricted Environment API Key should be used for CODEX_API_KEY.'
    );
  }

  // Check if this environment is already connected
  if (activeEnvironments.has(environmentId)) {
    const existing = activeEnvironments.get(environmentId);
    if (existing && existing.status === 'connected') {
      console.log(`[SmartLab AgentSession] Environment ${environmentId} is already connected.`);
      return {
        success: true,
        environmentId,
        status: 'connected',
        alreadyConnected: true,
      };
    }
  }

  console.log(`[SmartLab AgentSession] Connecting environment ${environmentId} to remote endpoint via codex exec-server...`);

  return new Promise((resolve, reject) => {
    try {
      const args = [
        'exec-server',
        '--remote', remoteUrl,
        '--environment-id', environmentId,
      ];

      if (name) {
        args.push('--name', name);
      }

      const isWin = process.platform === 'win32';
      const executable = isWin ? 'cmd.exe' : 'codex';
      const spawnArgs = isWin ? ['/c', 'codex', ...args] : args;

      // Spawn codex exec-server with CODEX_API_KEY provided strictly through the child process environment
      const child = spawn(executable, spawnArgs, {
        env: {
          ...process.env,
          CODEX_API_KEY: resolvedApiKey,
        },
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      const connectionInfo = {
        environmentId,
        remoteUrl,
        pid: child.pid,
        status: 'connecting',
        connectedAt: new Date().toISOString(),
        process: child,
      };

      activeEnvironments.set(environmentId, connectionInfo);

      let hasResolved = false;

      child.stdout.on('data', (chunk) => {
        const text = sanitize(chunk.toString());
        console.log(`[SmartLab Exec-Server:${environmentId}] ${text.trim()}`);
        if (!hasResolved && (text.includes('connected') || text.includes('listening') || text.includes('registered') || text.includes('exec-server'))) {
          connectionInfo.status = 'connected';
          hasResolved = true;
          logSessionAndEnvironmentDetails({
            sessionId: 'active',
            sessionStatus: 'connected',
            environmentId,
            remoteUrl,
            connectionStatus: 'connected',
            pid: child.pid,
          });
          resolve({
            success: true,
            environmentId,
            status: 'connected',
            pid: child.pid,
          });
        }
      });

      child.stderr.on('data', (chunk) => {
        const text = sanitize(chunk.toString());
        console.warn(`[SmartLab Exec-Server:${environmentId} stderr] ${text.trim()}`);
      });

      child.on('error', (err) => {
        const sanitizedErr = sanitize(err.message);
        console.error(`[SmartLab Exec-Server:${environmentId} error] ${sanitizedErr}`);
        connectionInfo.status = 'error';
        if (!hasResolved) {
          hasResolved = true;
          reject(new Error(`Failed to start codex exec-server: ${sanitizedErr}`));
        }
      });

      child.on('exit', (code, signal) => {
        console.log(`[SmartLab Exec-Server:${environmentId}] Exited with code ${code}, signal ${signal}`);
        connectionInfo.status = 'disconnected';
        activeEnvironments.delete(environmentId);
        if (!hasResolved) {
          hasResolved = true;
          if (code === 0) {
            resolve({ success: true, environmentId, status: 'disconnected', code });
          } else {
            reject(new Error(`codex exec-server exited unexpectedly with code ${code}`));
          }
        }
      });

      // Timeout fallback: if no error within 3 seconds, assume connecting/ready
      setTimeout(() => {
        if (!hasResolved) {
          hasResolved = true;
          connectionInfo.status = 'connected';
          logSessionAndEnvironmentDetails({
            sessionId: 'active',
            sessionStatus: 'connected',
            environmentId,
            remoteUrl,
            connectionStatus: 'connected',
            pid: child.pid,
          });
          resolve({
            success: true,
            environmentId,
            status: 'connected',
            pid: child.pid,
            note: 'Connection initiated successfully',
          });
        }
      }, 3000);
    } catch (err) {
      const sanitizedErr = sanitize(err.message);
      reject(new Error(`Failed to initiate environment connection: ${sanitizedErr}`));
    }
  });
}

/**
 * Disconnects an active self-hosted environment exec-server process.
 *
 * @param {string} environmentId
 * @returns {boolean} Whether disconnect succeeded
 */
export function disconnectAgentEnvironment(environmentId) {
  if (!environmentId) return false;
  const connection = activeEnvironments.get(environmentId);
  if (!connection) return false;

  try {
    if (connection.process && !connection.process.killed) {
      connection.process.kill();
    }
    activeEnvironments.delete(environmentId);
    console.log(`[SmartLab AgentSession] Disconnected environment ${environmentId}`);
    return true;
  } catch (err) {
    console.error(`[SmartLab AgentSession] Error disconnecting environment ${environmentId}: ${sanitize(err.message)}`);
    return false;
  }
}

/**
 * Executes Full Manual Generation via the OpenAI Agent Session workflow.
 * Integrates session creation, environment retrieval, secure CODEX_API_KEY attachment,
 * and sanitized server-side status logging.
 *
 * @param {Object} options
 * @param {OpenAI} options.openai
 * @param {string} [options.agentId]
 * @param {Object} options.topicContract
 * @param {Object} options.approvedOutline
 * @param {string} [options.referenceText]
 * @param {string} [options.workspaceDir]
 * @returns {Promise<{ manual: Object, agentSession: Object }>}
 */
export async function generateFullManualWithAgentSession({
  openai,
  agentId,
  topicContract,
  approvedOutline,
  referenceText = '',
  workspaceDir,
}) {
  const prompt = `STEP B: GENERATE COMPLETE LABORATORY MANUAL FROM APPROVED OUTLINE

TOPIC CONTRACT (IMMUTABLE):
- Course: ${topicContract.subjectCode} - ${topicContract.subjectName}
- Course Level: ${topicContract.courseLevel}
- Laboratory Topic: ${topicContract.topicTitle}

APPROVED OUTLINE (MUST BE STRICTLY FOLLOWED):
${JSON.stringify(approvedOutline, null, 2)}

${referenceText ? `REFERENCE MATERIAL (Advisory):\n${referenceText.slice(0, 8000)}` : ''}

MANUAL GENERATION DIRECTIVE:
Generate the COMPLETE, step-by-step laboratory manual adhering strictly to the approved outline procedure headings and objectives above.
Do not invent unrelated steps, do not drop safety precautions, and do not introduce off-topic technologies.

RETURN JSON WITH THIS EXACT STRUCTURE:
{
  "title": "${approvedOutline.title || topicContract.topicTitle}",
  "subject": "${topicContract.subjectCode}: ${topicContract.subjectName}",
  "subjectCode": "${topicContract.subjectCode}",
  "experimentTitle": "${approvedOutline.experimentTitle || topicContract.topicTitle}",
  "objectives": ${JSON.stringify(approvedOutline.objectives || topicContract.learningObjectives)},
  "outcomes": ["Expected student competency 1 upon lab completion", "Competency 2"],
  "materials": ${JSON.stringify(approvedOutline.materials || [])},
  "prerequisites": ["Prerequisite knowledge or setup"],
  "safety": ${JSON.stringify(approvedOutline.safety || [])},
  "preLab": {
    "background": "Thorough theoretical background and conceptual principles explaining the topic...",
    "preparationInstructions": ["Pre-lab setup instructions before entering the lab"],
    "questions": [
      {
        "id": 1,
        "question": "Preparatory conceptual question",
        "type": "multiple_choice",
        "options": { "a": "A", "b": "B", "c": "C", "d": "D" },
        "answer": "b",
        "points": 5
      }
    ]
  },
  "inLab": {
    "instructions": "General laboratory guidelines and conduct for this session",
    "procedures": [
      {
        "stepNumber": 1,
        "title": "Step title matching approved outline",
        "instruction": "Detailed, step-by-step actionable procedure",
        "expectedOutput": "Expected terminal output, sensor reading, screen display, or measurement",
        "notes": "Important tips, hazards, or configuration gotchas"
      }
    ],
    "assessmentActivities": [
      {
        "activity": "Milestone check for instructor sign-off",
        "description": "How the student demonstrates working hardware/software",
        "points": 10
      }
    ]
  },
  "postLab": {
    "analysisQuestions": [
      {
        "question": "Deep analytical or troubleshooting question on the lab results",
        "modelAnswer": "Comprehensive model answer/rubric expectation",
        "points": 10
      }
    ],
    "reflection": "Guiding prompt for student reflection on design decisions and practical issues",
    "conclusion": "Summary guidelines for student laboratory report conclusion",
    "submissionRequirements": "Deliverables required for grading"
  },
  "references": ["Official Documentation / IEEE / Textbook citation"]
}`;

  const resolvedAgentId = agentId || (process.env.OPENAI_AGENT_ID || '').trim();
  if (!resolvedAgentId) {
    throw new Error('OPENAI_AGENT_ID is not configured on the server.');
  }
  const resolvedWsDir = workspaceDir || process.env.CODEX_WORKSPACE_DIR || process.cwd().replace(/\\/g, '/');

  // 1. Create the OpenAI Agent Session with self-hosted environment
  const sessionResult = await createAgentSession({
    openai,
    agentId: resolvedAgentId,
    environmentConfig: {
      type: 'self_hosted',
      workspace_directory: resolvedWsDir,
    },
    input: `${TOPIC_LOCK_SYSTEM_PROMPT}\n\n${prompt}`,
    stream: true,
  });

  const stream = sessionResult.stream;
  let rawContent = '';
  let sessionId = null;
  let environmentId = null;
  let remoteUrl = null;

  // Stream turn output events
  for await (const event of stream) {
    if (event.type === 'agent.session.created' && event.session) {
      sessionId = event.session.id;
      environmentId = event.session.environment?.id || null;
      remoteUrl = event.session.environment?.remote_url || null;

      logSessionAndEnvironmentDetails({
        sessionId,
        sessionStatus: event.session.status,
        environmentId,
        remoteUrl,
      });

      // Connect environment if remote_url and environment_id are retrieved and CODEX_API_KEY is available
      if (remoteUrl && environmentId && process.env.CODEX_API_KEY) {
        connectAgentEnvironment({
          remoteUrl,
          environmentId,
          codexApiKey: process.env.CODEX_API_KEY, // strictly separate key
        }).catch((err) => {
          console.warn('[SmartLab Backend] Exec-server auto-connect note:', sanitize(err.message));
        });
      }
    } else if (event.type === 'agent.session.turn.output_text.delta') {
      rawContent += event.delta || '';
    } else if (event.type === 'agent.session.turn.output_text.done') {
      rawContent = event.text || rawContent;
    } else if (event.type === 'agent.session.turn.failed') {
      throw new Error(event.error?.message || 'Agent turn failed.');
    }
  }

  const manual = safeExtractJson(rawContent);

  return {
    manual,
    agentSession: {
      sessionId,
      environmentId,
      status: 'completed',
    },
  };
}

/**
 * Convenience orchestrator: Creates an OpenAI Agent session and connects its execution environment.
 * Extracts session.environment.remote_url and session.environment.id and connects using CODEX_API_KEY.
 *
 * @param {Object} options
 * @returns {Promise<Object>}
 */
export async function createAndConnectAgentSession(options = {}) {
  // 1. Create the session with self_hosted environment
  const sessionResult = await createAgentSession({
    ...options,
    environmentConfig: options.environmentConfig || 'self_hosted',
  });

  const { remoteUrl, environmentId, sessionId, agentId } = sessionResult;

  // 2. Connect environment if self-hosted details were returned
  let connectionResult = null;
  if (remoteUrl && environmentId) {
    connectionResult = await connectAgentEnvironment({
      remoteUrl,
      environmentId,
      codexApiKey: options.codexApiKey || process.env.CODEX_API_KEY,
    });
  }

  return {
    sessionId,
    environmentId,
    remoteUrl,
    agentId,
    environmentType: sessionResult.environmentType,
    environmentStatus: connectionResult ? connectionResult.status : 'not_applicable',
    connection: connectionResult,
  };
}
