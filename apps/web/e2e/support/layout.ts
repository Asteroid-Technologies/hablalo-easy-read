import type { Page } from "@playwright/test";

const OVERLAYS = "#panel:not([hidden]), .modal, .menu:not([hidden]), .cards";
const TOLERANCE_PX = 0.5;

export function horizontalOverflow(page: Page): Promise<string[]> {
  return page.evaluate(
    ({ overlays, tolerance }) => {
      const problems: string[] = [];
      const pageWidth = document.documentElement.scrollWidth;
      if (pageWidth > window.innerWidth) {
        problems.push(`page scrollWidth ${String(pageWidth)} > ${String(window.innerWidth)}`);
      }
      for (const root of document.querySelectorAll(overlays)) {
        for (const element of [root, ...root.querySelectorAll("*")]) {
          const box = element.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) continue;
          if (box.left < -tolerance || box.right > window.innerWidth + tolerance) {
            const name = `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}`;
            problems.push(
              `${name} [${String(Math.round(box.left))}, ${String(Math.round(box.right))}]`,
            );
          }
        }
      }
      return problems;
    },
    { overlays: OVERLAYS, tolerance: TOLERANCE_PX },
  );
}

export function outsideViewport(page: Page, selector: string): Promise<string[]> {
  return page.evaluate(
    ({ rootSelector, tolerance }) => {
      const root = document.querySelector(rootSelector);
      if (root === null) return [`${rootSelector} not found`];
      const problems: string[] = [];
      for (const element of [root, ...root.querySelectorAll("*")]) {
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        const outside =
          box.left < -tolerance ||
          box.top < -tolerance ||
          box.right > window.innerWidth + tolerance ||
          box.bottom > window.innerHeight + tolerance;
        if (outside) {
          const name = `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}`;
          problems.push(`${name} ${JSON.stringify(box.toJSON())}`);
        }
      }
      return problems;
    },
    { rootSelector: selector, tolerance: TOLERANCE_PX },
  );
}
