import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAutoGrow } from "../hooks/useAutoGrow";
import { useDictation } from "../hooks/useDictation";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { CameraIcon, CloseIcon, MicIcon, SendIcon } from "../icons/ui";
import { QUERY_INPUT_ID } from "../lib/focus";
import { useAppDispatch, useAppState } from "../state/appContext";
import { useRun } from "../state/runContext";
import { AddMenu } from "./AddMenu";
import "./SearchBox.css";

export const NARROW_SCREEN_QUERY = "(max-width:560px)";

interface SearchBoxProps {
  readonly variant: "home" | "results";
}

function isSubmitKey(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
  return event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing;
}

export function SearchBox({ variant }: SearchBoxProps) {
  const { t } = useTranslation();
  const { query, prefs } = useAppState();
  const dispatch = useAppDispatch();
  const { run } = useRun();
  const isNarrow = useMediaQuery(NARROW_SCREEN_QUERY);
  const textareaRef = useAutoGrow(query, `${String(prefs.fs)}|${String(prefs.dys)}`);
  const dictation = useDictation();

  const submit = () => {
    run({ text: query });
  };

  const clear = () => {
    dispatch({ type: "setQuery", query: "" });
    textareaRef.current?.focus();
  };

  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="box">
        <AddMenu />
        <label htmlFor={QUERY_INPUT_ID} className="sr">
          {t("placeholder")}
        </label>
        <textarea
          ref={textareaRef}
          id={QUERY_INPUT_ID}
          rows={1}
          value={query}
          placeholder={isNarrow ? t("phShort") : t("placeholder")}
          onChange={(event) => {
            dispatch({ type: "setQuery", query: event.target.value });
          }}
          onKeyDown={(event) => {
            if (!isSubmitKey(event)) return;
            event.preventDefault();
            submit();
          }}
        />
        {query !== "" && (
          <button
            type="button"
            className="icon-btn clear"
            aria-label={t("clear")}
            title={t("clear")}
            onClick={clear}
          >
            <CloseIcon />
          </button>
        )}
        <button
          type="button"
          className="icon-btn mic"
          aria-label={t("mic")}
          title={t("mic")}
          aria-pressed={dictation.listening}
          onClick={dictation.toggle}
        >
          <MicIcon />
        </button>
        <button
          type="button"
          className="icon-btn cam"
          aria-label={t("photo")}
          title={t("photo")}
          disabled
        >
          <CameraIcon />
        </button>
        {variant !== "home" && (
          <button type="submit" className="icon-btn send" aria-label={t("go")} title={t("go")}>
            <SendIcon />
          </button>
        )}
      </div>
      {variant === "home" && (
        <div className="actions">
          <button type="submit" className="btn primary">
            {t("go")}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              run({ text: query, speak: true });
            }}
          >
            {t("read")}
          </button>
        </div>
      )}
    </form>
  );
}
