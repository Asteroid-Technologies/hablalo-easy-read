import type { Lang, Line } from "@hablalo/easy-read";
import { Pictogram } from "./Pictogram";

interface PictogramLineProps {
  readonly line: Line;
  readonly lang: Lang;
}

const NO_KEYWORDS: readonly string[] = [""];

export function PictogramLine({ line, lang }: PictogramLineProps) {
  const keywords = line.keywords.length > 0 ? line.keywords : NO_KEYWORDS;

  return (
    <li>
      <div className="pictos" aria-hidden="true">
        {keywords.map((keyword, index) => (
          <Pictogram key={index} keyword={keyword} lineText={line.text} lang={lang} />
        ))}
      </div>
      <span>{line.text}</span>
    </li>
  );
}
