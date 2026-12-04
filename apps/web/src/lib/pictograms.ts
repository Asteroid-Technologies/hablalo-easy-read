import {
  createPictogramFinder,
  isSafeImageUrl,
  type Lang,
  type PictogramFinder,
} from "@hablalo/easy-read";

export const LOCAL_ICON_PREFIX = "svg:";

export type ImagePreloader = (url: string) => Promise<void>;

export interface PictogramSource {
  findImage(keyword: string, lang: Lang): Promise<string | null>;
}

export interface PictogramSourceOptions {
  readonly finder: PictogramFinder;
  readonly preload: ImagePreloader;
}

export function isSearchableKeyword(keyword: string): boolean {
  return keyword.trim() !== "" && !keyword.startsWith(LOCAL_ICON_PREFIX);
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
    async findImage(keyword, lang) {
      if (!isSearchableKeyword(keyword)) return null;
      const url = await finder.find(keyword, lang);
      if (!isSafeImageUrl(url)) return null;
      await preload(url);
      return url;
    },
  };
}

export const pictogramSource: PictogramSource = createPictogramSource({
  finder: createPictogramFinder(),
  preload: preloadImage,
});
