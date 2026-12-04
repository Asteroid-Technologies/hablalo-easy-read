import type { Level } from "@hablalo/easy-read";
import { useTranslation } from "react-i18next";
import { useAppDispatch, useAppState } from "../state/appContext";
import { useRun } from "../state/runContext";

export function LevelSwitch() {
  const { t } = useTranslation();
  const { level, query } = useAppState();
  const dispatch = useAppDispatch();
  const { run } = useRun();

  const choose = (next: Level) => {
    dispatch({ type: "setLevel", level: next });
    run({ text: query, level: next });
  };

  return (
    <div className="seg" role="group" aria-label={t("level")} title={t("level")}>
      <button
        type="button"
        aria-pressed={level === "easy"}
        onClick={() => {
          choose("easy");
        }}
      >
        {t("simple")}
      </button>
      <button
        type="button"
        aria-pressed={level === "very"}
        onClick={() => {
          choose("very");
        }}
      >
        {t("verySimple")}
      </button>
    </div>
  );
}
