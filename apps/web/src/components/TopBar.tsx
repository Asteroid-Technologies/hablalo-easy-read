import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityIcon } from "../icons/AccessibilityIcon";
import { A11Y_PANEL_ID } from "../lib/focus";
import { useAppDispatch, useAppState } from "../state/appContext";
import "./TopBar.css";

interface TopBarProps {
  readonly panelButtonRef?: Ref<HTMLButtonElement>;
}

export function TopBar({ panelButtonRef }: TopBarProps) {
  const { t } = useTranslation();
  const { panelOpen } = useAppState();
  const dispatch = useAppDispatch();

  return (
    <header className="topbar">
      <button
        ref={panelButtonRef}
        type="button"
        className="a11y-btn"
        aria-expanded={panelOpen}
        aria-controls={A11Y_PANEL_ID}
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
