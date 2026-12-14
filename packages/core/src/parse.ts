import type { Line } from "./schemas.js";

type UnknownRecord = Record<string, unknown>;

const KEYWORD_LIMIT = 2;
const SENTENCE_SPLIT = /\n+|(?<=[.!?])\s+/;
const LIST_MARKER = /^[-*\d.\s]+/;
const KEYWORD_NOISE = /[^\p{L}\p{N}\s-]/gu;
const STRAY_TEXT_BRACKET = /("text"\s*:\s*)\[\s*(?=")/g;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function toText(value: unknown): string {
  // eslint-disable-next-line @typescript-eslint/no-base-to-string -- parity with the prototype: String(value || "")
  return value ? String(value) : "";
}

function readChoiceContent(out: UnknownRecord): string {
  const choices = out.choices;
  const first = isRecord(choices) ? choices[0] : undefined;
  if (!isRecord(first) || !isRecord(first.message)) return "";
  const content = first.message.content;
  return typeof content === "string" ? content : "";
}

export function readAiText(out: unknown): string {
  if (!out) return "";
  if (typeof out === "string") return out;
  if (!isRecord(out)) return "";
  if (typeof out.response === "string") return out.response;
  if (isRecord(out.response)) return JSON.stringify(out.response);
  return readChoiceContent(out);
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

function extractJsonLines(raw: string, start: number, end: number): unknown[] {
  if (start === -1 || end <= start) return [];
  const json = raw.slice(start, end + 1);
  const data = parseJson(json) ?? parseJson(json.replace(STRAY_TEXT_BRACKET, "$1"));
  return isRecord(data) && Array.isArray(data.lines) ? data.lines : [];
}

function splitPlainText(raw: string): UnknownRecord[] {
  return raw
    .split(SENTENCE_SPLIT)
    .map((sentence) => ({ text: sentence.replace(LIST_MARKER, ""), keywords: [] }));
}

function cleanKeyword(keyword: unknown): string {
  return String(keyword).toLowerCase().replace(KEYWORD_NOISE, "").trim();
}

function cleanKeywords(value: unknown, exclude: readonly string[] = []): string[] {
  const keywords: unknown[] = Array.isArray(value) ? value : [];
  return keywords
    .map(cleanKeyword)
    .filter((keyword) => keyword !== "" && !exclude.includes(keyword))
    .slice(0, KEYWORD_LIMIT);
}

function cleanLine(item: unknown): Line {
  const record: UnknownRecord = isRecord(item) ? item : {};
  const line: Line = {
    text: toText(record.text).replace(/\s+/g, " ").trim(),
    keywords: cleanKeywords(record.keywords),
  };
  const backups = cleanKeywords(record.backups, line.keywords);
  return backups.length ? { ...line, backups } : line;
}

export function parseLines(raw: string, maxLines: number): Line[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  const jsonLines = extractJsonLines(raw, start, end);
  const usePlainText = !jsonLines.length && raw.trim() !== "" && start === -1;
  const items = usePlainText ? splitPlainText(raw) : jsonLines;
  return items
    .map(cleanLine)
    .filter((line) => line.text.length > 1)
    .slice(0, maxLines);
}
