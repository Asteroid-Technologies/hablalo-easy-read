import { useEffect, useEffectEvent, type RefObject } from "react";

export function usePointerDownOutside(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  onOutside: (event: PointerEvent) => void,
): void {
  const handleOutside = useEffectEvent(onOutside);

  useEffect(() => {
    if (!active) return;
    const listener = (event: PointerEvent) => {
      const container = containerRef.current;
      if (container !== null && event.target instanceof Node && container.contains(event.target)) {
        return;
      }
      handleOutside(event);
    };
    document.addEventListener("pointerdown", listener);
    return () => {
      document.removeEventListener("pointerdown", listener);
    };
  }, [active, containerRef]);
}
