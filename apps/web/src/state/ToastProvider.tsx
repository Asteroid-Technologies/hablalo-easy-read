import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Toast } from "../components/Toast";
import { TOAST_DURATION_MS, ToastContext, type ToastControl } from "./toastContext";

interface ToastProviderProps {
  readonly children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => {
      setMessage("");
    }, TOAST_DURATION_MS);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  const control = useMemo<ToastControl>(() => ({ show }), [show]);

  return (
    <ToastContext value={control}>
      {children}
      <Toast message={message} />
    </ToastContext>
  );
}
