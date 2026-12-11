import type { Lang } from "@hablalo/easy-read";
import { useCallback, useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import { useModal } from "../hooks/useModal";
import { CloseIcon } from "../icons/ui";
import { EXAMPLES, type Example } from "../lib/examples";
import { useAppDispatch, useAppState } from "../state/appContext";
import { useRun } from "../state/runContext";
import { PictogramLine } from "./PictogramLine";
import "./HowItWorksModal.css";

const HOW_STEPS = ["how1", "how2", "how3", "how4", "how5"] as const;

interface HowItWorksDialogProps {
  readonly example: Example;
  readonly lang: Lang;
}

function HowItWorksDialog({ example, lang }: HowItWorksDialogProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { run } = useRun();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    dispatch({ type: "closeHow" });
  }, [dispatch]);

  useModal(dialogRef, { onClose: close, initialFocus: closeRef });

  const closeOnBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) close();
  };

  const tryExample = () => {
    dispatch({ type: "setQuery", query: example.text });
    run({ text: example.text });
  };

  return (
    <div
      ref={dialogRef}
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label={t("how")}
      onClick={closeOnBackdrop}
    >
      <div className="modal-box">
        <button
          ref={closeRef}
          type="button"
          className="icon-btn close"
          aria-label={t("close")}
          title={t("close")}
          onClick={close}
        >
          <CloseIcon />
        </button>
        <h2 className="how-title">{t("howSteps")}</h2>
        <ol className="how-list" role="list">
          {HOW_STEPS.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
        <p className="how-privacy">{t("howPrivacy")}</p>
        <div className="ex-card">
          <div className="lbl">{t("exampleLbl")}</div>
          <blockquote>“{example.text}”</blockquote>
          <div className="arrow">
            <span aria-hidden="true">↓</span> {t("easyLbl")}
          </div>
          <ol className="easy ex-lines" role="list">
            {example.easy.map((line, index) => (
              <PictogramLine key={index} line={line} lang={lang} />
            ))}
          </ol>
        </div>
        <div className="ex-try">
          <button type="button" className="btn primary" onClick={tryExample}>
            {t("tryThis")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function HowItWorksModal() {
  const { howOpen } = useAppState();
  const { lang } = useLanguage();
  const example = EXAMPLES[lang][0];
  if (!howOpen || example === undefined) return null;
  return <HowItWorksDialog example={example} lang={lang} />;
}
