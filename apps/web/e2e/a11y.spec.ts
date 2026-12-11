import type { Page } from "@playwright/test";
import { expectNoA11yViolations } from "./a11y/axe";
import type { Theme } from "./a11y/exceptions";
import { expect, test, type StoredPrefs } from "./fixtures";
import {
  openHome,
  openPanel,
  pauseClock,
  runExample,
  showList,
  submitText,
  toast,
  uploadFile,
  waitForPictograms,
} from "./support/app";
import { unsupportedFile } from "./support/files";
import { msg, type Lang } from "./support/i18n";
import type { SimplifyMock } from "./support/network";

interface StateSetup {
  readonly page: Page;
  readonly lang: Lang;
  readonly simplify: SimplifyMock;
}

interface A11yState {
  readonly id: string;
  readonly smoke: boolean;
  readonly freezeClock: boolean;
  readonly arrange: (setup: StateSetup) => Promise<void>;
}

const RESULTS_EXAMPLE = 1;

async function showResults({ page, lang }: StateSetup): Promise<void> {
  await openHome(page);
  await runExample(page, lang, RESULTS_EXAMPLE);
  await expect(page.locator("main section.cards-view")).toBeVisible();
  await waitForPictograms(page);
}

const tool = (page: Page, lang: Lang, key: "listen") =>
  page.locator(".tools").getByRole("button", { name: msg(lang, key), exact: true });

const STATES: readonly A11yState[] = [
  {
    id: "a-home",
    smoke: true,
    freezeClock: false,
    arrange: async ({ page }) => {
      await openHome(page);
    },
  },
  {
    id: "b-home-panel",
    smoke: false,
    freezeClock: false,
    arrange: async ({ page, lang }) => {
      await openHome(page);
      await openPanel(page, lang);
    },
  },
  {
    id: "c-how-it-works",
    smoke: false,
    freezeClock: false,
    arrange: async ({ page, lang }) => {
      await openHome(page);
      await page.getByRole("button", { name: msg(lang, "how"), exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    id: "d-add-menu",
    smoke: false,
    freezeClock: false,
    arrange: async ({ page, lang }) => {
      await openHome(page);
      await page.getByRole("button", { name: msg(lang, "add"), exact: true }).click();
      await expect(page.getByRole("menu")).toBeVisible();
    },
  },
  {
    id: "e-results",
    smoke: true,
    freezeClock: false,
    arrange: showResults,
  },
  {
    id: "f-results-original",
    smoke: false,
    freezeClock: false,
    arrange: async (setup) => {
      await showResults(setup);
      await setup.page.locator("details.orig summary").click();
      await expect(setup.page.locator("details.orig p")).toBeVisible();
    },
  },
  {
    id: "g-results-reading",
    smoke: false,
    freezeClock: false,
    arrange: async (setup) => {
      await showResults(setup);
      await tool(setup.page, setup.lang, "listen").click();
      await expect(setup.page.locator("main ol.easy li.speaking")).toHaveCount(1);
      await expect(tool(setup.page, setup.lang, "listen")).toHaveCount(0);
    },
  },
  {
    id: "h-results-list",
    smoke: false,
    freezeClock: false,
    arrange: async (setup) => {
      await showResults(setup);
      await showList(setup.page, setup.lang);
      await waitForPictograms(setup.page, setup.page.locator("main ol.easy"));
    },
  },
  {
    id: "i-ai-down-toast",
    smoke: false,
    freezeClock: true,
    arrange: async ({ page, lang, simplify }) => {
      simplify.failWith(500, "ai_error");
      await openHome(page);
      await pauseClock(page);
      await submitText(page, "Texto de prueba para ver el aviso de la IA caída.");
      await expect(toast(page)).toHaveText(msg(lang, "aiDown"));
      await waitForPictograms(page);
    },
  },
  {
    id: "j-file-error-toast",
    smoke: false,
    freezeClock: true,
    arrange: async ({ page, lang }) => {
      await openHome(page);
      await pauseClock(page);
      await uploadFile(page, unsupportedFile(), lang);
      await expect(toast(page)).toHaveText(msg(lang, "fileErr"));
    },
  },
  {
    id: "k-results-panel",
    smoke: false,
    freezeClock: false,
    arrange: async (setup) => {
      await showResults(setup);
      await openPanel(setup.page, setup.lang);
    },
  },
];

const THEMES: readonly { readonly theme: Theme; readonly prefs: StoredPrefs }[] = [
  { theme: "light", prefs: {} },
  { theme: "dark", prefs: { dark: true } },
  { theme: "hc", prefs: { hc: true } },
];

const LARGE_TEXT_STATES = new Set(["a-home", "b-home-panel", "e-results", "h-results-list"]);
const OTHER_LANGUAGE_STATES = new Set(["a-home", "e-results"]);

function stateById(id: string): A11yState {
  const state = STATES.find((candidate) => candidate.id === id);
  if (state === undefined) throw new Error(`Unknown state ${id}.`);
  return state;
}

function defineScan(state: A11yState, theme: Theme, prefs: StoredPrefs, variant: string): void {
  const tag = state.smoke && variant === "" ? " @smoke" : "";
  test.describe(`${state.id} ${theme}${variant}`, () => {
    test.use({ prefs });

    test(`has no WCAG A/AA violations${tag}`, async ({ page, simplify }, testInfo) => {
      const lang = prefs.lang ?? "es";
      const viewport = page.viewportSize();
      if (state.freezeClock) await page.clock.install();
      await state.arrange({ page, lang, simplify });
      await expectNoA11yViolations(
        page,
        testInfo,
        {
          state: `${state.id}${variant}`,
          theme,
          viewport: `${String(viewport?.width)}x${String(viewport?.height)}`,
        },
        { clockPaused: state.freezeClock },
      );
      if (state.freezeClock) await expect(toast(page)).toHaveClass(/show/);
    });
  });
}

test.describe("4.2 axe WCAG 2.2 AA", () => {
  for (const state of STATES) {
    for (const { theme, prefs } of THEMES) defineScan(state, theme, prefs, "");
  }

  test.describe("large text and easier font at 390", () => {
    test.skip(({ viewport }) => viewport?.width !== 390, "Only at 390 px.");
    for (const id of LARGE_TEXT_STATES) {
      defineScan(stateById(id), "light", { fs: 2, dys: true }, " fs-2+dys");
    }
  });

  for (const lang of ["pt", "en"] as const) {
    for (const id of OTHER_LANGUAGE_STATES) {
      defineScan(stateById(id), "light", { lang }, ` ${lang}`);
    }
  }
});
