import { useCallback, useEffect, useMemo, useRef, type FocusEvent, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import { usePointerDownOutside } from "../hooks/usePointerDownOutside";
import { usePrefs, type FontSize, type TogglePref } from "../hooks/usePrefs";
import { A11Y_PANEL_ID } from "../lib/focus";
import { useAppDispatch, useAppState } from "../state/appContext";
import "./A11yPanel.css";

const RATE_MIN = 0.6;
const RATE_MAX = 1.3;
const RATE_STEP = 0.1;

const FONT_SIZES = [
  { fs: 0, label: "sizeNormal" },
  { fs: 1, label: "sizeLarge" },
  { fs: 2, label: "sizeXLarge" },
] as const satisfies readonly { readonly fs: FontSize; readonly label: string }[];

const SWITCHES = [
  { key: "hc", label: "contrast", id: "Hc" },
  { key: "dark", label: "dark", id: "Dark" },
  { key: "dys", label: "dys", id: "Dys" },
] as const satisfies readonly {
  readonly key: TogglePref;
  readonly label: string;
  readonly id: string;
}[];

interface A11yPanelProps {
  readonly toggleRef: RefObject<HTMLElement | null>;
}

function isInside(element: HTMLElement | null, target: EventTarget | null): boolean {
  return element !== null && target instanceof Node && element.contains(target);
}

function usePanelDismiss(
  panelRef: RefObject<HTMLElement | null>,
  toggleRef: RefObject<HTMLElement | null>,
  open: boolean,
) {
  const dispatch = useAppDispatch();
  const close = useCallback(() => {
    dispatch({ type: "closePanel" });
  }, [dispatch]);

  usePointerDownOutside(panelRef, open, (event) => {
    if (!isInside(toggleRef.current, event.target)) close();
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const hadFocus = isInside(panelRef.current, document.activeElement);
      close();
      if (hadFocus) toggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [close, open, panelRef, toggleRef]);

  return useCallback(
    (event: FocusEvent<HTMLElement>) => {
      const next = event.relatedTarget;
      if (next === null || isInside(panelRef.current, next)) return;
      if (isInside(toggleRef.current, next)) return;
      close();
    },
    [close, panelRef, toggleRef],
  );
}

export function A11yPanel({ toggleRef }: A11yPanelProps) {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const { panelOpen } = useAppState();
  const { prefs, setFontSize, toggle, setRate } = usePrefs();
  const panelRef = useRef<HTMLDivElement>(null);
  const activeSizeRef = useRef<HTMLButtonElement>(null);
  const onBlur = usePanelDismiss(panelRef, toggleRef, panelOpen);
  const rateFormat = useMemo(
    () => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [lang],
  );

  useEffect(() => {
    if (panelOpen) activeSizeRef.current?.focus();
  }, [panelOpen]);

  return (
    <div
      ref={panelRef}
      className="panel"
      id={A11Y_PANEL_ID}
      role="dialog"
      aria-labelledby="panelTitle"
      tabIndex={-1}
      hidden={!panelOpen}
      onBlur={onBlur}
    >
      <h2 id="panelTitle">{t("a11y")}</h2>
      <div className="row">
        <span id="lblSize">{t("size")}</span>
        <div className="seg" role="group" aria-labelledby="lblSize">
          {FONT_SIZES.map(({ fs, label }) => (
            <button
              key={fs}
              ref={prefs.fs === fs ? activeSizeRef : undefined}
              type="button"
              className={`fs-a${String(fs)}`}
              aria-pressed={prefs.fs === fs}
              aria-label={t(label)}
              onClick={() => {
                setFontSize(fs);
              }}
            >
              A
            </button>
          ))}
        </div>
      </div>
      {SWITCHES.map(({ key, label, id }) => (
        <div className="row" key={key}>
          <label id={`lbl${id}`} htmlFor={`sw${id}`}>
            {t(label)}
          </label>
          <button
            id={`sw${id}`}
            type="button"
            className="switch"
            role="switch"
            aria-checked={prefs[key]}
            aria-labelledby={`lbl${id}`}
            onClick={() => {
              toggle(key);
            }}
          />
        </div>
      ))}
      <div className="row">
        <label htmlFor="rate">{t("speed")}</label>
        <input
          id="rate"
          type="range"
          min={RATE_MIN}
          max={RATE_MAX}
          step={RATE_STEP}
          value={prefs.rate}
          aria-valuetext={rateFormat.format(prefs.rate)}
          onChange={(event) => {
            setRate(Number(event.currentTarget.value));
          }}
        />
      </div>
    </div>
  );
}
