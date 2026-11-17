import fs from 'fs';

async function testGeneration() {
  console.log('--- TEST 1: PDF Extraction and AI Manual Generation ---');
  const pdfBuffer = fs.readFileSync('sample_materials/IT2312_02_Handout_IT_Service_Methods.pdf');
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  const formData = new FormData();
  formData.append('file', blob, 'IT2312_02_Handout_IT_Service_Methods.pdf');
  formData.append('subject', 'IT Elective 1');
  formData.append('topic', 'IT Service Methods: The Virtual Value Chain and ITSM Processes');
  formData.append('objectives', 'Understand the 4 stages of the Virtual Value Chain and the 5 ITSM core lifecycle phases');
  formData.append('outcomes', 'Apply marketspace value creation and analyze ITIL Service Strategy, Design, Transition, and Operation');

  console.log('Sending request to http://localhost:3001/api/generate-manual...');
  const res = await fetch('http://localhost:3001/api/generate-manual', {
    method: 'POST',
    body: formData,
  });

  console.log('Response Status:', res.status, res.statusText);
  const data = await res.json();
  if (!res.ok) {
    console.error('ERROR:', data);
    process.exit(1);
  }

  console.log('✅ Generation SUCCESS!');
  console.log('Metadata:', data.metadata);
  console.log('\n--- MANUAL STRUCTURE VERIFICATION ---');
  console.log('Title:', data.manual.title);
  console.log('Subject:', data.manual.subject);
  console.log('Experiment Title:', data.manual.experimentTitle);
  console.log('Objectives Count:', data.manual.objectives?.length);
  console.log('Outcomes Count:', data.manual.outcomes?.length);
  console.log('Materials Count:', data.manual.materials?.length);
  console.log('Pre-Lab Background:', data.manual.preLab?.background?.slice(0, 100) + '...');
  console.log('Pre-Lab Questions:', data.manual.preLab?.questions?.length);
  console.log('In-Lab Instructions:', data.manual.inLab?.instructions?.slice(0, 100) + '...');
  console.log('In-Lab Procedures:', data.manual.inLab?.procedures?.length, 'steps');
  if (data.manual.inLab?.procedures?.length > 0) {
    console.log('  Step 1:', data.manual.inLab.procedures[0]);
  }
  console.log('In-Lab Assessment Activities:', data.manual.inLab?.assessmentActivities?.length);
  console.log('Post-Lab Questions:', data.manual.postLab?.analysisQuestions?.length);
  console.log('Post-Lab Reflection:', data.manual.postLab?.reflection?.slice(0, 100) + '...');
  console.log('References:', data.manual.references);
  console.log('Review Flags:', data.manual.flags);

  // Save generated sample to disk for inspection
  fs.writeFileSync('sample_materials/generated_manual_sample.json', JSON.stringify(data.manual, null, 2));
  console.log('\nSaved generated manual to sample_materials/generated_manual_sample.json');
}

testGeneration().catch(console.error);
