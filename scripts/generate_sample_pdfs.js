import { jsPDF } from 'jspdf';
import fs from 'fs';

const files = [
  {
    name: 'IT2312_02_Handout_IT_Service_Methods.pdf',
    title: 'IT Service Methods: The Virtual Value Chain & ITSM Processes',
    course: 'IT Elective 1 (IT2312)',
    body: fs.readFileSync('sample_materials/IT2312_02_Handout_IT_Service_Methods.txt', 'utf8')
  },
  {
    name: 'IT2202_04_Handout_Geometric_Transformations.pdf',
    title: 'Geometric Transformations: 3D Scaling, Rotation & Translation',
    course: 'IT Elective 2 (IT2202)',
    body: fs.readFileSync('sample_materials/IT2202_04_Handout_Geometric_Transformations.txt', 'utf8')
  },
  {
    name: 'IT2312_03_Handout_ITIL_DevOps_Enterprises.pdf',
    title: 'IT Service Systems for Enterprises: ITIL & DevOps',
    course: 'IT Elective 3 (IT2312)',
    body: fs.readFileSync('sample_materials/IT2312_03_Handout_ITIL_DevOps_Enterprises.txt', 'utf8')
  }
];

files.forEach(f => {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(f.course, 14, 20);
  doc.setFontSize(13);
  doc.text(f.title, 14, 28);
  doc.setFontSize(10);
  const splitText = doc.splitTextToSize(f.body, 180);
  doc.text(splitText.slice(0, 50), 14, 38);
  const pdfBytes = doc.output('arraybuffer');
  fs.writeFileSync(`sample_materials/${f.name}`, Buffer.from(pdfBytes));
  console.log(`Generated sample_materials/${f.name}`);
});
