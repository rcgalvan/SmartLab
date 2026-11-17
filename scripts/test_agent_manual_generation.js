import dotenv from 'dotenv';
import fs from 'fs';
import OpenAI from 'openai';

if (!fs.existsSync('.env.local')) {
  console.error('❌ .env.local not found.');
  process.exit(1);
}

dotenv.config({ path: '.env.local' });
const apiKey = process.env.OPENAI_API_KEY;
const agentId = process.env.OPENAI_AGENT_ID || 'agent_d6f3bb8574e34baf997f9216716f11105812941b99a74738a5';

if (!apiKey) {
  console.error('❌ Missing OPENAI_API_KEY in .env.local');
  process.exit(1);
}

console.log('🧪 SMARTLAB Agent Manual Generation Integration Test');
console.log('Agent ID configured:', agentId);

const testPayload = {
  subject: 'IT Elective 1',
  topic: 'IT Service Level Management & Incident Response Simulation',
  objectives: 'Configure incident categorization rules, calculate SLA compliance metrics, and evaluate Mean Time to Resolve (MTTR).',
  outcomes: 'Demonstrate incident prioritization workflows and analyze root-cause reports for SLA breaches.',
};

const SYSTEM_PROMPT = `You are SMARTLAB's Chief Academic Laboratory Manual Generator.
Your role is to author complete, academically rigorous, and practical university laboratory manuals.

CONTENT INTEGRITY RULES:
1. Base the manual directly on the provided subject, topic, learning objectives, and learning outcomes.
2. Always produce Pre-Lab, In-Lab, and Post-Lab sections that are logically connected to the same core topic.
3. In-Lab numbered procedures must be concrete, step-by-step, actionable, and include expected outputs.

OUTPUT FORMAT:
Return a JSON object with this EXACT structure:
{
  "title": "Comprehensive Title",
  "subject": "${testPayload.subject}",
  "experimentTitle": "${testPayload.topic}",
  "objectives": ["Objective 1", "Objective 2"],
  "outcomes": ["Outcome 1", "Outcome 2"],
  "materials": ["Software/hardware requirements"],
  "prerequisites": ["Prerequisite knowledge"],
  "preLab": {
    "background": "Conceptual background...",
    "preparationInstructions": ["Prep step 1"],
    "questions": [
      {
        "id": 1,
        "question": "Preparatory question",
        "type": "multiple_choice",
        "options": { "a": "Opt A", "b": "Opt B", "c": "Opt C", "d": "Opt D" },
        "answer": "a",
        "points": 5
      }
    ]
  },
  "inLab": {
    "instructions": "General instructions",
    "procedures": [
      {
        "stepNumber": 1,
        "title": "Step 1 Title",
        "instruction": "Step 1 procedure details",
        "expectedOutput": "Expected terminal/screen output",
        "notes": "Important note"
      }
    ],
    "assessmentActivities": [
      {
        "activity": "Verification task",
        "description": "Demonstration details",
        "points": 10
      }
    ]
  },
  "postLab": {
    "analysisQuestions": [
      {
        "question": "Analytical question",
        "modelAnswer": "Model answer",
        "points": 10
      }
    ],
    "reflection": "Reflection prompt",
    "conclusion": "Conclusion guidelines",
    "submissionRequirements": "Deliverables"
  },
  "references": ["Reference citation"],
  "flags": []
}`;

async function runIntegrationTest() {
  const openai = new OpenAI({ apiKey });

  console.log('\n[1/3] Initiating session with OpenAI Managed Agent...');
  const stream = await openai.beta.agents.sessions.create({
    agent_id: agentId,
    environment: { type: 'none' },
    input: `${SYSTEM_PROMPT}\n\nGenerate laboratory manual for:\nSubject: ${testPayload.subject}\nTopic: ${testPayload.topic}\nObjectives: ${testPayload.objectives}\nOutcomes: ${testPayload.outcomes}`,
    stream: true,
  });

  let rawContent = '';
  for await (const event of stream) {
    if (event.type === 'agent.session.turn.output_text.delta') {
      rawContent += event.delta || '';
    } else if (event.type === 'agent.session.turn.output_text.done') {
      rawContent = event.text || rawContent;
    } else if (event.type === 'agent.session.turn.failed') {
      throw new Error(event.error?.message || 'Agent turn failed');
    }
  }

  console.log('[2/3] Response received from agent. Output length:', rawContent.length, 'chars');

  // Strip code fences if present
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

  const manual = JSON.parse(cleanJson);

  console.log('[3/3] Validating laboratory manual structure:');
  console.log('  • Title:', manual.title);
  console.log('  • Subject:', manual.subject);
  console.log('  • Objectives count:', manual.objectives?.length);
  console.log('  • Pre-Lab Questions:', manual.preLab?.questions?.length);
  console.log('  • In-Lab Procedures:', manual.inLab?.procedures?.length, 'steps');
  console.log('  • Post-Lab Analysis Questions:', manual.postLab?.analysisQuestions?.length);

  // Assertions
  if (!manual.title) throw new Error('Missing manual title');
  if (!manual.preLab?.background) throw new Error('Missing Pre-Lab background');
  if (!Array.isArray(manual.inLab?.procedures) || manual.inLab.procedures.length === 0) {
    throw new Error('Missing In-Lab procedures');
  }
  if (!Array.isArray(manual.postLab?.analysisQuestions) || manual.postLab.analysisQuestions.length === 0) {
    throw new Error('Missing Post-Lab analysis questions');
  }

  // Save artifact for inspection
  if (!fs.existsSync('sample_materials')) {
    fs.mkdirSync('sample_materials', { recursive: true });
  }
  fs.writeFileSync('sample_materials/verified_agent_manual.json', JSON.stringify(manual, null, 2));
  console.log('\n✅ Integration test PASSED! Verified manual saved to sample_materials/verified_agent_manual.json');
}

runIntegrationTest().catch((err) => {
  console.error('\n❌ Integration test FAILED:', err.message);
  process.exit(1);
});
