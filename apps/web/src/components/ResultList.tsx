import type { Lang, Line } from "@hablalo/easy-read";
import { memo } from "react";
import { PictogramLine } from "./PictogramLine";

interface ResultListProps {
  readonly lines: readonly Line[];
  readonly lang: Lang;
  readonly activeIndex: number | null;
  readonly hidden?: boolean;
}

export const ResultList = memo(function ResultList({
  lines,
  lang,
  activeIndex,
  hidden = false,
}: ResultListProps) {
  return (
    <ol className="easy" role="list" lang={lang} hidden={hidden}>
      {lines.map((line, index) => (
        <PictogramLine key={index} line={line} lang={lang} speaking={index === activeIndex} />
      ))}
    </ol>
  );
});
