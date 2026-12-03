import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { extractPdfText, type PdfLoadingTaskLike } from "./pdfExtract";

GlobalWorkerOptions.workerSrc = workerUrl;

function openPdf(data: Uint8Array): PdfLoadingTaskLike {
  return getDocument({ data, disableFontFace: true });
}

export function pdfText(data: ArrayBuffer): Promise<string> {
  return extractPdfText(data, openPdf);
}
