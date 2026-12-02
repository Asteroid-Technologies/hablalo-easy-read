import { LangSchema, type Lang, type Line } from "@hablalo/easy-read";
import { z } from "zod";
import rawExamples from "../examples/examples.json";

const ManualLineSchema = z
  .tuple([z.string().min(1), z.array(z.string().min(1))])
  .transform(([text, keywords]): Line => ({ text, keywords }));

const ExampleSchema = z.object({
  label: z.string().min(1),
  text: z.string().min(1),
  easy: z.array(ManualLineSchema).min(1),
  very: z.array(ManualLineSchema).min(1),
});

const ExampleListSchema = z.array(ExampleSchema).min(1);

const ExamplesSchema = z.object({
  es: ExampleListSchema,
  pt: ExampleListSchema,
  en: ExampleListSchema,
});

export type Example = z.infer<typeof ExampleSchema>;
export type ExamplesByLang = Readonly<Record<Lang, readonly Example[]>>;

export interface ExampleMatch {
  readonly lang: Lang;
  readonly index: number;
  readonly example: Example;
}

export function parseExamples(raw: unknown): ExamplesByLang {
  return ExamplesSchema.parse(raw);
}

export const EXAMPLES: ExamplesByLang = parseExamples(rawExamples);

export function findExample(
  text: string,
  examples: ExamplesByLang = EXAMPLES,
): ExampleMatch | null {
  const wanted = text.trim();
  if (wanted === "") return null;
  for (const lang of LangSchema.options) {
    const index = examples[lang].findIndex((example) => example.text.trim() === wanted);
    const example = examples[lang][index];
    if (example) return { lang, index, example };
  }
  return null;
}
