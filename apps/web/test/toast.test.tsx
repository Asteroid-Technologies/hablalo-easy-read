import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../src/state/ToastProvider";
import { TOAST_DURATION_MS, useToast, type ToastControl } from "../src/state/toastContext";
import { renderApp } from "./renderApp";

afterEach(() => {
  vi.useRealTimers();
});

function renderWithToast() {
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
  return (message: string) => {
    act(() => {
      control?.show(message);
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

  it("fails clearly outside the provider", () => {
    function Orphan() {
      useToast();
      return null;
    }
    expect(() => render(<Orphan />)).toThrow(/ToastProvider/);
  });
});
