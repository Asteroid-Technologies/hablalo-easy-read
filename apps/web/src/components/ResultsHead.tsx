import { useCallback } from "react";
import { flushSync } from "react-dom";
import { focusQueryBox } from "../lib/focus";
import { useAppDispatch } from "../state/appContext";
import { useRun } from "../state/runContext";
import { BackButton } from "./BackButton";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";

export function ResultsHead() {
  const dispatch = useAppDispatch();
  const { cancel } = useRun();

  const goHome = useCallback(() => {
    cancel();
    flushSync(() => {
      dispatch({ type: "setView", view: "home" });
    });
    focusQueryBox();
  }, [cancel, dispatch]);

  return (
    <div className="results-head">
      <BackButton onClick={goHome} />
      <div className="results-head-main">
        <Logo size="small" onHome={goHome} />
        <SearchBox variant="results" />
      </div>
    </div>
  );
}
