export const MAX_PDF_PAGES = 20;

export interface PdfPageLike {
  getTextContent(): Promise<{ readonly items: readonly unknown[] }>;
}

export interface PdfDocumentLike {
  readonly numPages: number;
  getPage(pageNumber: number): Promise<PdfPageLike>;
}

export interface PdfLoadingTaskLike {
  readonly promise: Promise<PdfDocumentLike>;
  destroy(): Promise<void>;
}

export type OpenPdf = (data: Uint8Array) => PdfLoadingTaskLike;

function hasText(item: unknown): item is { readonly str: string } {
  return typeof item === "object" && item !== null && "str" in item && typeof item.str === "string";
}

async function pageText(document: PdfDocumentLike, pageNumber: number): Promise<string> {
  const page = await document.getPage(pageNumber);
  const { items } = await page.getTextContent();
  return items
    .filter(hasText)
    .map((item) => item.str)
    .join(" ");
}

export async function extractPdfText(
  data: ArrayBuffer,
  open: OpenPdf,
  maxPages: number = MAX_PDF_PAGES,
): Promise<string> {
  const task = open(new Uint8Array(data));
  try {
    const document = await task.promise;
    const lastPage = Math.min(document.numPages, maxPages);
    let text = "";
    for (let pageNumber = 1; pageNumber <= lastPage; pageNumber += 1) {
      text += `${await pageText(document, pageNumber)}\n`;
    }
    return text;
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
