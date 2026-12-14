import type { Lang, Level } from "./schemas.js";

export interface LevelConfig {
  readonly words: number;
  readonly lines: number;
  readonly label: string;
}

export const MAX_CHARS = 6000;

export const LANGS = {
  es: "Spanish",
  pt: "Portuguese (Brazil)",
  en: "English",
} as const satisfies Record<Lang, string>;

export const LEVELS = {
  easy: { words: 12, lines: 14, label: "simple" },
  very: { words: 7, lines: 12, label: "very simple" },
} as const satisfies Record<Level, LevelConfig>;

export const ATTRIBUTION = {
  es: "Pictogramas: Sergio Palao para ARASAAC (Gobierno de Aragón), licencia CC BY-NC-SA.",
  pt: "Pictogramas: Sergio Palao para ARASAAC (Governo de Aragão), licença CC BY-NC-SA.",
  en: "Pictograms: Sergio Palao for ARASAAC (Government of Aragón), CC BY-NC-SA licence.",
} as const satisfies Record<Lang, string>;

function isHighSurrogate(codeUnit: number): boolean {
  return codeUnit >= 0xd800 && codeUnit <= 0xdbff;
}

export function truncateText(text: string): string {
  const cut = text.trim().slice(0, MAX_CHARS);
  return isHighSurrogate(cut.charCodeAt(cut.length - 1)) ? cut.slice(0, -1) : cut;
}
