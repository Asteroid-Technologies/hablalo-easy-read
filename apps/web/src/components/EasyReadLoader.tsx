import { ATTRIBUTION } from "@hablalo/easy-read";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import "./EasyReadLoader.css";

export type LoaderStep = "read" | "simplify" | "pictos" | "voices";

const STEPS: readonly LoaderStep[] = ["read", "simplify", "pictos", "voices"];

export const LOADER_PICTOS = {
  read: 7141,
  simplify: 4645,
  pictos: 6946,
  voices: 39687,
  wait: 8109,
  slow: 4676,
} as const;

export const SLOW_HINT_MS = 8000;

type StepState = "done" | "active" | "pending";

function pictoUrl(id: number): string {
  return `https://static.arasaac.org/pictograms/${String(id)}/${String(id)}_300.png`;
}

function Picto({ id, size }: { readonly id: number; readonly size: number }) {
  return <img className="pic" src={pictoUrl(id)} alt="" width={size} height={size} />;
}

function stepState(step: LoaderStep, current: LoaderStep, voicesReady: boolean): StepState {
  if (step === "voices" && voicesReady) return "done";
  const index = STEPS.indexOf(step);
  const currentIndex = STEPS.indexOf(current);
  if (index < currentIndex) return "done";
  return index === currentIndex ? "active" : "pending";
}

function useSlowHint(step: LoaderStep): boolean {
  const [slow, setSlow] = useState<LoaderStep | null>(null);
  useEffect(() => {
    if (step !== "simplify") return;
    const timer = setTimeout(() => {
      setSlow(step);
    }, SLOW_HINT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [step]);
  return step === "simplify" && slow === step;
}

interface EasyReadLoaderProps {
  readonly step: LoaderStep;
  readonly aiDown: boolean;
  readonly found: number;
  readonly total: number;
  readonly voicesReady: boolean;
}

export function EasyReadLoader({ step, aiDown, found, total, voicesReady }: EasyReadLoaderProps) {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const titleId = useId();
  const slow = useSlowHint(step);
  const labels: Record<LoaderStep, string> = {
    read: t("loadRead"),
    simplify: aiDown ? t("loadSimplifyNoAi") : t("loadSimplify"),
    pictos: t("loadPictos"),
    voices: t("loadVoices"),
  };
  const count = step === "pictos" && total > 0 ? t("pictoCount", { found, total }) : "";

  return (
    <section className="erl" aria-busy="true" aria-labelledby={titleId}>
      <h3 id={titleId}>{t("loadTitle")}</h3>
      <ol role="list">
        {STEPS.map((item) => {
          const state = stepState(item, step, voicesReady);
          return (
            <li
              key={item}
              data-state={state}
              aria-current={state === "active" ? "step" : undefined}
            >
              <span className="ico" aria-hidden="true">
                <Picto id={LOADER_PICTOS[item]} size={64} />
              </span>
              <span>
                <span className="lbl">{labels[item]}</span>
                {item === "pictos" && count !== "" && <span className="sub">{count}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="bar" data-indeterminate={count === "" ? "" : undefined} aria-hidden="true">
        <span style={count === "" ? undefined : { width: `${String((found / total) * 100)}%` }} />
      </div>
      {aiDown && (
        <div className="warn">
          <Picto id={LOADER_PICTOS.slow} size={56} />
          <span>
            <b>{t("loadNoAiTitle")}</b>
            {t("loadNoAiBody")}
          </span>
        </div>
      )}
      {slow && (
        <p className="hint">
          <Picto id={LOADER_PICTOS.wait} size={48} />
          <span>{t("loadSlow")}</span>
        </p>
      )}
      <p className="sr" role="status" aria-live="polite">
        {labels[step]}
      </p>
      <p className="credit">{ATTRIBUTION[lang]}</p>
    </section>
  );
}
