import { useTranslation } from "react-i18next";
import { ExampleLinks } from "../components/ExampleLinks";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { Logo } from "../components/Logo";
import { SearchBox } from "../components/SearchBox";
import "./Home.css";

export function Home() {
  const { t } = useTranslation();

  return (
    <section className="home">
      <Logo size="large" />
      <p className="tagline">{t("tagline")}</p>
      <SearchBox variant="home" />
      <ExampleLinks />
      <LanguageSwitcher />
    </section>
  );
}
