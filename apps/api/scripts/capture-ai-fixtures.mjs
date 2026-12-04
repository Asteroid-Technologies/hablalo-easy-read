import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CORE_DIST = new URL("../../../packages/core/dist/index.js", import.meta.url);
const EXAMPLES = new URL("../../../packages/core/test/fixtures/examples.ts", import.meta.url);
const OUTPUT = new URL("../../../packages/core/test/fixtures/ai-captured.json", import.meta.url);
const WRANGLER_CONFIG = fileURLToPath(new URL("../wrangler.jsonc", import.meta.url));
const DEFAULT_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const THINKING_TOGGLE_MODELS = ["@cf/google/gemma-4-26b-a4b-it", "@cf/qwen/qwen3.8-27b"];
const EXAMPLE_NAMES = ["school", "rights", "vaccines"];
const LANGS = ["es", "pt", "en"];
const LEVELS = ["easy", "very"];

function planCases(manualExamples) {
  return EXAMPLE_NAMES.flatMap((example, index) =>
    LANGS.flatMap((lang) =>
      LEVELS.map((level) => ({ example, lang, level, text: manualExamples[lang][index].text })),
    ),
  );
}

async function loadModules() {
  if (!existsSync(CORE_DIST)) {
    throw new Error("Build the core first: pnpm --filter @hablalo/easy-read build");
  }
  const core = await import(CORE_DIST.href);
  const { MANUAL_EXAMPLES } = await import(EXAMPLES.href);
  return { core, manualExamples: MANUAL_EXAMPLES };
}

function buildAiInput(model, core, testCase) {
  const input = {
    messages: [
      { role: "system", content: core.buildPrompt(testCase.lang, testCase.level) },
      { role: "user", content: testCase.text },
    ],
    max_tokens: 1200,
    temperature: 0.2,
  };
  if (!THINKING_TOGGLE_MODELS.includes(model)) return input;
  return { ...input, chat_template_kwargs: { enable_thinking: false } };
}

async function captureCase(ai, model, core, testCase) {
  const raw = await ai.run(model, buildAiInput(model, core, testCase));
  const lines = core.parseLines(core.readAiText(raw), core.LEVELS[testCase.level].lines);
  return { example: testCase.example, lang: testCase.lang, level: testCase.level, raw, lines };
}

async function capture(cases, core) {
  const { getPlatformProxy } = await import("wrangler");
  const proxy = await getPlatformProxy({ configPath: WRANGLER_CONFIG, remoteBindings: true });
  try {
    const model = proxy.env.MODEL || DEFAULT_MODEL;
    const results = [];
    for (const testCase of cases) {
      results.push(await captureCase(proxy.env.AI, model, core, testCase));
      process.stdout.write(`captured ${testCase.example}/${testCase.lang}/${testCase.level}\n`);
    }
    return { model, capturedAt: new Date().toISOString(), cases: results };
  } finally {
    await proxy.dispose();
  }
}

async function main() {
  const { core, manualExamples } = await loadModules();
  const cases = planCases(manualExamples);
  if (process.argv.includes("--dry-run")) {
    for (const { example, lang, level, text } of cases) {
      process.stdout.write(`${example}/${lang}/${level}: ${String(text.length)} chars\n`);
    }
    process.stdout.write(`${String(cases.length)} requests planned, nothing sent.\n`);
    return;
  }
  const captured = await capture(cases, core);
  writeFileSync(OUTPUT, `${JSON.stringify(captured, null, 2)}\n`);
  process.stdout.write(
    `Saved ${String(captured.cases.length)} captures to ${fileURLToPath(OUTPUT)}\n`,
  );
}

await main();
