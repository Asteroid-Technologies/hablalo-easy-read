import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const pdfjs = vi.hoisted(() => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: vi.fn(),
}));

vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => pdfjs);

const PDF_TEXT_SOURCE = resolve(import.meta.dirname, "../src/lib/pdfText.ts");

describe("pdfText", () => {
  it("uses the worker served by this site and opens the PDF only to read text", async () => {
    const destroy = vi.fn(() => Promise.resolve());
    pdfjs.getDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: () =>
          Promise.resolve({
            getTextContent: () => Promise.resolve({ items: [{ str: "Hola" }, { str: "PDF." }] }),
          }),
      }),
      destroy,
    });
    const { pdfText } = await import("../src/lib/pdfText");

    expect(pdfjs.GlobalWorkerOptions.workerSrc).toMatch(/pdf\.worker\.min\.mjs$/);
    expect(pdfjs.GlobalWorkerOptions.workerSrc).not.toMatch(/^https?:/);
    await expect(pdfText(new ArrayBuffer(2))).resolves.toBe("Hola PDF.\n");

    const options = pdfjs.getDocument.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(options.data).toBeInstanceOf(Uint8Array);
    expect(options.disableFontFace).toBe(true);
    expect(options).not.toHaveProperty("cMapUrl");
    expect(options).not.toHaveProperty("standardFontDataUrl");
    expect(options).not.toHaveProperty("wasmUrl");
    expect(options).not.toHaveProperty("iccUrl");
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("imports the legacy build of PDF.js and its worker so older browsers can open PDFs", () => {
    const source = readFileSync(PDF_TEXT_SOURCE, "utf8");
    const imports = [...source.matchAll(/from\s+"(pdfjs-dist[^"]*)"/g)].map((match) => match[1]);

    expect(imports).toEqual([
      "pdfjs-dist/legacy/build/pdf.mjs",
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url",
    ]);
  });
});
