import type { Lang } from "@hablalo/easy-read";
import { render } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { App } from "../src/App";
import { createI18n } from "../src/i18n";
import { DEFAULT_PREFS, type Prefs } from "../src/lib/prefs";
import { AppStateProvider } from "../src/state/AppStateProvider";

export function renderApp(lang: Lang = "es", prefs: Prefs = DEFAULT_PREFS) {
  const i18n = createI18n(lang);
  const result = render(
    <I18nextProvider i18n={i18n}>
      <AppStateProvider initialPrefs={prefs}>
        <App />
      </AppStateProvider>
    </I18nextProvider>,
  );
  return { ...result, i18n };
}
