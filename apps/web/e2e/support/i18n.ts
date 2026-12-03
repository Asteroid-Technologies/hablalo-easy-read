import { ATTRIBUTION, LineSchema, type Lang, type Line } from "@hablalo/easy-read";
import { z } from "zod";
import rawExamples from "../../src/examples/examples.json" with { type: "json" };
import { BRAND_NAME } from "../../src/lib/brand";
import en from "../../src/locales/en.json" with { type: "json" };
import es from "../../src/locales/es.json" with { type: "json" };
import pt from "../../src/locales/pt.json" with { type: "json" };

export type { Lang, Line };
type Messages = typeof es;
type KeyPath<T, Prefix extends string = ""> = {
  [Key in keyof T & string]: T[Key] extends string
    ? `${Prefix}${Key}`
    : KeyPath<T[Key], `${Prefix}${Key}.`>;
}[keyof T & string];
export type MessageKey = KeyPath<Messages>;

export const LANGS: readonly Lang[] = ["es", "pt", "en"];
export const BROWSER_LOCALE: Readonly<Record<Lang, string>> = {
  es: "es-AR",
  pt: "pt-BR",
  en: "en-US",
};

const MESSAGES: Readonly<Record<Lang, Messages>> = { es, pt, en };

const ManualLineSchema = z
  .tuple([z.string(), z.array(z.string())])
  .transform(([text, keywords]) => LineSchema.parse({ text, keywords }));

const ExampleSchema = z.object({
  label: z.string(),
  text: z.string(),
  easy: z.array(ManualLineSchema),
  very: z.array(ManualLineSchema),
});

export type Example = z.infer<typeof ExampleSchema>;

export const EXAMPLES: Readonly<Record<Lang, readonly Example[]>> = z
  .record(z.enum(["es", "pt", "en"]), z.array(ExampleSchema))
  .parse(rawExamples);

export { ATTRIBUTION, BRAND_NAME };

export function msg(lang: Lang, key: MessageKey): string {
  const found = key
    .split(".")
    .reduce<unknown>(
      (node, part) =>
        typeof node === "object" && node !== null ? Reflect.get(node, part) : undefined,
      MESSAGES[lang],
    );
  if (typeof found !== "string") throw new Error(`Missing message ${key} for ${lang}.`);
  return found;
}

export function linesLabel(lang: Lang, count: number): string {
  const form = count === 0 ? "zero" : new Intl.PluralRules(lang).select(count);
  const key: MessageKey =
    form === "one" ? "lines_one" : form === "zero" ? "lines_zero" : "lines_other";
  return msg(lang, key).replace("{{count}}", String(count));
}

export function pageTitle(lang: Lang): string {
  return `${BRAND_NAME} · ${msg(lang, "title")}`;
}

export function example(lang: Lang, index: number): Example {
  const found = EXAMPLES[lang][index];
  if (found === undefined) throw new Error(`Missing example ${String(index)} for ${lang}.`);
  return found;
}

export function lineTexts(lines: readonly Line[]): string[] {
  return lines.map((line) => line.text);
}
