import { useEffect, useEffectEvent, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const BACKGROUND = "header, main, footer";

export interface ModalOptions {
  readonly onClose: () => void;
  readonly initialFocus?: RefObject<HTMLElement | null>;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
}

function focusableIn(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

function trapTab(container: HTMLElement, event: KeyboardEvent): void {
  const items = focusableIn(container);
  const first = items[0];
  const last = items.at(-1);
  if (first === undefined || last === undefined) {
    event.preventDefault();
    return;
  }
  const current = container.ownerDocument.activeElement;
  const inside = current instanceof HTMLElement && container.contains(current);
  if (event.shiftKey && (!inside || current === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (!inside || current === last)) {
    event.preventDefault();
    first.focus();
  }
}

function setBackgroundInert(container: HTMLElement): () => void {
  const siblings = [...(container.parentElement?.children ?? [])].filter(
    (element) => element !== container && element.matches(BACKGROUND),
  );
  const changed = siblings.filter((element) => !element.hasAttribute("inert"));
  for (const element of changed) element.setAttribute("inert", "");
  return () => {
    for (const element of changed) element.removeAttribute("inert");
  };
}

export function useModal(
  containerRef: RefObject<HTMLElement | null>,
  { onClose, initialFocus, onKeyDown }: ModalOptions,
): void {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const container = containerRef.current;
    if (container === null) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Tab") {
      trapTab(container, event);
    } else {
      onKeyDown?.(event);
    }
  });

  const focusInitial = useEffectEvent((container: HTMLElement) => {
    (initialFocus?.current ?? focusableIn(container)[0])?.focus();
  });

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;
    const doc = container.ownerDocument;
    const returnTo = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
    const restoreBackground = setBackgroundInert(container);
    focusInitial(container);
    const listener = (event: KeyboardEvent) => {
      handleKey(event);
    };
    doc.addEventListener("keydown", listener);
    return () => {
      doc.removeEventListener("keydown", listener);
      restoreBackground();
      if (returnTo?.isConnected) returnTo.focus();
    };
  }, [containerRef]);
}
