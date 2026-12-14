import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { cardsView, openHome, openPanel, panel, runExample, showList } from "./support/app";
import { EXAMPLES, msg } from "./support/i18n";

interface FocusStop {
  readonly name: string;
  readonly visible: boolean;
}

const MAX_TAB_STOPS = 40;
const FOCUSABLE = "a[href], button, input, textarea, summary, [tabindex]";
const QUERY_BOX = "textarea#q";

interface RingStyle {
  readonly outlineStyle: string;
  readonly outlineWidth: string;
  readonly outlineColor: string;
  readonly boxShadow: string;
}

interface RestStyleWindow {
  restStyles?: WeakMap<Element, RingStyle>;
}

async function nextFrames(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }),
  );
}

async function rememberRestStyles(page: Page): Promise<void> {
  await page.evaluate(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  });
  await nextFrames(page);
  await page.evaluate(
    ({ focusable, queryBox }) => {
      const ringStyle = (element: Element): RingStyle => {
        const style = getComputedStyle(element);
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineColor: style.outlineColor,
          boxShadow: style.boxShadow,
        };
      };
      const restStyles = new WeakMap<Element, RingStyle>();
      for (const element of document.querySelectorAll(focusable)) {
        const target = element.matches(queryBox) ? element.closest(".box") : element;
        if (target !== null) restStyles.set(element, ringStyle(target));
      }
      (window as RestStyleWindow).restStyles = restStyles;
    },
    { focusable: FOCUSABLE, queryBox: QUERY_BOX },
  );
}

async function currentFocus(page: Page): Promise<FocusStop & { readonly key: string }> {
  await nextFrames(page);
  return page.evaluate((queryBox) => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement) || element === document.body) {
      return { key: "body", name: "body", visible: true };
    }
    const hasRing = () => {
      const target = element.matches(queryBox) ? element.closest(".box") : element;
      const rest = (window as RestStyleWindow).restStyles?.get(element);
      if (target === null || rest === undefined) return false;
      const style = getComputedStyle(target);
      const outlineShown =
        style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
      const outlineChanged =
        style.outlineStyle !== rest.outlineStyle ||
        style.outlineWidth !== rest.outlineWidth ||
        style.outlineColor !== rest.outlineColor;
      const shadowChanged = style.boxShadow !== "none" && style.boxShadow !== rest.boxShadow;
      return (outlineShown && outlineChanged) || shadowChanged;
    };
    const visibleText = () => {
      const copy = element.cloneNode(true) as HTMLElement;
      for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
      return copy.textContent.trim();
    };
    const name = element.getAttribute("aria-label") ?? (element.id === "q" ? "q" : visibleText());
    const key = `${element.tagName}#${element.id}.${element.className}:${name}`;
    return { key, name, visible: hasRing() };
  }, QUERY_BOX);
}

async function tabCycle(page: Page): Promise<FocusStop[]> {
  await rememberRestStyles(page);
  const stops: FocusStop[] = [];
  const seen = new Set<string>();
  for (let press = 0; press < MAX_TAB_STOPS; press += 1) {
    await page.keyboard.press("Tab");
    const focus = await currentFocus(page);
    if (seen.has(focus.key)) break;
    seen.add(focus.key);
    if (focus.key !== "body") stops.push({ name: focus.name, visible: focus.visible });
  }
  return stops;
}

function expectInOrder(cycle: readonly string[], expected: readonly string[]): void {
  const start = Math.max(0, cycle.indexOf(expected[0] ?? ""));
  const names = [...cycle.slice(start), ...cycle.slice(0, start)];
  const positions = expected.map((name) => names.indexOf(name));
  expect(positions, `focus order ${JSON.stringify(names)}`).not.toContain(-1);
  expect(positions).toEqual([...positions].sort((left, right) => left - right));
}

