import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { Logo } from "../components/Logo";
import "./Home.css";

export function Home() {
  const { t } = useTranslation();

  return (
    <section className="home">
      <Logo size="large" />
      <p className="tagline">{t("tagline")}</p>
      <LanguageSwitcher />
    </section>
  );
}
