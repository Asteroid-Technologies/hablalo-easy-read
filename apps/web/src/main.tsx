import "./lib/zodJitless";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/lexend/400.css";
import "@fontsource/lexend/600.css";
import "@fontsource/montserrat/latin-500.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/controls.css";
import faviconUrl from "@brand/hablalo-favicon.png";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { App } from "./App";
import "./styles/print.css";
import { createI18n, detectInitialLang } from "./i18n";
import { setFavicon } from "./lib/favicon";
import { applyPrefs, readStoredPrefs } from "./lib/prefs";
import { AppStateProvider } from "./state/AppStateProvider";

setFavicon(faviconUrl);
const stored = readStoredPrefs();
applyPrefs(stored.prefs);
const i18n = createI18n(detectInitialLang(stored.lang, navigator.language));

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root element in index.html.");

createRoot(container).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <AppStateProvider initialPrefs={stored.prefs}>
        <App />
      </AppStateProvider>
    </I18nextProvider>
  </StrictMode>,
);
