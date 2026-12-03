import { truncateText } from "@hablalo/easy-read";

export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export type ReadableFile = Pick<File, "name" | "type" | "size" | "text" | "arrayBuffer">;

export interface PdfTextModule {
  readonly pdfText: (data: ArrayBuffer) => Promise<string>;
}

export interface ReadFileDeps {
  readonly loadPdfText: () => Promise<PdfTextModule>;
}

export type FileErrorReason = "tooLarge" | "unsupported" | "empty";

export class FileReadError extends Error {
  readonly reason: FileErrorReason;

  constructor(reason: FileErrorReason) {
    super(`Cannot read the file: ${reason}.`);
    this.name = "FileReadError";
    this.reason = reason;
  }
}

const DEFAULT_DEPS: ReadFileDeps = {
  loadPdfText: () => import("./pdfText"),
};

export function isPdfFile(file: Pick<File, "name" | "type">): boolean {
  return /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
}

export function isTextFile(file: Pick<File, "name" | "type">): boolean {
  return /^text\/plain\b/i.test(file.type) || /\.txt$/i.test(file.name);
}

async function rawTextOf(file: ReadableFile, deps: ReadFileDeps): Promise<string> {
  if (isPdfFile(file)) {
    const { pdfText } = await deps.loadPdfText();
    return pdfText(await file.arrayBuffer());
  }
  if (isTextFile(file)) return file.text();
  throw new FileReadError("unsupported");
}

export async function readFile(
  file: ReadableFile,
  deps: ReadFileDeps = DEFAULT_DEPS,
): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new FileReadError("tooLarge");
  const text = (await rawTextOf(file, deps)).trim();
  if (text === "") throw new FileReadError("empty");
  return truncateText(text);
}
