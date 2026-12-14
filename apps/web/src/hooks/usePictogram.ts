import type { Lang } from "@hablalo/easy-read";
import { useEffect, useState } from "react";
import { isSearchableKeyword, type PictogramSource } from "../lib/pictograms";

interface FoundImage {
  readonly key: string;
  readonly url: string;
}

const NO_ALTERNATIVES: readonly string[] = [];

export function usePictogram(
  keyword: string,
  lang: Lang,
  source: PictogramSource,
  alternatives: readonly string[] = NO_ALTERNATIVES,
): string | null {
  const [found, setFound] = useState<FoundImage | null>(null);
  const key = [lang, keyword, ...alternatives].join(":");

  useEffect(() => {
    if (!isSearchableKeyword(keyword)) return;
    let active = true;
    source.findImage(keyword, lang, alternatives).then(
      (url) => {
        if (active && url !== null) setFound({ key, url });
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key already encodes the alternatives
  }, [key, keyword, lang, source]);

  return found?.key === key ? found.url : null;
}
