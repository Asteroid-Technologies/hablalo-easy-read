import type { Lang, Level } from "@hablalo/easy-read";
import { createContext, use } from "react";

export interface RunRequest {
  readonly text: string;
  readonly level?: Level;
  readonly lang?: Lang;
  readonly speak?: boolean;
}

export interface RunControl {
  readonly run: (request: RunRequest) => void;
  readonly cancel: () => void;
  readonly claimRunSignal: () => AbortSignal;
}

export const RunContext = createContext<RunControl | null>(null);

export function useRun(): RunControl {
  const control = use(RunContext);
  if (control === null) throw new Error("useRun must be used inside RunProvider.");
  return control;
}
