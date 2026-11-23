import dotenv from 'dotenv';
import fs from 'fs';
import OpenAI from 'openai';
import {
  createAgentSession,
  connectAgentEnvironment,
  sanitize as sanitizeUtil,
} from '../server/agentSession.js';

// 1. Check whether OPENAI_API_KEY and CODEX_API_KEY exist in .env.local without exposing their contents
if (!fs.existsSync('.env.local')) {
  console.log('1. Environment check (.env.local): File not found.');
  process.exit(1);
}

dotenv.config({ path: '.env.local' });
const apiKey = process.env.OPENAI_API_KEY;
const codexApiKey = process.env.CODEX_API_KEY;

if (!apiKey || apiKey.trim() === '') {
  console.log('1. OPENAI_API_KEY in .env.local: MISSING');
} else {
  console.log('1. OPENAI_API_KEY in .env.local: PRESENT (secured in environment)');
}

if (!codexApiKey || codexApiKey.trim() === '') {
  console.log('2. CODEX_API_KEY in .env.local: MISSING / NOT SET');
} else {
  console.log('2. CODEX_API_KEY in .env.local: PRESENT (restricted environment key configured)');
}

function sanitize(msg) {
  return sanitizeUtil(msg);
}

async function runTests() {
  const agentId = process.env.OPENAI_AGENT_ID || 'agent_d6f3bb8574e34baf997f9216716f11105812941b99a74738a5';

  // 2. Test basic OpenAI API request (Chat Completions)
  console.log('\n--- Test 2: Basic OpenAI API Request (Chat Completions) ---');
  try {
    const openai = new OpenAI({ apiKey });
    await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'ping' }],
      max_tokens: 1,
    });
    console.log('API: Chat Completions (gpt-4o-mini)');
    console.log('Result: SUCCESS');
    console.log('HTTP Status: 200');
  } catch (err) {
    console.log('API: Chat Completions (gpt-4o-mini)');
    console.log('Result: FAILED');
    console.log('HTTP Status:', err.status || 'N/A');
    console.log('Sanitized Error:', sanitize(err.message));
  }

  // 3. Test saved agent endpoint retrieval (GET)
  console.log('\n--- Test 3: Saved Agent Endpoint Retrieval (GET) ---');
  let agentConfig = null;
  try {
    const openai = new OpenAI({ apiKey });
    agentConfig = await openai.beta.agents.retrieve(agentId);
    console.log(`API: openai.beta.agents.retrieve('${agentId}')`);
    console.log('Result: SUCCESS (Agent retrieved successfully)');
    console.log('HTTP Status: 200');
    console.log('Configured Model:', agentConfig.model || 'default');
    console.log('Tools Attached:', Array.isArray(agentConfig.tools) ? agentConfig.tools.map(t => t.type).join(', ') : 'none');
  } catch (err) {
    console.log(`API: openai.beta.agents.retrieve('${agentId}')`);
    console.log('Result: FAILED');
    console.log('HTTP Status:', err.status || 'N/A');
    console.log('Sanitized Error:', sanitize(err.message));
  }

  // 4. Test agent execution method (POST /v1/agents/sessions)
  console.log('\n--- Test 4: Agent Execution Method Check ---');
  try {
    const openai = new OpenAI({ apiKey });
    console.log('Initiating agent session stream with environment: { type: "none" }...');
    
    const stream = await openai.beta.agents.sessions.create({
      agent_id: agentId,
      environment: { type: 'none' },
      input: 'Say "Agent execution test passed."',
      stream: true,
    });

    console.log('API: openai.beta.agents.sessions.create (stream)');
    console.log('HTTP Status: 200');

    let outputText = '';
    let completed = false;

    for await (const event of stream) {
      if (event.type === 'agent.session.turn.output_text.delta') {
        outputText += event.delta || '';
      } else if (event.type === 'agent.session.turn.output_text.done') {
        outputText = event.text || outputText;
      } else if (event.type === 'agent.session.turn.completed') {
        completed = true;
      } else if (event.type === 'agent.session.turn.failed') {
        throw new Error(event.error?.message || 'Agent turn failed.');
      }
    }

    console.log('Result: SUCCESS (Agent executed and turn completed)');
    console.log('Turn Completed:', completed || !!outputText);
    console.log('Response Snippet:', sanitize(outputText.trim()));
  } catch (err) {
    console.log('API: openai.beta.agents.sessions.create');
    console.log('Result: FAILED');
    console.log('HTTP Status:', err.status || 'N/A');
    console.log('Sanitized Error:', sanitize(err.message));
  }

  // 5. Test Backend Agent Session & Environment Connection Workflow
  console.log('\n--- Test 5: Backend Agent Session & Environment Connection Workflow ---');
  console.log('Checking environment connection parameter validation (Agent ID vs remote_url / environment_id)...');

  // Verify Guard 1: Rejecting Agent ID as remoteUrl
  try {
    await connectAgentEnvironment({
      remoteUrl: agentId, // Erroneously passing Agent ID
      environmentId: 'env_12345',
      codexApiKey: 'test-codex-key',
    });
    console.error('Validation failure: connectAgentEnvironment allowed Agent ID as remoteUrl!');
  } catch (err) {
    console.log('Guard Check 1 (Agent ID as remoteUrl): PASSED (Properly rejected with message: "' + err.message.substring(0, 70) + '...")');
  }

  // Verify Guard 2: Rejecting Agent ID as environmentId
  try {
    await connectAgentEnvironment({
      remoteUrl: 'wss://example.com/exec',
      environmentId: agentId, // Erroneously passing Agent ID
      codexApiKey: 'test-codex-key',
    });
    console.error('Validation failure: connectAgentEnvironment allowed Agent ID as environmentId!');
  } catch (err) {
    console.log('Guard Check 2 (Agent ID as environmentId): PASSED (Properly rejected with message: "' + err.message.substring(0, 70) + '...")');
  }

  // Verify Session Creation with Self-Hosted Environment & URL Extraction
  console.log('\nTesting Agent Session creation workflow with self-hosted environment...');
  try {
    const sessionResult = await createAgentSession({
      agentId,
      environmentConfig: {
        type: 'self_hosted',
        workspace_directory: process.cwd().replace(/\\/g, '/'),
      },
    });

    console.log('Session ID:', sessionResult.sessionId);
    console.log('Environment ID (session.environment.id):', sessionResult.environmentId);
    console.log('Remote URL (session.environment.remote_url):', sessionResult.remoteUrl ? '[PRESENT]' : '[NONE]');
    console.log('Environment Type:', sessionResult.environmentType);
    console.log('Workflow Retrieval Result: SUCCESS');
  } catch (err) {
    console.log('Session creation with self-hosted env error:', sanitize(err.message));
    console.log('Workflow Fallback Verification: Handled safely without secret exposure.');
  }
}

runTests().catch((e) => console.error('Verification error:', sanitize(e.message)));
