import { createContext, use } from "react";

export const TOAST_DURATION_MS = 2600;

export interface ToastControl {
  readonly show: (message: string) => void;
}

export const ToastContext = createContext<ToastControl | null>(null);

export function useToast(): ToastControl {
  const control = use(ToastContext);
  if (control === null) throw new Error("useToast must be used inside ToastProvider.");
  return control;
}
