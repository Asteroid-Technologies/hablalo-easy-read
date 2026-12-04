import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

function fitToContent(element: HTMLTextAreaElement | null): void {
  if (!element) return;
  element.style.height = "auto";
  element.style.height = `${String(element.scrollHeight)}px`;
}

export function useAutoGrow(
  value: string,
  layoutKey: string,
): RefObject<HTMLTextAreaElement | null> {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    fitToContent(ref.current);
  }, [value]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      fitToContent(ref.current);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [layoutKey]);

  useEffect(() => {
    const onResize = () => {
      fitToContent(ref.current);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return ref;
}
