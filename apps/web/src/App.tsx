import { useEffect, useRef } from "react";
import { A11yPanel } from "./components/A11yPanel";
import { CardsMode } from "./components/CardsMode";
import { Footer } from "./components/Footer";
import { HowItWorksModal } from "./components/HowItWorksModal";
import { ResultsHead } from "./components/ResultsHead";
import { TopBar } from "./components/TopBar";
import { focusQueryBox } from "./lib/focus";
import { Home } from "./pages/Home";
import { Results } from "./pages/Results";
import { useAppState } from "./state/appContext";

export function App() {
  const { view } = useAppState();
  const panelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    focusQueryBox();
  }, []);

  return (
    <>
      <TopBar panelButtonRef={panelButtonRef} />
      <A11yPanel toggleRef={panelButtonRef} />
      <main>
        {view === "home" ? (
          <Home />
        ) : (
          <>
            <ResultsHead />
            <Results />
          </>
        )}
      </main>
      <Footer />
      <HowItWorksModal />
      <CardsMode />
    </>
  );
}
