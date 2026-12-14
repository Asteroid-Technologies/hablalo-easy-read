import type { Lang, Line } from "@hablalo/easy-read";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useCards } from "../hooks/useCards";
import { useLanguage } from "../hooks/useLanguage";
import { Pictograms } from "./Pictograms";
import "./CardsMode.css";

interface CardsModeProps {
  readonly line: Line;
  readonly lang: Lang;
  readonly index: number;
  readonly count: number;
  readonly speaking: boolean;
}

const CARD_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

function hasModifier(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

export function CardsMode({ line, lang, index, count, speaking }: CardsModeProps) {
  const { t } = useTranslation();
  const { lang: interfaceLang } = useLanguage();
  const { show } = useCards(index, speaking);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = CARD_STEPS[event.key];
    if (step === undefined || hasModifier(event)) return;
    event.preventDefault();
    show(index + step);
  };

  return (
    <section className="cards-view" aria-label={t("cards")} onKeyDown={onKeyDown}>
      <div className={speaking ? "card speaking" : "card"}>
        <Pictograms line={line} lang={lang} />
        <p aria-live="polite" lang={lang === interfaceLang ? undefined : lang}>
          {line.text}
        </p>
      </div>
      <div className="cards-nav">
        <button
          type="button"
          className="btn"
          onClick={() => {
            show(index - 1);
          }}
        >
          {t("prev")}
        </button>
        <span className="counter">
          <span aria-hidden="true">
            {index + 1} / {count}
          </span>
          <span className="sr">{t("cardOf", { n: index + 1, count })}</span>
        </span>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            show(index + 1);
          }}
        >
          {t("next")}
        </button>
      </div>
    </section>
  );
}
