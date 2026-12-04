import { ATTRIBUTION } from "./constants.js";
import { SimplifyResponseSchema } from "./schemas.js";
import type { Lang, Line } from "./schemas.js";

export type PictogramUrls = readonly (readonly (string | null)[])[];

/** The returned string is inserted as raw HTML: it must be trusted markup, never user input. */
export type IconResolver = (name: string) => string | null;

export interface RenderHtmlOptions {
  readonly lang: Lang;
  readonly pictograms?: PictogramUrls;
  readonly resolveIcon?: IconResolver;
  readonly attribution?: boolean;
}

export interface RenderedLine extends Line {
  readonly pictograms?: (string | null)[];
}

interface PictoMarkup {
  readonly html: string;
  readonly fromArasaac: boolean;
}

const LOCAL_ICON_PREFIX = "svg:";

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export function isSafeImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function placeholderLetter(keyword: string, lineText: string): string {
  return escapeHtml((keyword || lineText || "?").charAt(0).toUpperCase());
}

function renderLocalIcon(keyword: string, resolveIcon?: IconResolver): string | null {
  if (!resolveIcon || !keyword.startsWith(LOCAL_ICON_PREFIX)) return null;
  return resolveIcon(keyword.slice(LOCAL_ICON_PREFIX.length));
}

function renderPicto(
  keyword: string,
  line: Line,
  url: string | null | undefined,
  resolveIcon?: IconResolver,
): PictoMarkup {
  const icon = renderLocalIcon(keyword, resolveIcon);
  if (icon !== null) return { html: icon, fromArasaac: false };
  if (isSafeImageUrl(url)) {
    return {
      html: `<img src="${escapeHtml(url)}" alt="${escapeHtml(keyword)}">`,
      fromArasaac: true,
    };
  }
  return { html: placeholderLetter(keyword, line.text), fromArasaac: false };
}

function keywordsOf(line: Line): readonly string[] {
  return line.keywords.length ? line.keywords : [""];
}

function renderLine(line: Line, urls: readonly (string | null)[], resolveIcon?: IconResolver) {
  const pictos = keywordsOf(line).map((keyword, index) =>
    renderPicto(keyword, line, urls[index], resolveIcon),
  );
  const pictosHtml = pictos.map((picto) => `<div class="picto">${picto.html}</div>`).join("");
  return {
    html: `<li><div class="pictos" aria-hidden="true">${pictosHtml}</div><span>${escapeHtml(line.text)}</span></li>`,
    usesArasaac: pictos.some((picto) => picto.fromArasaac),
  };
}

export function renderHtml(lines: readonly Line[], options: RenderHtmlOptions): string {
  const { lang, pictograms = [], resolveIcon, attribution = true } = options;
  const langAttribute = escapeHtml(lang);
  const rendered = lines.map((line, index) =>
    renderLine(line, pictograms[index] ?? [], resolveIcon),
  );
  const list = `<ol class="easy-read" lang="${langAttribute}">${rendered.map((item) => item.html).join("")}</ol>`;
  const showAttribution = attribution && rendered.some((item) => item.usesArasaac);
  if (!showAttribution) return list;
  return `${list}<p class="attribution" lang="${langAttribute}">${escapeHtml(ATTRIBUTION[lang])}</p>`;
}

function withPictograms(line: Line, urls: readonly (string | null)[] | undefined): RenderedLine {
  if (!urls) return line;
  return { ...line, pictograms: urls.map((url) => (isSafeImageUrl(url) ? url : null)) };
}

export function renderJson(lines: readonly Line[], pictograms?: PictogramUrls): string {
  const validated = SimplifyResponseSchema.parse({ lines });
  const output = validated.lines.map((line, index) => withPictograms(line, pictograms?.[index]));
  return JSON.stringify({ lines: output });
}
