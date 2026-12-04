import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderApp } from "./renderApp";

const PRINT_CSS = readFileSync(resolve(import.meta.dirname, "../src/styles/print.css"), "utf8");
const MAIN_TSX = readFileSync(resolve(import.meta.dirname, "../src/main.tsx"), "utf8");

function printBlock(): string {
  const start = PRINT_CSS.indexOf("@media print");
  expect(start).toBeGreaterThanOrEqual(0);
  return PRINT_CSS.slice(start).replace(/\s+/g, " ");
}

describe("Print", () => {
  it("calls window.print from the Imprimir tool", async () => {
    const print = vi.fn();
    vi.stubGlobal("print", print);
    const user = userEvent.setup();
    renderApp("es");
    await user.click(screen.getByRole("button", { name: "Aviso de la escuela" }));
    await waitFor(() => {
      expect(document.querySelectorAll("ol.easy li").length).toBeGreaterThan(0);
    });
    await user.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it("hides everything but the lines when printing", () => {
    const block = printBlock();
    const hidden = /^\s*@media print \{ (.*?) \{ display: none !important; \}/.exec(block)?.[1];
    const selectors = (hidden ?? "").split(",").map((selector) => selector.trim());
    expect(selectors).toEqual([
      ".topbar",
      ".results-head",
      ".tools",
      "details.orig",
      "footer",
      ".note",
      ".status",
      ".toast",
      ".menu",
      ".panel",
      ".modal",
      ".cards",
    ]);
    expect(block).toContain("body { background: #fff; color: #000; }");
    expect(block).toContain("ol.easy li { break-inside: avoid; font-size: 16pt; }");
    expect(block).toContain("ol.easy li.speaking { background: none; box-shadow: none; }");
  });

  it("is imported once, after the other styles", () => {
    const imports = [...MAIN_TSX.matchAll(/^import\s+(?:.+\s+from\s+)?"([^"]+)";$/gm)].map(
      (match) => match[1],
    );
    expect(imports.filter((path) => path === "./styles/print.css")).toHaveLength(1);
    expect(imports.indexOf("./styles/print.css")).toBeGreaterThan(imports.indexOf("./App"));
    expect(imports.indexOf("./styles/print.css")).toBeGreaterThan(
      imports.indexOf("./styles/controls.css"),
    );
  });
});
