import dotenv from 'dotenv';
import fs from 'fs';
import OpenAI from 'openai';
import {
  createAgentSession,
  connectAgentEnvironment,
  sanitize,
} from '../server/agentSession.js';

if (!fs.existsSync('.env.local')) {
  console.error('❌ .env.local not found.');
  process.exit(1);
}

dotenv.config({ path: '.env.local' });
const apiKey = process.env.OPENAI_API_KEY;
const agentId = process.env.OPENAI_AGENT_ID || 'agent_d6f3bb8574e34baf997f9216716f11105812941b99a74738a5';
const codexApiKey = process.env.CODEX_API_KEY;

console.log('====================================================');
console.log('🧪 LIVE OPENAI AGENT SESSION & ENVIRONMENT TEST');
console.log('====================================================\n');

console.log('1. Configuration Status:');
console.log('  • OPENAI_API_KEY:', apiKey ? `Present (length: ${apiKey.length})` : 'MISSING');
console.log('  • OPENAI_AGENT_ID:', agentId);
console.log('  • CODEX_API_KEY:', codexApiKey && codexApiKey.trim() ? `Present (length: ${codexApiKey.length})` : 'MISSING / EMPTY in .env.local');

async function runLiveTest() {
  if (!apiKey) {
    console.error('\n❌ ABORTED: Missing OPENAI_API_KEY in .env.local');
    process.exit(1);
  }

  const openai = new OpenAI({ apiKey });

  // Step 1: Create Managed Agent Session with self-hosted environment
  console.log('\n2. Initiating live OpenAI Agent Session creation...');
  console.log(`   Calling openai.beta.agents.sessions.create with agent_id: ${agentId} and environment: { type: 'self_hosted' }`);

  let sessionResult;
  try {
    sessionResult = await createAgentSession({
      openai,
      agentId,
      environmentConfig: {
        type: 'self_hosted',
        workspace_directory: process.cwd().replace(/\\/g, '/'),
      },
    });

    console.log('   ✅ Session created successfully!');
    console.log('   • Session ID:', sessionResult.sessionId);
    console.log('   • Session Status:', sessionResult.status);
    console.log('   • Environment Type:', sessionResult.environmentType);
    console.log('   • Environment ID (session.environment.id):', sessionResult.environmentId);
    console.log('   • Remote URL (session.environment.remote_url):', sessionResult.remoteUrl ? '[RETRIEVED]' : '[NONE]');
  } catch (err) {
    console.error('\n❌ Live Agent Session creation FAILED:');
    console.error('   Sanitized Error:', sanitize(err.message));
    if (err.status) console.error('   HTTP Status:', err.status);
    console.log('\n(Per instruction: Fallback generation is NOT used to mark this test as passed.)');
    return { success: false, phase: 'session_creation', error: err.message };
  }

  const { remoteUrl, environmentId } = sessionResult;

  if (!remoteUrl || !environmentId) {
    console.error('\n❌ FAILED: OpenAI Agents API did not return remote_url or environment.id in session response.');
    return { success: false, phase: 'environment_retrieval', sessionResult };
  }

  // Step 2: Environment Registration & Exec-Server Connection
  console.log('\n3. Connecting self-hosted environment to remote URL via codex exec-server...');
  console.log(`   Remote URL: ${remoteUrl.replace(/:[^:@]+@/, ':***@').split('?')[0]}`);
  console.log(`   Environment ID: ${environmentId}`);

  if (!codexApiKey || !codexApiKey.trim()) {
    console.error('\n❌ FAILED: CODEX_API_KEY is not configured in .env.local (currently empty).');
    console.error('   Please provide a valid restricted Environment API Key for CODEX_API_KEY in .env.local to complete the remote registration.');
    return { success: false, phase: 'exec_server_connection', error: 'CODEX_API_KEY is missing' };
  }

  try {
    const connectionResult = await connectAgentEnvironment({
      remoteUrl,
      environmentId,
      codexApiKey,
      name: 'smartlab-live-test-env',
    });

    console.log('   ✅ Environment registered & exec-server connected successfully!');
    console.log('   • Connection Status:', connectionResult.status);
    console.log('   • Process PID:', connectionResult.pid || 'N/A');
    return { success: true, sessionResult, connectionResult };
  } catch (connErr) {
    console.error('\n❌ Environment connection FAILED:');
    console.error('   Sanitized Error:', sanitize(connErr.message));
    return { success: false, phase: 'exec_server_connection', error: connErr.message };
  }
}

runLiveTest().then((res) => {
  console.log('\n====================================================');
  if (res && res.success) {
    console.log('🎉 LIVE TEST PASSED: Agent Session & Environment connected!');
  } else {
    console.log(`⚠️ LIVE TEST ENDED WITH STATUS: ${res?.phase || 'FAILED'}`);
  }
  console.log('====================================================');
  process.exit(res && res.success ? 0 : 1);
});
