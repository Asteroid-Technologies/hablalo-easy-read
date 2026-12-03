import { CardsMode } from "./components/CardsMode";
import { Footer } from "./components/Footer";
import { ResultsHead } from "./components/ResultsHead";
import { TopBar } from "./components/TopBar";
import { Home } from "./pages/Home";
import { Results } from "./pages/Results";
import { useAppState } from "./state/appContext";

export function App() {
  const { view } = useAppState();

  return (
    <>
      <TopBar />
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
      <CardsMode />
    </>
  );
}
