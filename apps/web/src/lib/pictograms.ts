import {
  createPictogramFinder,
  isSafeImageUrl,
  sentenceKeywords,
  type Lang,
  type Line,
  type PictogramFinder,
} from "@hablalo/easy-read";

export const LOCAL_ICON_PREFIX = "svg:";
export const MAX_ALTERNATIVES = 2;

export type ImagePreloader = (url: string) => Promise<void>;

export interface PictogramSource {
  findImage(keyword: string, lang: Lang, alternatives?: readonly string[]): Promise<string | null>;
}

export interface PictogramQuery {
  readonly keyword: string;
  readonly alternatives: readonly string[];
}

export interface PictogramSourceOptions {
  readonly finder: PictogramFinder;
  readonly preload: ImagePreloader;
}

export function isSearchableKeyword(keyword: string): boolean {
  return keyword.trim() !== "" && !keyword.startsWith(LOCAL_ICON_PREFIX);
}

export function pictogramQueries(line: Line, lang: Lang): PictogramQuery[] {
  const own = new Set(line.keywords.map((keyword) => keyword.toLowerCase()));
  const spare = sentenceKeywords(line.text, lang)
    .filter((word) => !own.has(word))
    .slice(0, MAX_ALTERNATIVES);
  return line.keywords.map((keyword, index) => ({
    keyword,
    alternatives: [...spare.slice(index), ...spare.slice(0, index)],
  }));
}

export const preloadImage: ImagePreloader = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve();
    };
    image.onerror = () => {
      reject(new Error(`Could not load pictogram ${url}`));
    };
    image.src = url;
  });

export function createPictogramSource({
  finder,
  preload,
}: PictogramSourceOptions): PictogramSource {
  return {
    async findImage(keyword, lang, alternatives = []) {
      if (!isSearchableKeyword(keyword)) return null;
      for (const word of [keyword, ...alternatives]) {
        const url = await finder.find(word, lang);
        if (isSafeImageUrl(url)) {
          await preload(url);
          return url;
        }
      }
      return null;
    },
  };
}

export const pictogramSource: PictogramSource = createPictogramSource({
  finder: createPictogramFinder(),
  preload: preloadImage,
});
