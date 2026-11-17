import fs from 'fs';
const files = ['INTE1015', 'INTE1019', 'INTE1051', 'ENGR1037', 'IT1919'];
const syllabi = {};

for (const code of files) {
  const p = './syllabi_reference/' + code + '_confirmed.json';
  if (fs.existsSync(p)) {
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    // Filter out empty exam/placeholder blocks
    data.weekBlocks = data.weekBlocks.filter(b => {
      const hasLOs = (b.learningObjectives || []).length > 0;
      const hasTopic = b.topics && b.topics.length > 0 && b.topics[0] && b.topics[0] !== 'undefined';
      return hasLOs || hasTopic;
    });
    syllabi[code] = data;
  }
}

const header = `/**
 * Authoritative Pre-parsed Syllabi from Reference Files
 * Source of truth extracted directly from uploaded PDF syllabi
 */

export const PREPARSED_SYLLABI = `;

const footer = `;

export function getConfirmedSyllabusByCode(code) {
  if (!code) return null;
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (PREPARSED_SYLLABI[clean]) return PREPARSED_SYLLABI[clean];
  for (const [k, v] of Object.entries(PREPARSED_SYLLABI)) {
    if (k.includes(clean) || clean.includes(k)) return v;
    if (v.course?.code && v.course.code.replace(/[^A-Z0-9]/g, "") === clean) return v;
  }
  return null;
}
`;

fs.writeFileSync('./src/constants/preparsedSyllabi.js', header + JSON.stringify(syllabi, null, 2) + footer);
console.log('Successfully wrote src/constants/preparsedSyllabi.js');