test.describe("E17 keyboard and visible focus", () => {
  test.use({ reducedMotion: "reduce" });

  test("every control on the home page is reachable in order with a visible focus", async ({
    page,
  }) => {
    await openHome(page);
    const stops = await tabCycle(page);
    const names = stops.map((stop) => stop.name);
    const examples = EXAMPLES.es.map((example) => example.label);
    expectInOrder(names, [
      msg("es", "a11y"),
      msg("es", "add"),
      "q",
      msg("es", "mic"),
      msg("es", "go"),
      msg("es", "read"),
      ...examples,
      msg("pt", "name"),
      msg("en", "name"),
      msg("es", "how"),
    ]);
    expect(stops.filter((stop) => !stop.visible)).toEqual([]);
  });

  test("every control on the results page is reachable in order with a visible focus", async ({
    page,
  }) => {
    await openHome(page);
    await runExample(page, "es", 0);
    const stops = await tabCycle(page);
    const names = stops.map((stop) => stop.name);
    expectInOrder(names, [
      msg("es", "a11y"),
      msg("es", "add"),
      "q",
      msg("es", "clear"),
      msg("es", "mic"),
      msg("es", "go"),
      msg("es", "listen"),
      msg("es", "print"),
      msg("es", "cards"),
      msg("es", "list"),
      msg("es", "simple"),
      msg("es", "verySimple"),
      msg("es", "prev"),
      msg("es", "next"),
      msg("es", "original"),
    ]);
    expect(stops.filter((stop) => !stop.visible)).toEqual([]);
  });

  test("Escape closes the menu, the panel and the dialog", async ({ page }) => {
    await openHome(page);
    await page.getByRole("button", { name: msg("es", "add"), exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();

    await openPanel(page);
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();

    await page.getByRole("button", { name: msg("es", "how"), exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("the arrows move the cards only with the focus inside them", async ({ page }) => {
    await openHome(page);
    await runExample(page, "es", 1);
    const counter = cardsView(page).locator('.counter [aria-hidden="true"]');
    const total = String(EXAMPLES.es[1]?.easy.length ?? 0);
    await page.keyboard.press("ArrowRight");
    await expect(counter).toHaveText(`1 / ${total}`);

    await cardsView(page)
      .getByRole("button", { name: msg("es", "prev"), exact: true })
      .focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(counter).toHaveText(`2 / ${total}`);
    await page.keyboard.press("Shift+ArrowRight");
    await expect(counter).toHaveText(`2 / ${total}`);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(counter).toHaveText(`1 / ${total}`);

    await page.locator("textarea#q").focus();
    await page.keyboard.press("ArrowRight");
    await expect(counter).toHaveText(`1 / ${total}`);
    await page.keyboard.press("Escape");
    await expect(cardsView(page)).toBeVisible();
  });
});

async function transitionMs(page: Page, selector: string, pseudo?: string): Promise<number> {
  return page.evaluate(
    ({ target, pseudoElement }) => {
      const element = document.querySelector(target);
      if (element === null) throw new Error(`${target} not found`);
      const value = getComputedStyle(element, pseudoElement).transitionDuration;
      return Math.max(...value.split(",").map((part) => Number.parseFloat(part) * 1000));
    },
    { target: selector, pseudoElement: pseudo ?? null },
  );
}

async function recordScrollBehavior(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const target = window as unknown as { scrollBehaviors: string[] };
    target.scrollBehaviors = [];
    const prototype = Element.prototype;
    const original = Object.getOwnPropertyDescriptor(prototype, "scrollIntoView")?.value as (
      this: Element,
      options?: boolean | ScrollIntoViewOptions,
    ) => void;
    prototype.scrollIntoView = function (this: Element, options?: boolean | ScrollIntoViewOptions) {
      if (typeof options === "object") target.scrollBehaviors.push(options.behavior ?? "auto");
      original.call(this, options);
    };
  });
}

async function readAloudBehaviors(page: Page): Promise<string[]> {
  await openHome(page);
  await runExample(page, "es", 1);
  await showList(page);
  await page
    .locator(".tools")
    .getByRole("button", { name: msg("es", "listen") })
    .click();
  await expect(page.locator("main ol.easy li.speaking")).toHaveCount(1);
  return page.evaluate(() => (window as unknown as { scrollBehaviors: string[] }).scrollBehaviors);
}

test.describe("E18 reduced motion", () => {
  test.describe("with reduce", () => {
    test.use({ reducedMotion: "reduce" });

    test("removes transitions and smooth scrolling", async ({ page }) => {
      await recordScrollBehavior(page);
      const behaviors = await readAloudBehaviors(page);
      expect(behaviors.length).toBeGreaterThan(0);
      expect(behaviors).not.toContain("smooth");
      await openPanel(page);
      expect(await transitionMs(page, "#swHc", "::after")).toBeLessThanOrEqual(0.01);
      expect(await transitionMs(page, ".box")).toBeLessThanOrEqual(0.01);
    });
  });

  test.describe("without preference", () => {
    test.use({ reducedMotion: "no-preference" });

    test("keeps the transitions and the smooth scroll", async ({ page }) => {
      await recordScrollBehavior(page);
      const behaviors = await readAloudBehaviors(page);
      expect(behaviors).toContain("smooth");
      await openPanel(page);
      expect(await transitionMs(page, "#swHc", "::after")).toBeGreaterThan(0);
      expect(await transitionMs(page, ".box")).toBeGreaterThan(0);
    });
  });
});
