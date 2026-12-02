import { useCallback } from "react";
import { flushSync } from "react-dom";
import { focusQueryBox } from "../lib/focus";
import { useAppDispatch } from "../state/appContext";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";

export function ResultsHead() {
  const dispatch = useAppDispatch();

  const goHome = useCallback(() => {
    flushSync(() => {
      dispatch({ type: "setView", view: "home" });
    });
    focusQueryBox();
  }, [dispatch]);

  return (
    <div className="results-head">
      <Logo size="small" onHome={goHome} />
      <SearchBox variant="results" />
    </div>
  );
}
