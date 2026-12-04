import type { Lang, Line } from "@hablalo/easy-read";
import { memo, useRef } from "react";
import { useScrollIntoView } from "../hooks/useScrollIntoView";
import { Pictograms } from "./Pictograms";

interface PictogramLineProps {
  readonly line: Line;
  readonly lang: Lang;
  readonly speaking?: boolean;
}

export const PictogramLine = memo(function PictogramLine({
  line,
  lang,
  speaking = false,
}: PictogramLineProps) {
  const ref = useRef<HTMLLIElement>(null);
  useScrollIntoView(ref, speaking);

  return (
    <li ref={ref} className={speaking ? "speaking" : undefined}>
      <Pictograms line={line} lang={lang} />
      <span>{line.text}</span>
    </li>
  );
});
