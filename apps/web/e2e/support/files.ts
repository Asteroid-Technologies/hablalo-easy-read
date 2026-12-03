export interface TestFile {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

function escapePdfText(text: string): string {
  return text.replace(/[\\()]/g, (char) => `\\${char}`);
}

function pageContent(text: string): string {
  return `BT /F1 18 Tf 72 720 Td (${escapePdfText(text)}) Tj ET`;
}

export function buildPdf(pageTexts: readonly string[]): Buffer {
  const pageCount = pageTexts.length;
  const firstPageObject = 4;
  const pageObjectIds = pageTexts.map((_, index) => firstPageObject + index * 2);
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${String(id)} 0 R`).join(" ")}] /Count ${String(pageCount)} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  for (const [index, text] of pageTexts.entries()) {
    const contentId = (pageObjectIds[index] ?? 0) + 1;
    const content = pageContent(text);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${String(contentId)} 0 R >>`,
      `<< /Length ${String(Buffer.byteLength(content, "latin1"))} >>\nstream\n${content}\nendstream`,
    );
  }

  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(body, "latin1"));
    body += `${String(index + 1)} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(body, "latin1");
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`);
  body += `xref\n0 ${String(objects.length + 1)}\n0000000000 65535 f \n${entries.join("")}`;
  body += `trailer\n<< /Size ${String(objects.length + 1)} /Root 1 0 R >>\nstartxref\n${String(xrefOffset)}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}

export function pdfFile(name: string, pageTexts: readonly string[]): TestFile {
  return { name, mimeType: "application/pdf", buffer: buildPdf(pageTexts) };
}

export function textFile(name: string, text: string): TestFile {
  return { name, mimeType: "text/plain", buffer: Buffer.from(text, "utf8") };
}

export function unsupportedFile(): TestFile {
  return {
    name: "notes.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: Buffer.from("not a document", "utf8"),
  };
}
