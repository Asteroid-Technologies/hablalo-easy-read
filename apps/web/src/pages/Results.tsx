import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ResultList } from "../components/ResultList";
import { ResultTools } from "../components/ResultTools";
import { useLanguage } from "../hooks/useLanguage";
import { useAppState } from "../state/appContext";
import { applyView } from "../state/appState";
import "./Results.css";

const NO_LINES: readonly [] = [];

function useStatusText(): string {
  const { t } = useTranslation();
  const { status, result } = useAppState();
  if (status === "loading") return t("loading");
  if (status === "done") return t("lines", { count: result?.lines.length ?? 0 });
  return "";
}

export function Results() {
  const { t } = useTranslation();
  const { lang: interfaceLang } = useLanguage();
  const { result } = useAppState();
  const statusText = useStatusText();
  const headingId = useId();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const resultLang = result?.lang ?? interfaceLang;

  useEffect(() => {
    applyView("results");
    statusRef.current?.focus();
  }, []);

  return (
    <section className="results" aria-labelledby={headingId}>
      <h2 id={headingId} className="sr">
        {t("easyLbl")}
      </h2>
      <ResultTools />
      <p ref={statusRef} className="status" tabIndex={-1} aria-live="polite" aria-atomic="true">
        {statusText}
      </p>
      <ResultList lines={result?.lines ?? NO_LINES} lang={resultLang} />
      <details className="orig">
        <summary>{t("original")}</summary>
        <p lang={resultLang}>{result?.original ?? ""}</p>
      </details>
      <p className="note">{t("demoNote")}</p>
    </section>
  );
}
