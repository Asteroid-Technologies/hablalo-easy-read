import { afterEach, describe, expect, it } from "vitest";
import { setFavicon } from "../src/lib/favicon";

afterEach(() => {
  document.head.innerHTML = "";
});

describe("setFavicon", () => {
  it("creates a single PNG icon link and reuses it on later calls", () => {
    setFavicon("/assets/first.png");
    const link = setFavicon("/assets/second.png");
    const icons = document.head.querySelectorAll('link[rel="icon"]');
    expect(icons).toHaveLength(1);
    expect(link.getAttribute("href")).toBe("/assets/second.png");
    expect(link.type).toBe("image/png");
  });
});
