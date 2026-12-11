import type { Lang, Line } from "@hablalo/easy-read";
import { useLanguage } from "../hooks/useLanguage";
import { Pictograms } from "./Pictograms";
import "./CardsPrint.css";

interface CardsPrintProps {
  readonly lines: readonly Line[];
  readonly lang: Lang;
}

export function CardsPrint({ lines, lang }: CardsPrintProps) {
  const { lang: interfaceLang } = useLanguage();

  return (
    <div className="cards-print" aria-hidden="true">
      {lines.map((line, index) => (
        <div key={index} className="print-card">
          <Pictograms line={line} lang={lang} />
          <p lang={lang === interfaceLang ? undefined : lang}>{line.text}</p>
        </div>
      ))}
    </div>
  );
}
