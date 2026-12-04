import type { Lang, Line } from "@hablalo/easy-read";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useCards } from "../hooks/useCards";
import { useLanguage } from "../hooks/useLanguage";
import { useModal } from "../hooks/useModal";
import { CloseIcon } from "../icons/ui";
import { useAppState } from "../state/appContext";
import { Pictograms } from "./Pictograms";
import "./CardsMode.css";

interface CardsDialogProps {
  readonly line: Line;
  readonly lang: Lang;
  readonly index: number;
  readonly count: number;
}

const CARD_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

function hasModifier(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

function CardsDialog({ line, lang, index, count }: CardsDialogProps) {
  const { t } = useTranslation();
  const { lang: interfaceLang } = useLanguage();
  const { show, close } = useCards();
  const dialogRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useModal(dialogRef, {
    onClose: close,
    initialFocus: nextRef,
    onKeyDown: (event) => {
      const step = CARD_STEPS[event.key];
      if (step === undefined || hasModifier(event)) return;
      event.preventDefault();
      show(index + step);
    },
  });

  return (
    <div className="cards" role="dialog" aria-modal="true" aria-label={t("cards")} ref={dialogRef}>
      <button
        type="button"
        className="icon-btn close"
        aria-label={t("close")}
        title={t("close")}
        onClick={close}
      >
        <CloseIcon />
      </button>
      <div className="card">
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
          {index + 1} / {count}
        </span>
        <button
          ref={nextRef}
          type="button"
          className="btn primary"
          onClick={() => {
            show(index + 1);
          }}
        >
          {t("next")}
        </button>
      </div>
    </div>
  );
}

export function CardsMode() {
  const { cards, result } = useAppState();
  const line = result?.lines[cards.index];
  if (!cards.open || !result || !line) return null;
  return (
    <CardsDialog line={line} lang={result.lang} index={cards.index} count={result.lines.length} />
  );
}
