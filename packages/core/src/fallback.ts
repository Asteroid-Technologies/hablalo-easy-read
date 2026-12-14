import type { Lang, Level, Line } from "./schemas.js";

const words = (list: string): readonly string[] => list.split(" ");

export const STOP = {
  es: words(
    "el la los las un una unos unas de del al a en y o que se por para con sin su sus es son ser fue han hay como más muy este esta estos estas ese esa lo le les nos mi tu yo él ella ellos todo todos todas cada sobre entre cuando donde también pero porque deberán deberá será serán",
  ),
  en: words(
    "the a an of to in and or that is are was were be by for with without its their this these those it as at on from all each about between when where also but because must will can have has",
  ),
  pt: words(
    "o a os as um uma de do da dos das ao em no na nos nas e ou que se por para com sem seu sua seus suas é são ser foi há como mais muito este esta isso todo todos todas cada sobre entre quando onde também mas porque deverão será serão",
  ),
} as const satisfies Record<Lang, readonly string[]>;

const MAX_WORDS = { easy: 14, very: 8 } as const satisfies Record<Level, number>;
const KEYWORD_SCAN_LIMIT = 10;
const MIN_KEYWORD_LENGTH = 4;
const SENTENCE_END = /(?<=[.!?;:])\s+/;
const CLAUSE_SPLIT = /,\s+|\s+(?:y|e|and|que|which|porque|because)\s+/i;

function splitLongSentence(sentence: string, maxWords: number): string[] {
  if (sentence.split(" ").length <= maxWords) return [sentence];
  return sentence.split(CLAUSE_SPLIT);
}

function toParts(text: string, level: Level): string[] {
  const maxWords = MAX_WORDS[level];
  return text
    .replace(/\s+/g, " ")
    .split(SENTENCE_END)
    .flatMap((sentence) => splitLongSentence(sentence, maxWords))
    .map((part) => part.trim().replace(/[,;:.]$/, ""))
    .filter((part) => part.split(" ").length > 1)
    .map((part) => (level === "very" ? part.split(" ").slice(0, maxWords).join(" ") : part));
}

function toSentence(part: string): string {
  const sentence = part.charAt(0).toUpperCase() + part.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

export function sentenceKeywords(sentence: string, lang: Lang): string[] {
  const stopWords = STOP[lang];
  const candidates = sentence
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, "")
    .split(" ")
    .slice(0, KEYWORD_SCAN_LIMIT)
    .filter((word) => word.length >= MIN_KEYWORD_LENGTH && !stopWords.includes(word));
  return [...new Set(candidates)].sort((a, b) => b.length - a.length);
}

function pickKeyword(sentence: string, lang: Lang): string {
  return sentenceKeywords(sentence, lang)[0] ?? "";
}

export function basicSimplify(text: string, lang: Lang, level: Level): Line[] {
  return toParts(text, level).map((part) => {
    const sentence = toSentence(part);
    return { text: sentence, keywords: [pickKeyword(sentence, lang)] };
  });
}
