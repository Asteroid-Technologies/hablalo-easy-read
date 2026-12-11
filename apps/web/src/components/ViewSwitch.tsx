import { useTranslation } from "react-i18next";
import { CardsIcon, ListIcon } from "../icons/ui";
import { useAppDispatch, useAppState } from "../state/appContext";
import type { ResultView } from "../state/appState";

export function ViewSwitch() {
  const { t } = useTranslation();
  const { cards } = useAppState();
  const dispatch = useAppDispatch();

  const choose = (view: ResultView) => {
    dispatch({ type: "setResultView", view });
  };

  return (
    <div className="seg view-switch" role="group" aria-label={t("view")} title={t("view")}>
      <button
        type="button"
        aria-pressed={cards.view === "cards"}
        onClick={(event) => {
          event.currentTarget.focus();
          choose("cards");
        }}
      >
        <CardsIcon />
        <span>{t("cards")}</span>
      </button>
      <button
        type="button"
        aria-pressed={cards.view === "list"}
        onClick={(event) => {
          event.currentTarget.focus();
          choose("list");
        }}
      >
        <ListIcon />
        <span>{t("list")}</span>
      </button>
    </div>
  );
}
