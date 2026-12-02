import { ATTRIBUTION } from "@hablalo/easy-read";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import "./Footer.css";

export function Footer() {
  const { t } = useTranslation();
  const { lang } = useLanguage();

  return (
    <footer>
      <div className="in">
        <span>{ATTRIBUTION[lang]}</span>
        <span>{t("code")}</span>
      </div>
    </footer>
  );
}
