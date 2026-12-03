import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Toast } from "../components/Toast";
import {
  TOAST_DURATION_MS,
  TOAST_MAX_DURATION_MS,
  ToastContext,
  type ToastControl,
  type ToastId,
  type ToastOptions,
} from "./toastContext";

interface ToastProviderProps {
  readonly children: ReactNode;
}

const NO_TOAST: ToastId = 0;

export function ToastProvider({ children }: ToastProviderProps) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastId = useRef<ToastId>(NO_TOAST);
  const visibleId = useRef<ToastId>(NO_TOAST);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    visibleId.current = NO_TOAST;
    setMessage("");
  }, []);

  const show = useCallback(
    (next: string, { durationMs = TOAST_DURATION_MS }: ToastOptions = {}) => {
      clearTimeout(timer.current);
      lastId.current += 1;
      const id = lastId.current;
      visibleId.current = id;
      setMessage(next);
      timer.current = setTimeout(hide, Math.min(durationMs, TOAST_MAX_DURATION_MS));
      return id;
    },
    [hide],
  );

  const dismiss = useCallback(
    (id: ToastId) => {
      if (id === visibleId.current) hide();
    },
    [hide],
  );

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  const control = useMemo<ToastControl>(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={control}>
      {children}
      <Toast message={message} />
    </ToastContext>
  );
}
