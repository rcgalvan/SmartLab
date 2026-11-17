import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  Header,
  Footer,
  PageNumber,
  ShadingType,
} from "docx";
import fs from "fs";

async function testDocx() {
  const blackBorder = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const borders = {
    top: blackBorder,
    bottom: blackBorder,
    left: blackBorder,
    right: blackBorder,
    insideHorizontal: blackBorder,
    insideVertical: blackBorder,
  };

  const doc = new Document({
    sections: [
      {
        properties: {},
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "STI WEST NEGROS UNIVERSITY - LABORATORY MANUAL", bold: true, size: 20 }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "BSIT-LAB - Page " }),
                  new TextRun({ children: [PageNumber.CURRENT] }),
                  new TextRun({ text: " of " }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES] }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: "COURSE INFORMATION", bold: true, size: 22 }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    shading: { fill: "FFFF00", type: ShadingType.CLEAR },
                    children: [new Paragraph({ children: [new TextRun({ text: "Course Code", bold: true })] })],
                  }),
                  new TableCell({
                    shading: { fill: "FFFF00", type: ShadingType.CLEAR },
                    children: [new Paragraph({ children: [new TextRun({ text: "Course Title", bold: true })] })],
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: "IT2312" })] })],
                  }),
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: "IT Service Management" })] })],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync("scripts/test_output.docx", buffer);
  console.log("✅ DOCX created successfully, size:", buffer.length);
}

testDocx().catch(console.error);
