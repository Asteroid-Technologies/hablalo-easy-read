import { useTranslation } from "react-i18next";
import { ExampleLinks } from "../components/ExampleLinks";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { Logo } from "../components/Logo";
import { SearchBox } from "../components/SearchBox";
import { useAppDispatch } from "../state/appContext";
import "./Home.css";

export function Home() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();

  return (
    <section className="home">
      <Logo size="large" />
      <p className="tagline">{t("tagline")}</p>
      <SearchBox variant="home" />
      <ExampleLinks />
      <LanguageSwitcher />
      <button
        type="button"
        className="how-link"
        aria-haspopup="dialog"
        onClick={() => {
          dispatch({ type: "openHow" });
        }}
      >
        {t("how")}
      </button>
    </section>
  );
}
