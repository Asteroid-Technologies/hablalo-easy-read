import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { CardsMode } from "../components/CardsMode";
import { CardsPrint } from "../components/CardsPrint";
import { ResultList } from "../components/ResultList";
import { ResultTools } from "../components/ResultTools";
import { useLanguage } from "../hooks/useLanguage";
import { usePictogramProgress } from "../hooks/usePictogramProgress";
import { RESULTS_STATUS_ID } from "../lib/focus";
import { useAppDispatch, useAppState } from "../state/appContext";
import { applyView } from "../state/appState";
import { useSpeech, useSpeechStatus } from "../state/speechContext";
import "./Results.css";

const NO_LINES: readonly [] = [];

function useStatusText(): string {
  const { t } = useTranslation();
  const { lang: interfaceLang } = useLanguage();
  const { status, result } = useAppState();
  const lines = result?.lines ?? NO_LINES;
  const pictograms = usePictogramProgress(lines, result?.lang ?? interfaceLang);
  if (status === "loading") return t("stepWrite");
  if (status !== "done") return "";
  if (pictograms === "searching") return t("stepPictos");
  return t("lines", { count: lines.length });
}

function useCardFollowsReading(activeIndex: number | null, following: boolean): void {
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (following && activeIndex !== null) dispatch({ type: "showCard", index: activeIndex });
  }, [activeIndex, dispatch, following]);
}

export function Results() {
  const { t } = useTranslation();
  const { lang: interfaceLang } = useLanguage();
  const { result, cards } = useAppState();
  const { stop } = useSpeech();
  const { activeIndex } = useSpeechStatus();
  const statusText = useStatusText();
  const headingId = useId();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const resultLang = result?.lang ?? interfaceLang;
  const lines = result?.lines ?? NO_LINES;
  const showCards = cards.view === "cards";
  const card = lines[cards.index];

  useEffect(() => {
    applyView("results");
    statusRef.current?.focus();
  }, []);

  useEffect(() => stop, [stop]);

  useCardFollowsReading(activeIndex, showCards);

  return (
    <section className="results" aria-labelledby={headingId}>
      <h2 id={headingId} className="sr">
        {t("easyLbl")}
      </h2>
      <ResultTools />
      <p
        ref={statusRef}
        id={RESULTS_STATUS_ID}
        className="status"
        tabIndex={-1}
        aria-live="polite"
        aria-atomic="true"
      >
        {statusText}
      </p>
      {showCards && card !== undefined && (
        <CardsMode
          line={card}
          lang={resultLang}
          index={cards.index}
          count={lines.length}
          speaking={activeIndex === cards.index}
        />
      )}
      <ResultList lines={lines} lang={resultLang} activeIndex={activeIndex} hidden={showCards} />
      {showCards && <CardsPrint lines={lines} lang={resultLang} />}
      <details className="orig">
        <summary>{t("original")}</summary>
        <p lang={resultLang}>{result?.original ?? ""}</p>
      </details>
      <p className="note">{t("demoNote")}</p>
    </section>
  );
}
