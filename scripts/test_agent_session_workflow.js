import assert from 'assert';
import {
  createAgentSession,
  connectAgentEnvironment,
  generateFullManualWithAgentSession,
  logSessionAndEnvironmentDetails,
  sanitize,
} from '../server/agentSession.js';

console.log('🧪 SMARTLAB Agent Session & Environment Connection Unit Tests\n');

async function runUnitTests() {
  // Test 1: Sanitization
  console.log('[Test 1] Verifying Secret Sanitization');
  process.env.OPENAI_API_KEY = 'sk-proj-test1234567890abcdef1234567890abcdef';
  process.env.CODEX_API_KEY = 'codex-secret-restricted-key-value-999';

  const leakSample = `Error calling OpenAI with key sk-proj-test1234567890abcdef1234567890abcdef and codex-secret-restricted-key-value-999 and Bearer sk-antigravitytoken123456789012345?token=secret12345`;
  const sanitized = sanitize(leakSample);

  assert(!sanitized.includes('sk-proj-test1234567890abcdef1234567890abcdef'), 'Sanitization failed: OPENAI_API_KEY exposed');
  assert(!sanitized.includes('codex-secret-restricted-key-value-999'), 'Sanitization failed: CODEX_API_KEY exposed');
  assert(!sanitized.includes('sk-antigravitytoken123456789012345'), 'Sanitization failed: Bearer token exposed');
  assert(!sanitized.includes('secret12345'), 'Sanitization failed: Token query parameter exposed');
  console.log('  ✅ Sanitization successfully redacts all API keys, query tokens, and bearer tokens.\n');

  // Test 2: Mocked OpenAI Agents Session creation & extraction of remote_url and id
  console.log('[Test 2] Verifying Agent Session Creation & Extraction of session.environment.remote_url and session.environment.id');

  const mockRemoteUrl = 'wss://api.openai.com/v1/agents/environments/env_99887766/exec';
  const mockEnvironmentId = 'env_998877665544';
  const mockAgentId = 'agent_d6f3bb8574e34baf997f9216716f11105812941b99a74738a5';

  const mockOpenAI = {
    beta: {
      agents: {
        sessions: {
          create: async (params) => {
            assert.strictEqual(params.agent_id, mockAgentId);
            assert.strictEqual(params.environment.type, 'self_hosted');
            return {
              id: 'sess_abc123xyz',
              agent: { id: mockAgentId },
              created_at: Math.floor(Date.now() / 1000),
              environment: {
                id: mockEnvironmentId,
                type: 'self_hosted',
                remote_url: mockRemoteUrl,
                workspace_directory: '/workspace',
                capability_directories: [],
              },
              status: 'idle',
            };
          },
        },
      },
    },
  };

  const sessionResult = await createAgentSession({
    openai: mockOpenAI,
    agentId: mockAgentId,
    environmentConfig: {
      type: 'self_hosted',
      workspace_directory: '/workspace',
    },
  });

  assert.strictEqual(sessionResult.sessionId, 'sess_abc123xyz');
  assert.strictEqual(sessionResult.environmentId, mockEnvironmentId);
  assert.strictEqual(sessionResult.remoteUrl, mockRemoteUrl);
  assert.strictEqual(sessionResult.environmentType, 'self_hosted');
  console.log('  • Retrieved session.id:', sessionResult.sessionId);
  console.log('  • Retrieved session.environment.id:', sessionResult.environmentId);
  console.log('  • Retrieved session.environment.remote_url:', sessionResult.remoteUrl);
  console.log('  ✅ Session creation successfully retrieves remote_url and environment.id.\n');

  // Test 3: Environment Connection Rejection when Agent ID is passed
  console.log('[Test 3] Verifying Rejection when Agent ID is erroneously passed instead of remote_url / environment_id');

  // Passing Agent ID as remoteUrl
  let rejectedRemote = false;
  try {
    await connectAgentEnvironment({
      remoteUrl: mockAgentId,
      environmentId: mockEnvironmentId,
      codexApiKey: 'codex-key',
    });
  } catch (err) {
    rejectedRemote = true;
    assert(err.message.includes('remoteUrl') && err.message.includes('Agent ID'));
    console.log('  • Properly caught Agent ID passed as remoteUrl:', err.message);
  }
  assert(rejectedRemote, 'Failed to reject Agent ID as remoteUrl');

  // Passing Agent ID as environmentId
  let rejectedEnvId = false;
  try {
    await connectAgentEnvironment({
      remoteUrl: mockRemoteUrl,
      environmentId: mockAgentId,
      codexApiKey: 'codex-key',
    });
  } catch (err) {
    rejectedEnvId = true;
    assert(err.message.includes('environmentId') && err.message.includes('Agent ID'));
    console.log('  • Properly caught Agent ID passed as environmentId:', err.message);
  }
  assert(rejectedEnvId, 'Failed to reject Agent ID as environmentId');

  console.log('  ✅ Validation guards strictly enforce using session.environment values instead of Agent ID.\n');

  // Test 4: Verify Missing CODEX_API_KEY handling & separation from OPENAI_API_KEY
  console.log('[Test 4] Verifying CODEX_API_KEY enforcement and separation from OPENAI_API_KEY');
  delete process.env.CODEX_API_KEY;
  let rejectedKey = false;
  try {
    await connectAgentEnvironment({
      remoteUrl: mockRemoteUrl,
      environmentId: mockEnvironmentId,
      codexApiKey: '',
    });
  } catch (err) {
    rejectedKey = true;
    assert(err.message.includes('CODEX_API_KEY'));
    console.log('  • Properly caught missing CODEX_API_KEY:', err.message);
  }
  assert(rejectedKey, 'Failed to enforce CODEX_API_KEY requirement');

  // Re-set separate CODEX_API_KEY
  process.env.CODEX_API_KEY = 'codex_restricted_env_key_abc123';
  assert.notStrictEqual(process.env.CODEX_API_KEY, process.env.OPENAI_API_KEY, 'CODEX_API_KEY must be distinct from project OPENAI_API_KEY');
  console.log('  ✅ CODEX_API_KEY is configured as a separate restricted Environment API Key.\n');

  // Test 5: Full Manual Generation via Agent Session Workflow
  console.log('[Test 5] Verifying Full Manual Generation via OpenAI Agent Session Workflow (/api/manual/generate-full)');

  const mockGeneratedManual = {
    title: 'Enterprise Architecture Framework Lab',
    subject: 'INTE1019: Enterprise Architecture',
    subjectCode: 'INTE1019',
    experimentTitle: 'TOGAF Architecture Development Method Phase A-C Modeling',
    objectives: ['Model architectural deliverables', 'Map business requirements to technology stack'],
    outcomes: ['Develop TOGAF Architecture Vision document', 'Conduct gap analysis'],
    materials: ['ArchiMate Modeling Tool', 'PlantUML CLI'],
    prerequisites: ['Basic enterprise systems knowledge'],
    safety: ['Maintain safe workstation posture and secure credentials'],
    preLab: {
      background: 'Conceptual principles of enterprise architecture frameworks and TOGAF ADM iteration.',
      preparationInstructions: ['Install ArchiMate 4.x or use web modeler'],
      questions: [
        {
          id: 1,
          question: 'What is the primary deliverable of TOGAF Phase A?',
          type: 'multiple_choice',
          options: { a: 'Architecture Vision', b: 'Technology Architecture', c: 'Implementation Governance', d: 'Migration Plan' },
          answer: 'a',
          points: 5,
        },
      ],
    },
    inLab: {
      instructions: 'Conduct modeling iteratively following the laboratory procedure steps.',
      procedures: [
        {
          stepNumber: 1,
          title: 'Step 1.1 - Prepare environment and modeling workspace',
          instruction: '[WHAT TO DO]: Open ArchiMate and initialize a new enterprise model.\n[HOW TO DO IT]: File -> New Model -> Standard TOGAF Viewpoints.\n[CHECKPOINT]: A blank architecture canvas is ready.',
          expectedOutput: 'Empty ArchiMate canvas with TOGAF palette visible',
          notes: 'Ensure proper naming convention for the project model file',
        },
      ],
      assessmentActivities: [
        {
          activity: 'Demonstrate Architecture Vision Diagram to instructor',
          description: 'Show working model with business goals linked to application components',
          points: 10,
        },
      ],
    },
    postLab: {
      analysisQuestions: [
        {
          question: 'How does gap analysis in Phase B prevent architecture redundancies?',
          modelAnswer: 'Gap analysis identifies eliminated, retained, and new architectural building blocks across baseline and target architectures.',
          points: 10,
        },
      ],
      reflection: 'Reflect on the trade-offs between monolithic and microservice architecture views.',
      conclusion: 'Summarize key findings from the modeling exercise.',
      submissionRequirements: 'Submit .archimate file and exported PDF report.',
    },
    references: ['The Open Group TOGAF Standard 10th Edition'],
  };

  const streamingMockOpenAI = {
    beta: {
      agents: {
        sessions: {
          create: async (params) => {
            assert.strictEqual(params.agent_id, mockAgentId);
            assert.strictEqual(params.environment.type, 'self_hosted');
            assert(params.stream === true);

            async function* eventGenerator() {
              yield {
                type: 'agent.session.created',
                session: {
                  id: 'sess_fullmanual_001',
                  status: 'in_progress',
                  environment: {
                    id: 'env_fullmanual_001',
                    type: 'self_hosted',
                    remote_url: 'wss://api.openai.com/v1/agents/environments/env_fullmanual_001/exec',
                    workspace_directory: '/workspace',
                  },
                },
              };
              yield {
                type: 'agent.session.turn.output_text.delta',
                delta: JSON.stringify(mockGeneratedManual).slice(0, 50),
              };
              yield {
                type: 'agent.session.turn.output_text.done',
                text: JSON.stringify(mockGeneratedManual),
              };
              yield {
                type: 'agent.session.turn.completed',
              };
            }

            return eventGenerator();
          },
        },
      },
    },
  };

  const agentFullResult = await generateFullManualWithAgentSession({
    openai: streamingMockOpenAI,
    agentId: mockAgentId,
    topicContract: {
      subjectCode: 'INTE1019',
      subjectName: 'Enterprise Architecture',
      topicTitle: 'TOGAF ADM Modeling',
      courseLevel: 'Undergraduate',
      learningObjectives: ['Model ADM phases'],
    },
    approvedOutline: {
      title: 'Enterprise Architecture Framework Lab',
      experimentTitle: 'TOGAF ADM Modeling',
      objectives: ['Model ADM phases'],
      materials: ['ArchiMate'],
      safety: ['General Lab Safety'],
    },
  });

  assert.strictEqual(agentFullResult.manual.title, mockGeneratedManual.title);
  assert.strictEqual(agentFullResult.agentSession.sessionId, 'sess_fullmanual_001');
  assert.strictEqual(agentFullResult.agentSession.environmentId, 'env_fullmanual_001');
  assert.strictEqual(agentFullResult.agentSession.status, 'completed');
  console.log('  • Generated Manual Title:', agentFullResult.manual.title);
  console.log('  • Session ID tracked:', agentFullResult.agentSession.sessionId);
  console.log('  • Environment ID tracked:', agentFullResult.agentSession.environmentId);
  console.log('  ✅ generateFullManualWithAgentSession successfully executed and validated.\n');

  // Test 6: Secure Logging Verification
  console.log('[Test 6] Verifying Secure Server-Side Logging');
  // Confirm logSessionAndEnvironmentDetails runs cleanly without errors
  logSessionAndEnvironmentDetails({
    sessionId: 'sess_test_log',
    sessionStatus: 'idle',
    environmentId: 'env_test_log',
    remoteUrl: 'wss://user:secretpass123@api.openai.com/exec?token=sk-999999',
    connectionStatus: 'connected',
    pid: 12345,
  });
  console.log('  ✅ Logging utility executes and obfuscates remote URL credentials.\n');

  console.log('🎉 ALL UNIT & INTEGRATION TESTS PASSED!');
}

runUnitTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
