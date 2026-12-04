import type { Lang, Level } from "../../src/index.js";
import { EXAMPLE_INDEX, MANUAL_EXAMPLES } from "./examples.js";
import type { ManualExampleName } from "./examples.js";

export interface ExampleLine {
  readonly text: string;
  readonly keywords: readonly string[];
}

export interface AiPayload {
  readonly lines: readonly ExampleLine[];
}

export function manualLines(name: ManualExampleName, lang: Lang, level: Level): ExampleLine[] {
  const example = MANUAL_EXAMPLES[lang][EXAMPLE_INDEX[name]];
  return example[level].map(([text, keywords]) => ({ text, keywords }));
}

export const REAL_FORMATS = {
  cleanJson: (payload: AiPayload): unknown => JSON.stringify(payload),
  surroundingText: (payload: AiPayload): unknown =>
    `Here is the text in Easy Read:\n${JSON.stringify(payload)}\nI hope this helps.`,
  jsonFences: (payload: AiPayload): unknown => `\`\`\`json\n${JSON.stringify(payload)}\n\`\`\``,
  responseString: (payload: AiPayload): unknown => ({ response: JSON.stringify(payload) }),
  responseObject: (payload: AiPayload): unknown => ({ response: payload }),
  openAiChoices: (payload: AiPayload): unknown => ({
    choices: [{ message: { role: "assistant", content: JSON.stringify(payload) } }],
  }),
} as const;

export type RealFormat = keyof typeof REAL_FORMATS;

export const OVERFLOW_LINE_COUNT = 20;

export function emptyResponse(): unknown {
  return { response: "" };
}

export function whitespaceResponse(): unknown {
  return { response: "   \n\t  " };
}

export function truncatedJson(payload: AiPayload): unknown {
  const json = JSON.stringify(payload);
  return { response: json.slice(0, Math.floor(json.length / 2)) };
}

export function linesNotArray(payload: AiPayload): unknown {
  const linesByIndex = Object.fromEntries(
    payload.lines.map((line, index) => [String(index), line]),
  );
  return { response: JSON.stringify({ lines: linesByIndex }) };
}

export function dirtyKeywords(payload: AiPayload): unknown {
  const lines = payload.lines.map((line) => ({
    text: `  ${line.text}   `,
    keywords: [...line.keywords.map((keyword) => `¡${keyword.toUpperCase()}!`), "#Extra", "¿Otra?"],
  }));
  return { response: JSON.stringify({ lines }) };
}

export function plainText(payload: AiPayload): unknown {
  return { response: payload.lines.map((line) => line.text).join("\n") };
}

export function overflowLines(payload: AiPayload): unknown {
  const lines = Array.from(
    { length: OVERFLOW_LINE_COUNT },
    (_, index) => payload.lines[index % payload.lines.length],
  );
  return { response: JSON.stringify({ lines }) };
}
