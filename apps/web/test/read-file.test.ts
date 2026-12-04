import { MAX_CHARS, truncateText } from "@hablalo/easy-read";
import { describe, expect, it, vi } from "vitest";
import {
  extractPdfText,
  MAX_PDF_PAGES,
  type OpenPdf,
  type PdfDocumentLike,
} from "../src/lib/pdfExtract";
import {
  FileReadError,
  isPdfFile,
  isTextFile,
  MAX_FILE_BYTES,
  readFile,
  type ReadableFile,
  type ReadFileDeps,
} from "../src/lib/readFile";

function fileOf(name: string, type: string, content = "", size?: number): ReadableFile {
  const file = new File([content], name, { type });
  if (size === undefined) return file;
  return {
    name,
    type,
    size,
    text: vi.fn(() => file.text()),
    arrayBuffer: vi.fn(() => file.arrayBuffer()),
  };
}

function pdfDeps(result: string | Error) {
  const pdfText = vi.fn((data: ArrayBuffer) => {
    expect(data).toBeInstanceOf(ArrayBuffer);
    return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
  });
  const deps: ReadFileDeps = { loadPdfText: vi.fn(() => Promise.resolve({ pdfText })) };
  return { deps, pdfText };
}

async function reasonOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof FileReadError) return error.reason;
    return "other";
  }
  return "none";
}

describe("file type detection", () => {
  it("detects PDF by MIME type or extension", () => {
    expect(isPdfFile({ name: "a.bin", type: "application/pdf" })).toBe(true);
    expect(isPdfFile({ name: "Aviso.PDF", type: "" })).toBe(true);
    expect(isPdfFile({ name: "a.txt", type: "text/plain" })).toBe(false);
  });

  it("detects TXT by MIME type or extension", () => {
    expect(isTextFile({ name: "a", type: "text/plain;charset=utf-8" })).toBe(true);
    expect(isTextFile({ name: "nota.TXT", type: "" })).toBe(true);
    expect(isTextFile({ name: "a.docx", type: "application/msword" })).toBe(false);
  });
});

describe("readFile", () => {
  it("cuts a long TXT to the API limit before it reaches the box", async () => {
    const long = `  ${"Una frase larga para leer. ".repeat(1000)}`;
    const text = await readFile(fileOf("largo.txt", "text/plain", long), pdfDeps("x").deps);

    expect(text).toBe(truncateText(long));
    expect(text.length).toBeLessThanOrEqual(MAX_CHARS);
  });

  it("cuts a long PDF text to the API limit", async () => {
    const long = "Página con mucho texto. ".repeat(1000);
    const text = await readFile(fileOf("largo.pdf", "application/pdf", "%PDF"), pdfDeps(long).deps);

    expect(text).toBe(truncateText(long));
  });

  it("reads a TXT and trims it without loading pdf.js", async () => {
    const { deps } = pdfDeps("x");
    await expect(
      readFile(fileOf("nota.txt", "text/plain", "  Hola mundo.\n\n"), deps),
    ).resolves.toBe("Hola mundo.");
    expect(deps.loadPdfText).not.toHaveBeenCalled();
  });

  it.each([
    ["application/pdf", "documento"],
    ["", "documento.pdf"],
  ])("reads a PDF detected by type %j or name %j", async (type, name) => {
    const { deps, pdfText } = pdfDeps("  Página uno\nPágina dos\n");
    await expect(readFile(fileOf(name, type, "%PDF"), deps)).resolves.toBe(
      "Página uno\nPágina dos",
    );
    expect(deps.loadPdfText).toHaveBeenCalledTimes(1);
    expect(pdfText).toHaveBeenCalledTimes(1);
  });

  it("rejects other file types", async () => {
    const { deps } = pdfDeps("x");
    const docx = fileOf(
      "carta.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "PK",
    );
    expect(await reasonOf(readFile(docx, deps))).toBe("unsupported");
  });

  it("rejects files over 20 MB without reading them", async () => {
    const { deps } = pdfDeps("x");
    const big = fileOf("grande.pdf", "application/pdf", "", MAX_FILE_BYTES + 1);
    expect(await reasonOf(readFile(big, deps))).toBe("tooLarge");
    expect(big.arrayBuffer).not.toHaveBeenCalled();
    expect(big.text).not.toHaveBeenCalled();
    expect(deps.loadPdfText).not.toHaveBeenCalled();
  });

  it("accepts a file of exactly 20 MB", async () => {
    const file = fileOf("justo.txt", "text/plain", "Hola.", MAX_FILE_BYTES);
    await expect(readFile(file, pdfDeps("x").deps)).resolves.toBe("Hola.");
  });

  it("rejects a PDF or TXT without text", async () => {
    expect(
      await reasonOf(readFile(fileOf("scan.pdf", "application/pdf"), pdfDeps(" \n\n").deps)),
    ).toBe("empty");
    expect(
      await reasonOf(readFile(fileOf("vacio.txt", "text/plain", "  "), pdfDeps("").deps)),
    ).toBe("empty");
  });

  it("propagates loader and pdf.js errors", async () => {
    const failingLoader: ReadFileDeps = {
      loadPdfText: () => Promise.reject(new Error("chunk failed")),
    };
    expect(await reasonOf(readFile(fileOf("a.pdf", "application/pdf"), failingLoader))).toBe(
      "other",
    );
    const passwordError = new Error("PasswordException");
    expect(
      await reasonOf(readFile(fileOf("a.pdf", "application/pdf"), pdfDeps(passwordError).deps)),
    ).toBe("other");
  });
});

function fakePdf(
  pages: number,
  itemsOf: (page: number) => unknown[] = (page) => [{ str: `P${String(page)}` }],
) {
  const getPage = vi.fn((pageNumber: number) =>
    Promise.resolve({ getTextContent: () => Promise.resolve({ items: itemsOf(pageNumber) }) }),
  );
  const document: PdfDocumentLike = { numPages: pages, getPage };
  const destroy = vi.fn(() => Promise.resolve());
  const open = vi.fn<OpenPdf>(() => ({ promise: Promise.resolve(document), destroy }));
  return { open, getPage, destroy };
}

describe("extractPdfText", () => {
  it("reads at most 20 pages, one line per page, and destroys the document", async () => {
    const { open, getPage, destroy } = fakePdf(25);
    const text = await extractPdfText(new ArrayBuffer(4), open);
    expect(MAX_PDF_PAGES).toBe(20);
    expect(getPage).toHaveBeenCalledTimes(20);
    expect(getPage).toHaveBeenLastCalledWith(20);
    expect(text.split("\n").filter(Boolean)).toHaveLength(20);
    expect(text.startsWith("P1\nP2\n")).toBe(true);
    expect(open.mock.calls[0]?.[0]).toBeInstanceOf(Uint8Array);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("joins only text items with spaces and skips marked content", async () => {
    const { open } = fakePdf(1, () => [
      { str: "Hola" },
      { type: "beginMarkedContent" },
      { str: "mundo." },
      { type: "endMarkedContent" },
    ]);
    await expect(extractPdfText(new ArrayBuffer(1), open)).resolves.toBe("Hola mundo.\n");
  });

  it("destroys the loading task when the document fails to open", async () => {
    const destroy = vi.fn(() => Promise.resolve());
    const open: OpenPdf = () => ({
      promise: Promise.reject(new Error("InvalidPDFException")),
      destroy,
    });
    await expect(extractPdfText(new ArrayBuffer(1), open)).rejects.toThrow("InvalidPDFException");
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});
