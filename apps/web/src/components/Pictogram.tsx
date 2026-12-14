import type { Lang } from "@hablalo/easy-read";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { usePictogram } from "../hooks/usePictogram";
import { Calendar } from "../icons/Calendar";
import { NoSchool } from "../icons/NoSchool";
import { Wrench } from "../icons/Wrench";
import { LOCAL_ICON_PREFIX, pictogramSource, type PictogramSource } from "../lib/pictograms";

interface PictogramProps {
  readonly keyword: string;
  readonly lineText: string;
  readonly lang: Lang;
  readonly alternatives?: readonly string[];
  readonly source?: PictogramSource;
}

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function initialOf(text: string): string {
  const first = graphemes.segment(text)[Symbol.iterator]().next();
  return (first.done ? "?" : first.value.segment).toUpperCase();
}

function useLocalIcon(keyword: string, lang: Lang): ReactNode {
  const { t } = useTranslation();
  if (!keyword.startsWith(LOCAL_ICON_PREFIX)) return null;
  switch (keyword.slice(LOCAL_ICON_PREFIX.length)) {
    case "calendar":
      return <Calendar day={t("calendarDay", { lng: lang })} />;
    case "noschool":
      return <NoSchool />;
    case "wrench":
      return <Wrench />;
    default:
      return null;
  }
}

export function Pictogram({
  keyword,
  lineText,
  lang,
  alternatives,
  source = pictogramSource,
}: PictogramProps) {
  const icon = useLocalIcon(keyword, lang);
  const imageUrl = usePictogram(keyword, lang, source, alternatives);
  const isLocal = keyword.startsWith(LOCAL_ICON_PREFIX);
  const letter = initialOf(isLocal ? lineText : keyword || lineText);

  return (
    <div className="picto">
      {icon ?? (imageUrl === null ? letter : <img src={imageUrl} alt={keyword} decoding="async" />)}
    </div>
  );
}
