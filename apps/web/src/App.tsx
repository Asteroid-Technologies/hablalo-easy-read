import { Footer } from "./components/Footer";
import { TopBar } from "./components/TopBar";
import { Home } from "./pages/Home";

export function App() {
  return (
    <>
      <TopBar />
      <main>
        <Home />
      </main>
      <Footer />
    </>
  );
}
