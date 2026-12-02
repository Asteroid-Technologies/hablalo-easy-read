import type { Lang } from "@hablalo/easy-read";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_LANG, toSupportedLang } from "../i18n";

export interface LanguageControl {
  readonly lang: Lang;
  readonly changeLanguage: (next: Lang) => void;
}

export function useLanguage(): LanguageControl {
  const { i18n } = useTranslation();
  const lang = toSupportedLang(i18n.language) ?? DEFAULT_LANG;
  const changeLanguage = useCallback(
    (next: Lang) => {
      void i18n.changeLanguage(next);
    },
    [i18n],
  );
  return { lang, changeLanguage };
}
