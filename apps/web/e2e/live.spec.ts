import { expect, test } from "./fixtures";
import { openHome, runExample, showList, waitForPictograms } from "./support/app";

test.describe("live ARASAAC", () => {
  test.use({ liveArasaac: true });

  test("an example loads real pictograms @live", async ({ page, network }) => {
    await openHome(page);
    await runExample(page, "es", 1);
    await showList(page);
    await waitForPictograms(page, page.locator("main ol.easy"));
    await expect(page.locator("main ol.easy .picto img").first()).toBeVisible();
    expect(network.requestsMatching(/^https:\/\/static\.arasaac\.org\//).length).toBeGreaterThan(0);
  });
});
