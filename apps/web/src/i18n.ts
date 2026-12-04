import { LangSchema, type Lang } from "@hablalo/easy-read";
import i18next, { type i18n as I18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { BRAND_NAME } from "./lib/brand";
import en from "./locales/en.json";
import es from "./locales/es.json";
import pt from "./locales/pt.json";

export const resources = {
  es: { translation: es },
  pt: { translation: pt },
  en: { translation: en },
} as const;

export const SUPPORTED_LANGS: readonly Lang[] = LangSchema.options;
export const DEFAULT_LANG: Lang = "es";

export function toSupportedLang(value: string | undefined): Lang | undefined {
  const result = LangSchema.safeParse(value?.slice(0, 2).toLowerCase());
  return result.success ? result.data : undefined;
}

export function detectInitialLang(
  saved: Lang | undefined,
  browserLanguage: string | undefined,
): Lang {
  return saved ?? toSupportedLang(browserLanguage) ?? DEFAULT_LANG;
}

export function syncDocumentLanguage(instance: I18n, doc: Document = document): void {
  const lang = toSupportedLang(instance.language) ?? DEFAULT_LANG;
  doc.documentElement.lang = lang;
  doc.title = `${BRAND_NAME} · ${instance.t("title", { lng: lang })}`;
}

export function createI18n(lang: Lang, doc: Document = document): I18n {
  const instance = i18next.createInstance();
  instance.on("languageChanged", () => {
    syncDocumentLanguage(instance, doc);
  });
  void instance.use(initReactI18next).init({
    resources,
    lng: lang,
    fallbackLng: DEFAULT_LANG,
    supportedLngs: SUPPORTED_LANGS,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  syncDocumentLanguage(instance, doc);
  return instance;
}
