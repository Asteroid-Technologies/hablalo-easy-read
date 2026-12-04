import type { Lang } from "@hablalo/easy-read";
import { Fragment, useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import { SUPPORTED_LANGS } from "../i18n";
import "./LanguageSwitcher.css";

export function LanguageSwitcher() {
  const { t } = useTranslation();
  const { lang, changeLanguage } = useLanguage();
  const labelId = useId();
  const buttons = useRef(new Map<Lang, HTMLButtonElement>());
  const focusAfterChange = useRef<Lang | null>(null);

  useEffect(() => {
    const target = focusAfterChange.current;
    if (target === null) return;
    focusAfterChange.current = null;
    buttons.current.get(target)?.focus();
  }, [lang]);

  const others = SUPPORTED_LANGS.filter((candidate) => candidate !== lang);

  return (
    <div className="offered" role="group" aria-labelledby={labelId}>
      <span id={labelId}>{t("offered")}</span>{" "}
      {others.map((other, index) => (
        <Fragment key={other}>
          {index > 0 && <span aria-hidden="true"> · </span>}
          <button
            type="button"
            lang={other}
            ref={(element) => {
              if (element) buttons.current.set(other, element);
              return () => {
                buttons.current.delete(other);
              };
            }}
            onClick={() => {
              focusAfterChange.current = lang;
              changeLanguage(other);
            }}
          >
            {t("name", { lng: other })}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
