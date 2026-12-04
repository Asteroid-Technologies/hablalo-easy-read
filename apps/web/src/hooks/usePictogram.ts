import type { Lang } from "@hablalo/easy-read";
import { useEffect, useState } from "react";
import { isSearchableKeyword, type PictogramSource } from "../lib/pictograms";

interface FoundImage {
  readonly key: string;
  readonly url: string;
}

export function usePictogram(keyword: string, lang: Lang, source: PictogramSource): string | null {
  const [found, setFound] = useState<FoundImage | null>(null);
  const key = `${lang}:${keyword}`;

  useEffect(() => {
    if (!isSearchableKeyword(keyword)) return;
    let active = true;
    source.findImage(keyword, lang).then(
      (url) => {
        if (active && url !== null) setFound({ key, url });
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [key, keyword, lang, source]);

  return found?.key === key ? found.url : null;
}
