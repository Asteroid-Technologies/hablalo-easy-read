import { expect, test } from "./fixtures";
import { openHome } from "./support/app";

const BLOCKED_RESOURCE =
  "console.error: Failed to load resource: net::ERR_BLOCKED_BY_CLIENT.Inspector";

test.describe("network guard", () => {
  test("blocks any /api request without a mock, also without a slash", async ({
    page,
    network,
    pageErrors,
  }) => {
    await openHome(page);
    await page.evaluate(async () => {
      await fetch("/api?probe=1").catch(() => undefined);
      await fetch("/api/other").catch(() => undefined);
    });
    expect(network.violations.splice(0)).toEqual([
      "Unmocked API request: GET /api?probe=1",
      "Unmocked API request: GET /api/other",
    ]);
    expect(pageErrors.splice(0)).toEqual([BLOCKED_RESOURCE, BLOCKED_RESOURCE]);
  });

  test("blocks other origins and WebSockets", async ({ page, network, pageErrors }) => {
    await openHome(page);
    await page.evaluate(async () => {
      await fetch("https://example.com/").catch(() => undefined);
      await new Promise<void>((resolve) => {
        const socket = new WebSocket("wss://example.com/socket");
        socket.addEventListener("close", () => {
          resolve();
        });
      });
    });
    expect(network.violations.splice(0).sort()).toEqual([
      "Request to a forbidden origin: https://example.com",
      "WebSocket blocked: wss://example.com",
    ]);
    expect(pageErrors.splice(0)).toEqual([BLOCKED_RESOURCE]);
  });
});
