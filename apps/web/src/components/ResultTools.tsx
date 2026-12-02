import { useTranslation } from "react-i18next";
import { CardsIcon, PrinterIcon, SpeakerIcon } from "../icons/ui";
import { LevelSwitch } from "./LevelSwitch";

export function ResultTools() {
  const { t } = useTranslation();

  return (
    <div className="tools">
      <button type="button" className="tool" aria-disabled="true">
        <SpeakerIcon />
        <span>{t("listen")}</span>
      </button>
      <button type="button" className="tool" aria-disabled="true">
        <CardsIcon />
        <span>{t("cards")}</span>
      </button>
      <button type="button" className="tool" aria-disabled="true">
        <PrinterIcon />
        <span>{t("print")}</span>
      </button>
      <LevelSwitch />
    </div>
  );
}
