import type { Lang, Line } from "@hablalo/easy-read";
import { memo } from "react";
import { PictogramLine } from "./PictogramLine";

interface ResultListProps {
  readonly lines: readonly Line[];
  readonly lang: Lang;
  readonly activeIndex: number | null;
}

export const ResultList = memo(function ResultList({ lines, lang, activeIndex }: ResultListProps) {
  return (
    <ol className="easy" role="list" lang={lang}>
      {lines.map((line, index) => (
        <PictogramLine key={index} line={line} lang={lang} speaking={index === activeIndex} />
      ))}
    </ol>
  );
});
