import type { Lang, Line } from "@hablalo/easy-read";
import { Pictogram } from "./Pictogram";

interface PictogramsProps {
  readonly line: Line;
  readonly lang: Lang;
}

const NO_KEYWORDS: readonly string[] = [""];

export function Pictograms({ line, lang }: PictogramsProps) {
  const keywords = line.keywords.length > 0 ? line.keywords : NO_KEYWORDS;

  return (
    <div className="pictos" aria-hidden="true">
      {keywords.map((keyword, index) => (
        <Pictogram key={index} keyword={keyword} lineText={line.text} lang={lang} />
      ))}
    </div>
  );
}
