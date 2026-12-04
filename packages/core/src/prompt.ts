import { LANGS, LEVELS } from "./constants.js";
import type { Lang, Level } from "./schemas.js";

/*
 * Easy Read prompt based on the Easy Read guidelines (Inclusion Europe / IFLA):
 * one idea per sentence, short sentences, common words, active voice.
 */

const REGISTER = {
  es: 'Use neutral Latin American Spanish. Address the reader as "tú".',
  pt: 'Use Brazilian Portuguese. Address the reader as "você".',
  en: 'Use plain English. Address the reader as "you".',
} as const satisfies Record<Lang, string>;

const VERY_SIMPLE_RULE =
  "\n- Very simple: keep only the essential information. Prefer 3 to 6 words per sentence.";

export function buildPrompt(lang: Lang, level: Level): string {
  const config = LEVELS[level];
  const language = LANGS[lang];
  const extraRule = level === "very" ? VERY_SIMPLE_RULE : "";

  return `You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.

Write the result in ${language}, whatever the language of the input. ${REGISTER[lang]}

Reading level: ${config.label}.
Rules:
- One idea per sentence. Each sentence has at most ${String(config.words)} words.
- Use short, common, concrete words. Explain or replace difficult words.
- Use active voice and present tense when possible.
- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.
- Do not add information that is not in the text. Do not give opinions.
- Put the most important idea first.
- Write numbers as digits (3, not three).
- Use at most ${String(config.lines)} sentences.${extraRule}

For each sentence, give 1 or 2 keywords to find a pictogram:
- Concrete words that a picture can show (objects, places, people, actions, days).
- In ${language}, base form: singular nouns, verbs in the infinitive, no articles.

Answer ONLY with JSON, no other text, in exactly this shape:
{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}`;
}
