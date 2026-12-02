import { useTranslation } from "react-i18next";
import { AccessibilityIcon } from "../icons/AccessibilityIcon";
import { useAppDispatch, useAppState } from "../state/appContext";
import "./TopBar.css";

export function TopBar() {
  const { t } = useTranslation();
  const { panelOpen } = useAppState();
  const dispatch = useAppDispatch();

  return (
    <header className="topbar">
      <button
        type="button"
        className="a11y-btn"
        aria-expanded={panelOpen}
        onClick={() => {
          dispatch({ type: "togglePanel" });
        }}
      >
        <AccessibilityIcon />
        <span>{t("a11y")}</span>
      </button>
    </header>
  );
}
