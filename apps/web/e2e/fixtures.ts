import { test as base, expect, type ConsoleMessage, type Page } from "@playwright/test";
import type { Lang } from "./support/i18n";
import { ArasaacMock, NetworkGuard, SimplifyMock } from "./support/network";
import { DEFAULT_VOICES, installSpeech, SpeechControl, type SpeechSetup } from "./support/speech";

export interface StoredPrefs {
  readonly fs?: 0 | 1 | 2;
  readonly hc?: boolean;
  readonly dark?: boolean;
  readonly dys?: boolean;
  readonly rate?: number;
  readonly lang?: Lang;
}

interface E2EOptions {
  readonly prefs: StoredPrefs | null;
  readonly speechSetup: SpeechSetup;
  readonly liveArasaac: boolean;
}

interface E2EFixtures {
  readonly simplify: SimplifyMock;
  readonly arasaac: ArasaacMock;
  readonly network: NetworkGuard;
  readonly speech: SpeechControl;
  readonly pageErrors: string[];
  readonly guards: undefined;
}

const PREFS_KEY = "her-prefs";
const PREFS_SEEDED_KEY = "e2e-prefs-seeded";
const MOCKED_FAILURE_SOURCES = [/\/api\/simplify$/, /^https:\/\/api\.arasaac\.org\//];
const RESOURCE_ERROR = "Failed to load resource";

function isMockedResourceFailure(message: ConsoleMessage): boolean {
  const source = message.location().url;
  return (
    message.text().startsWith(RESOURCE_ERROR) &&
    MOCKED_FAILURE_SOURCES.some((pattern) => pattern.test(source))
  );
}

async function seedPrefs(page: Page, prefs: StoredPrefs): Promise<void> {
  await page.addInitScript(
    ({ key, seededKey, value }) => {
      if (sessionStorage.getItem(seededKey) !== null) return;
      sessionStorage.setItem(seededKey, "1");
      localStorage.setItem(key, value);
    },
    { key: PREFS_KEY, seededKey: PREFS_SEEDED_KEY, value: JSON.stringify(prefs) },
  );
}

export const test = base.extend<E2EOptions & E2EFixtures>({
  prefs: [null, { option: true }],
  speechSetup: [{ synthesis: true, recognition: true, voices: DEFAULT_VOICES }, { option: true }],
  liveArasaac: [false, { option: true }],
  simplify: async ({}, provide) => {
    await provide(new SimplifyMock());
  },
  arasaac: async ({}, provide) => {
    await provide(new ArasaacMock());
  },
  network: async ({ context, baseURL, simplify, arasaac, liveArasaac }, provide) => {
    const guard = new NetworkGuard();
    await guard.install(context, {
      baseURL: baseURL ?? "",
      simplify,
      arasaac: liveArasaac ? null : arasaac,
    });
    await provide(guard);
  },
  speech: async ({ page }, provide) => {
    await provide(new SpeechControl(page));
  },
  pageErrors: async ({}, provide) => {
    await provide([]);
  },
  guards: [
    async ({ page, network, pageErrors, prefs, speechSetup }, provide) => {
      page.on("pageerror", (error) => {
        pageErrors.push(`pageerror: ${error.message}`);
      });
      page.on("console", (message) => {
        if (message.type() !== "error" || isMockedResourceFailure(message)) return;
        pageErrors.push(`console.error: ${message.text()}`);
      });
      await installSpeech(page, speechSetup);
      if (prefs !== null) await seedPrefs(page, prefs);
      await provide(undefined);
      expect(network.violations, "network guard").toEqual([]);
      expect(pageErrors, "console guard").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
