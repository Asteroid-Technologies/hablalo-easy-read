import { useCallback } from "react";
import { flushSync } from "react-dom";
import { focusQueryBox } from "../lib/focus";
import { useAppDispatch } from "../state/appContext";
import { useRun } from "../state/runContext";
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
      <Logo size="small" onHome={goHome} />
      <SearchBox variant="results" />
    </div>
  );
}
