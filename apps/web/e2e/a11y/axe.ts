import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type TestInfo } from "@playwright/test";
import { A11Y_EXCEPTIONS, type A11yException, type ScanContext } from "./exceptions";

type AxeResults = Awaited<ReturnType<AxeBuilder["analyze"]>>;
type AxeViolation = AxeResults["violations"][number];

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BEST_PRACTICE_TAGS = ["best-practice"];

interface Finding {
  readonly rule: string;
  readonly impact: string;
  readonly target: string;
  readonly help: string;
  readonly summary: string;
}

const GENERATED_ID = /#_r_[a-z0-9]+_|#\\?:r[a-z0-9]+\\?:/i;

function findingsOf(violations: readonly AxeViolation[]): Finding[] {
  return violations.flatMap((violation) =>
    violation.nodes.map((node) => ({
      rule: violation.id,
      impact: violation.impact ?? "unknown",
      target: node.target.map(String).join(" "),
      help: `${violation.help} (${violation.helpUrl})`,
      summary: (node.failureSummary ?? "").replace(/\s+/g, " ").trim(),
    })),
  );
}

function covers(exception: A11yException, finding: Finding): boolean {
  return exception.rule === finding.rule && exception.target === finding.target;
}

function describe(finding: Finding): string {
  const base = `[${finding.impact}] ${finding.rule} at ${finding.target}: ${finding.help}`;
  return finding.summary === "" ? base : `${base} | ${finding.summary}`;
}

async function attachJson(testInfo: TestInfo, name: string, data: unknown): Promise<void> {
  await testInfo.attach(name, {
    body: JSON.stringify(data, null, 2),
    contentType: "application/json",
  });
}

export interface ScanOptions {
  readonly clockPaused: boolean;
}

const PAUSED_CLOCK_SCAN_LIMIT_MS = 10_000;

interface ClockShimWindow {
  __fakeSetTimeout?: Window["setTimeout"];
}

async function useRealZeroDelayTimers(page: Page): Promise<void> {
  await page.evaluate(() => {
    const target = window as unknown as Window & ClockShimWindow;
    const fakeSetTimeout = target.setTimeout.bind(target);
    target.__fakeSetTimeout = fakeSetTimeout;
    const scheduler = (handler: TimerHandler, delay?: number, ...args: unknown[]): number => {
      if (typeof handler !== "function" || (delay ?? 0) > 0) {
        return fakeSetTimeout(handler, delay, ...args);
      }
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        (handler as (...callbackArgs: unknown[]) => void)(...args);
      };
      channel.port2.postMessage(null);
      return 0;
    };
    target.setTimeout = scheduler;
  });
}

async function restoreFakeTimers(page: Page): Promise<void> {
  await page.evaluate(() => {
    const target = window as unknown as Window & ClockShimWindow;
    if (target.__fakeSetTimeout === undefined) return;
    target.setTimeout = target.__fakeSetTimeout;
    delete target.__fakeSetTimeout;
  });
}

function failAfter(ms: number): { readonly expired: Promise<never>; readonly cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`axe did not finish within ${String(ms)} ms with the page clock paused.`));
    }, ms);
  });
  return {
    expired,
    cancel: () => {
      clearTimeout(timer);
    },
  };
}

async function analyze(page: Page, tags: string[], { clockPaused }: ScanOptions) {
  if (!clockPaused) return new AxeBuilder({ page }).withTags(tags).analyze();
  const limit = failAfter(PAUSED_CLOCK_SCAN_LIMIT_MS);
  let pending: Promise<Awaited<ReturnType<AxeBuilder["analyze"]>>> | undefined;
  try {
    await useRealZeroDelayTimers(page);
    pending = new AxeBuilder({ page }).withTags(tags).analyze();
    return await Promise.race([pending, limit.expired]);
  } finally {
    limit.cancel();
    pending?.catch(() => undefined);
    await restoreFakeTimers(page).catch(() => undefined);
  }
}

async function reportBestPractice(
  page: Page,
  testInfo: TestInfo,
  label: string,
  options: ScanOptions,
): Promise<void> {
  const results = await analyze(page, BEST_PRACTICE_TAGS, options);
  await attachJson(testInfo, `axe-best-practice-${label}.json`, results.violations);
  for (const finding of findingsOf(results.violations)) {
    testInfo.annotations.push({
      type: "axe-best-practice",
      description: `${label}: ${describe(finding)}`,
    });
  }
}

export async function expectNoA11yViolations(
  page: Page,
  testInfo: TestInfo,
  context: ScanContext,
  options: ScanOptions = { clockPaused: false },
): Promise<void> {
  const label = `${context.state}-${context.theme}-${context.viewport}`;
  const results = await analyze(page, WCAG_TAGS, options);
  await attachJson(testInfo, `axe-wcag-${label}.json`, results);
  await reportBestPractice(page, testInfo, label, options);

  const unstable = A11Y_EXCEPTIONS.filter((exception) => GENERATED_ID.test(exception.target));
  expect(
    unstable.map((exception) => exception.target),
    "axe exceptions must use stable selectors, not React useId ids",
  ).toEqual([]);

  const findings = findingsOf(results.violations);
  const applicable = A11Y_EXCEPTIONS.filter((exception) => exception.appliesTo(context));
  const blocking = findings.filter(
    (finding) => !applicable.some((exception) => covers(exception, finding)),
  );
  const stale = applicable.filter(
    (exception) => !findings.some((finding) => covers(exception, finding)),
  );

  expect(blocking.map(describe), `axe WCAG violations in ${label}`).toEqual([]);
  expect(
    stale.map((exception) => `${exception.rule} at ${exception.target}`),
    `axe exceptions no longer needed in ${label}`,
  ).toEqual([]);
}
