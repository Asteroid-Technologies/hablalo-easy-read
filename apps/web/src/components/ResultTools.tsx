import { useTranslation } from "react-i18next";
import { useCards } from "../hooks/useCards";
import { CardsIcon, PrinterIcon, SpeakerIcon } from "../icons/ui";
import { printPage } from "../lib/print";
import { useAppState } from "../state/appContext";
import { useSpeech, useSpeechStatus } from "../state/speechContext";
import { LevelSwitch } from "./LevelSwitch";

export function ResultTools() {
  const { t } = useTranslation();
  const { result } = useAppState();
  const { speakLines, stop } = useSpeech();
  const { speaking } = useSpeechStatus();
  const cards = useCards();
  const label = speaking ? t("stop") : t("listen");
  const reserved = speaking ? t("listen") : t("stop");

  return (
    <div className="tools">
      <button
        type="button"
        className="tool"
        onClick={() => {
          if (speaking) stop();
          else if (result) speakLines(result.lines, result.lang);
        }}
      >
        <SpeakerIcon />
        <span className="tool-label">
          <span>{label}</span>
          <span aria-hidden="true">{reserved}</span>
        </span>
      </button>
      <button
        type="button"
        className="tool"
        onClick={(event) => {
          event.currentTarget.focus();
          cards.open();
        }}
      >
        <CardsIcon />
        <span>{t("cards")}</span>
      </button>
      <button
        type="button"
        className="tool"
        onClick={() => {
          printPage();
        }}
      >
        <PrinterIcon />
        <span>{t("print")}</span>
      </button>
      <LevelSwitch />
    </div>
  );
}
