import { describe, expect, it } from "vitest";
import { ATTRIBUTION, escapeHtml, renderHtml, renderJson } from "../src/index.js";
import type { Lang, Line } from "../src/index.js";
import { LANG_CODES } from "./fixtures/examples.js";

const PICTO_URL = "https://static.arasaac.org/pictograms/900001/900001_300.png";

const SCHOOL_LINES: Line[] = [
  { text: "No hay escuela el lunes.", keywords: ["escuela", "lunes"] },
  { text: "Están arreglando el edificio.", keywords: ["arreglar"] },
];

describe("escapeHtml", () => {
  it("escapes & < > \" and '", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
  });
});

describe("renderHtml", () => {
  it("renders an ordered list with pictos and text", () => {
    const html = renderHtml([{ text: "Hola.", keywords: ["sol"] }], {
      lang: "es",
      pictograms: [[PICTO_URL]],
    });
    expect(html).toBe(
      `<ol class="easy-read" lang="es"><li><div class="pictos" aria-hidden="true"><div class="picto"><img src="${PICTO_URL}" alt="sol"></div></div><span>Hola.</span></li></ol>` +
        `<p class="attribution" lang="es">${ATTRIBUTION.es}</p>`,
    );
  });

  it("escapes line text to prevent XSS", () => {
    const html = renderHtml([{ text: "<script>alert(1)</script>", keywords: [] }], {
      lang: "en",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("escapes quotes in the alt attribute", () => {
    const html = renderHtml([{ text: "Hola.", keywords: ['x" onerror="alert(1)'] }], {
      lang: "es",
      pictograms: [[PICTO_URL]],
    });
    expect(html).toContain('alt="x&quot; onerror=&quot;alert(1)"');
    expect(html).not.toContain('onerror="');
  });

  it.each(["javascript:alert(1)", "http://example.com/a.png", "data:image/png;base64,AA", "nope"])(
    "drops unsafe image src %j and uses a letter placeholder",
    (url) => {
      const html = renderHtml([{ text: "Hola.", keywords: ["sol"] }], {
        lang: "es",
        pictograms: [[url]],
      });
      expect(html).not.toContain("<img");
      expect(html).toContain('<div class="picto">S</div>');
      expect(html).not.toContain("attribution");
    },
  );

  it("escapes the lang attribute", () => {
    const html = renderHtml([{ text: "Hola.", keywords: [] }], { lang: 'es"><b' as Lang });
    expect(html).toContain('<ol class="easy-read" lang="es&quot;&gt;&lt;b">');
  });

  it("uses the line text initial when there are no keywords", () => {
    const html = renderHtml([{ text: "lunes sin clase.", keywords: [] }], { lang: "es" });
    expect(html).toContain('<div class="picto">L</div>');
  });

  it("renders local icons through resolveIcon", () => {
    const html = renderHtml([{ text: "No hay escuela.", keywords: ["svg:calendar"] }], {
      lang: "es",
      resolveIcon: (name) => (name === "calendar" ? "<svg data-icon></svg>" : null),
    });
    expect(html).toContain('<div class="picto"><svg data-icon></svg></div>');
    expect(html).not.toContain("attribution");
  });

  it("falls back to the URL or a placeholder when resolveIcon has no icon", () => {
    const line: Line = { text: "No hay escuela.", keywords: ["svg:unknown"] };
    const resolveIcon = () => null;
    expect(renderHtml([line], { lang: "es", resolveIcon })).toContain('<div class="picto">S</div>');
    expect(renderHtml([line], { lang: "es", resolveIcon, pictograms: [[PICTO_URL]] })).toContain(
      `<img src="${PICTO_URL}" alt="svg:unknown">`,
    );
  });

  it("renders lines without pictogram URLs when the list is shorter than the lines", () => {
    const html = renderHtml(SCHOOL_LINES, { lang: "pt", pictograms: [[PICTO_URL]] });
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain('<div class="picto">L</div>');
    expect(html).toContain('<div class="picto">A</div>');
  });

  it("escapes the placeholder letter", () => {
    const html = renderHtml([{ text: "<b>.", keywords: [] }], { lang: "es" });
    expect(html).toContain('<div class="picto">&lt;</div>');
  });

  it.each(LANG_CODES)(
    "adds the %s attribution when at least one ARASAAC pictogram is shown",
    (lang) => {
      const html = renderHtml(SCHOOL_LINES, { lang, pictograms: [[null, PICTO_URL], [null]] });
      expect(html).toContain(
        `<p class="attribution" lang="${lang}">${escapeHtml(ATTRIBUTION[lang])}</p>`,
      );
    },
  );

  it("omits the attribution without ARASAAC pictograms or when disabled", () => {
    expect(renderHtml(SCHOOL_LINES, { lang: "es" })).not.toContain("attribution");
    expect(
      renderHtml(SCHOOL_LINES, { lang: "es", pictograms: [[PICTO_URL]], attribution: false }),
    ).not.toContain("attribution");
  });
});

describe("renderJson", () => {
  it("round-trips lines", () => {
    expect(JSON.parse(renderJson(SCHOOL_LINES))).toEqual({ lines: SCHOOL_LINES });
  });

  it("attaches safe pictogram URLs per line", () => {
    const json = renderJson(SCHOOL_LINES, [[PICTO_URL, "javascript:alert(1)"]]);
    expect(JSON.parse(json)).toEqual({
      lines: [{ ...SCHOOL_LINES[0], pictograms: [PICTO_URL, null] }, SCHOOL_LINES[1]],
    });
  });

  it("rejects lines that break the schema", () => {
    expect(() => renderJson([{ text: "Hola.", keywords: ["a", "b", "c"] }])).toThrow();
    expect(() => renderJson([{ text: "", keywords: [] }])).toThrow();
  });
});
