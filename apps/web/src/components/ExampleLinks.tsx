import { Fragment, useId } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../hooks/useLanguage";
import { EXAMPLES } from "../lib/examples";
import { useAppDispatch } from "../state/appContext";
import { useRun } from "../state/runContext";
import "./ExampleLinks.css";

export function ExampleLinks() {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const dispatch = useAppDispatch();
  const { run } = useRun();
  const labelId = useId();

  return (
    <div className="examples" role="group" aria-labelledby={labelId}>
      <span id={labelId}>{t("try")}</span>{" "}
      {EXAMPLES[lang].map((example, index) => (
        <Fragment key={example.label}>
          {index > 0 && <span aria-hidden="true"> · </span>}
          <button
            type="button"
            onClick={() => {
              dispatch({ type: "setQuery", query: example.text });
              run({ text: example.text });
            }}
          >
            {example.label}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
