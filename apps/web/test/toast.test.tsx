import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../src/state/ToastProvider";
import {
  TOAST_DURATION_MS,
  TOAST_MAX_DURATION_MS,
  useToast,
  type ToastControl,
} from "../src/state/toastContext";
import { renderApp } from "./renderApp";

afterEach(() => {
  vi.useRealTimers();
});

function renderToastControl(): () => ToastControl {
  let control: ToastControl | undefined;
  function Probe() {
    control = useToast();
    return null;
  }
  render(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  );
  return () => {
    if (!control) throw new Error("Missing toast control.");
    return control;
  };
}

function renderWithToast() {
  const control = renderToastControl();
  return (message: string) => {
    act(() => {
      control().show(message);
    });
  };
}

describe("Toast", () => {
  it("is a single empty status region after the footer from the first render", () => {
    renderApp("es");
    const toasts = screen
      .getAllByRole("status", { hidden: true })
      .filter((element) => element.classList.contains("toast"));
    expect(toasts).toHaveLength(1);
    const toast = toasts[0];
    expect(toast).toBeEmptyDOMElement();
    expect(toast).not.toHaveClass("show");
    expect(toast?.closest("main")).toBeNull();
    const footer = screen.getByRole("contentinfo");
    expect(footer.compareDocumentPosition(toast as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("shows a message for 2600 ms and restarts the time with a new message", () => {
    vi.useFakeTimers();
    const show = renderWithToast();
    const toast = screen.getByRole("status");

    show("Primero");
    expect(toast).toHaveTextContent("Primero");
    expect(toast).toHaveClass("toast", "show");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    show("Segundo");
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });
    expect(toast).toHaveTextContent("Segundo");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(toast).toBeEmptyDOMElement();
    expect(toast).not.toHaveClass("show");
  });

  it("dismisses only the message that is still on screen", () => {
    vi.useFakeTimers();
    const control = renderToastControl();
    const toast = screen.getByRole("status");
    let first = 0;
    act(() => {
      first = control().show("Leyendo");
    });
    let second = 0;
    act(() => {
      second = control().show("La IA no está");
    });
    expect(second).not.toBe(first);
    act(() => {
      control().dismiss(first);
    });
    expect(toast).toHaveTextContent("La IA no está");
    act(() => {
      control().dismiss(second);
    });
    expect(toast).toBeEmptyDOMElement();
    act(() => {
      control().dismiss(second);
    });
    expect(toast).toBeEmptyDOMElement();
  });

  it("keeps a long message for its duration, never longer than 60 s", () => {
    vi.useFakeTimers();
    const control = renderToastControl();
    const toast = screen.getByRole("status");
    act(() => {
      control().show("Leyendo", { durationMs: 10 * 60_000 });
    });
    act(() => {
      vi.advanceTimersByTime(TOAST_MAX_DURATION_MS - 1);
    });
    expect(toast).toHaveTextContent("Leyendo");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(toast).toBeEmptyDOMElement();
  });

  it("fails clearly outside the provider", () => {
    function Orphan() {
      useToast();
      return null;
    }
    expect(() => render(<Orphan />)).toThrow(/ToastProvider/);
  });
});
