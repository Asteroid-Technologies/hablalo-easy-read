import { expect, test } from "./fixtures";
import { openHome, queryBox } from "./support/app";
import { EXAMPLES, msg, pageTitle } from "./support/i18n";

test.describe("E7 language", () => {
  test("switches every text, keeps the focus and persists after reload", async ({ page }) => {
    await openHome(page);
    await page.getByRole("button", { name: msg("pt", "name"), exact: true }).click();

    await expect(page.locator("html")).toHaveAttribute("lang", "pt");
    await expect(page).toHaveTitle(pageTitle("pt"));
    await expect(page.locator(".tagline")).toHaveText(msg("pt", "tagline"));
    await expect(page.getByRole("button", { name: msg("pt", "go"), exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: msg("pt", "read"), exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: msg("pt", "how"), exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: msg("pt", "a11y"), exact: true })).toBeVisible();
    for (const chosen of EXAMPLES.pt) {
      await expect(page.getByRole("button", { name: chosen.label, exact: true })).toBeVisible();
    }
    await expect(queryBox(page)).toHaveAccessibleName(msg("pt", "placeholder"));
    await expect(page.getByRole("button", { name: msg("es", "name"), exact: true })).toBeFocused();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "pt");
    await expect(page.locator(".tagline")).toHaveText(msg("pt", "tagline"));
  });
});
