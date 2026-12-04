import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const WEB_ROOT = resolve(import.meta.dirname, "..");
const SKIPPED_DIRS = new Set([
  "node_modules",
  "dist",
  "coverage",
  "playwright-report",
  "test-results",
  "blob-report",
]);
const TEXT_FILE = /\.(?:ts|tsx|css|html|json|md)$/;
const INLINE_IMAGE = /data:image\/[\w.+-]+;base64/i;

function listTextFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : listTextFiles(path);
    return TEXT_FILE.test(entry.name) ? [path] : [];
  });
}

describe("apps/web sources", () => {
  it("contain no base64 inline images", () => {
    const self = import.meta.filename;
    const files = listTextFiles(WEB_ROOT);
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter(
      (file) => file !== self && INLINE_IMAGE.test(readFileSync(file, "utf8")),
    );
    expect(offenders).toEqual([]);
  });
});
