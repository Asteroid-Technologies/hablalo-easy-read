import { createContext, use } from "react";

export const TOAST_DURATION_MS = 2600;
export const TOAST_MAX_DURATION_MS = 60_000;

export type ToastId = number;

export interface ToastOptions {
  readonly durationMs?: number;
}

export interface ToastControl {
  readonly show: (message: string, options?: ToastOptions) => ToastId;
  readonly dismiss: (id: ToastId) => void;
}

export const ToastContext = createContext<ToastControl | null>(null);

export function useToast(): ToastControl {
  const control = use(ToastContext);
  if (control === null) throw new Error("useToast must be used inside ToastProvider.");
  return control;
}
