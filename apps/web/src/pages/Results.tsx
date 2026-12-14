import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { CardsMode } from "../components/CardsMode";
import { CardsPrint } from "../components/CardsPrint";
import { EasyReadLoader, type LoaderStep } from "../components/EasyReadLoader";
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

interface Progress {
  readonly loaderStep: LoaderStep | null;
  readonly found: number;
  readonly total: number;
  readonly statusText: string;
}

function useProgress(): Progress {
  const { t } = useTranslation();
  const { lang: interfaceLang } = useLanguage();
  const { status, result } = useAppState();
  const { voicesReady } = useSpeechStatus();
  const lines = result?.lines ?? NO_LINES;
  const pictograms = usePictogramProgress(lines, result?.lang ?? interfaceLang);
  const counts = { found: pictograms.done, total: pictograms.total };
  if (status === "loading") return { loaderStep: "simplify", ...counts, statusText: "" };
  if (status !== "done") return { loaderStep: null, ...counts, statusText: "" };
  if (pictograms.state === "searching") return { loaderStep: "pictos", ...counts, statusText: "" };
  if (!voicesReady) return { loaderStep: "voices", ...counts, statusText: "" };
  return { loaderStep: null, ...counts, statusText: t("lines", { count: lines.length }) };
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
  const { activeIndex, voicesReady } = useSpeechStatus();
  const { loaderStep, found, total, statusText } = useProgress();
  const headingId = useId();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const resultLang = result?.lang ?? interfaceLang;
  const lines = result?.lines ?? NO_LINES;
  const preparing = loaderStep !== null;
  const showCards = cards.view === "cards" && !preparing;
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
      {loaderStep !== null && (
        <EasyReadLoader
          step={loaderStep}
          aiDown={result?.aiDown ?? false}
          found={found}
          total={total}
          voicesReady={voicesReady}
        />
      )}
      {showCards && card !== undefined && (
        <CardsMode
          line={card}
          lang={resultLang}
          index={cards.index}
          count={lines.length}
          speaking={activeIndex === cards.index}
        />
      )}
      <ResultList
        lines={lines}
        lang={resultLang}
        activeIndex={activeIndex}
        hidden={showCards || preparing}
      />
      {showCards && <CardsPrint lines={lines} lang={resultLang} />}
      <details className="orig">
        <summary>{t("original")}</summary>
        <p lang={resultLang}>{result?.original ?? ""}</p>
      </details>
      <p className="note">{t("demoNote")}</p>
    </section>
  );
}
