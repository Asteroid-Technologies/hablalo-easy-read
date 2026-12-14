import type { Lang, Line } from "@hablalo/easy-read";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PICTOGRAM_WAIT_MS, usePictogramProgress } from "../src/hooks/usePictogramProgress";
import type { PictogramSource } from "../src/lib/pictograms";

interface Pending {
  readonly keyword: string;
  readonly resolve: (url: string | null) => void;
  readonly reject: (reason: Error) => void;
}

function deferredSource() {
  const pending: Pending[] = [];
  const findImage = vi.fn(
    (keyword: string) =>
      new Promise<string | null>((resolve, reject) => {
        pending.push({ keyword, resolve, reject });
      }),
  );
  const source: PictogramSource = { findImage };
  return { source, findImage, pending };
}

function renderProgress(lines: readonly Line[], source: PictogramSource, lang: Lang = "es") {
  return renderHook(
    ({ current, currentLang }: { current: readonly Line[]; currentLang: Lang }) =>
      usePictogramProgress(current, currentLang, source),
    { initialProps: { current: lines, currentLang: lang } },
  );
}

async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

const LINES: readonly Line[] = [
  { text: "La feria abre.", keywords: ["feria", "sábado"] },
  { text: "Hay juegos.", keywords: ["feria", "svg:calendar"] },
];

afterEach(() => {
  vi.useRealTimers();
});

describe("usePictogramProgress", () => {
  it("is ready at once without searchable keywords", () => {
    const { source, findImage } = deferredSource();
    const lines: readonly Line[] = [
      { text: "Hoy.", keywords: ["svg:calendar"] },
      { text: "Nada.", keywords: [] },
    ];
    expect(renderProgress(lines, source).result.current.state).toBe("ready");
    expect(renderProgress([], source).result.current.state).toBe("ready");
    expect(findImage).not.toHaveBeenCalled();
  });

  it("searches every keyword once and is ready when all are found or missing", async () => {
    const { source, findImage, pending } = deferredSource();
    const { result } = renderProgress(LINES, source, "pt");
    expect(result.current.state).toBe("searching");
    expect(findImage.mock.calls).toEqual([
      ["feria", "pt", ["abre"]],
      ["sábado", "pt", ["abre"]],
    ]);

    expect(result.current).toMatchObject({ done: 0, total: 2 });

    pending[0]?.resolve("https://static.arasaac.org/pictograms/1/1_500.png");
    await settle();
    expect(result.current).toEqual({ state: "searching", done: 1, total: 2 });
    pending[1]?.resolve(null);
    await settle();
    expect(result.current).toEqual({ state: "ready", done: 2, total: 2 });
  });

  it("is ready when a search fails", async () => {
    const { source, pending } = deferredSource();
    const { result } = renderProgress(LINES, source);
    pending[0]?.reject(new Error("offline"));
    pending[1]?.resolve(null);
    await settle();
    expect(result.current.state).toBe("ready");
  });

  it("stops waiting after the time limit", () => {
    vi.useFakeTimers();
    const { source } = deferredSource();
    const { result } = renderProgress(LINES, source);
    act(() => {
      vi.advanceTimersByTime(PICTOGRAM_WAIT_MS - 1);
    });
    expect(result.current.state).toBe("searching");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.state).toBe("ready");
  });

  it("stays ready when a search ends after the time limit", async () => {
    vi.useFakeTimers();
    const { source, pending } = deferredSource();
    const { result } = renderProgress(LINES, source);
    act(() => {
      vi.advanceTimersByTime(PICTOGRAM_WAIT_MS);
    });
    pending[0]?.resolve(null);
    await settle();
    expect(result.current).toEqual({ state: "ready", done: 1, total: 2 });
  });

  it("ignores the searches of older lines and starts again with new ones", async () => {
    vi.useFakeTimers();
    const { source, pending } = deferredSource();
    const { result, rerender } = renderProgress(LINES, source);
    const next: readonly Line[] = [{ text: "Otra.", keywords: ["plaza"] }];
    rerender({ current: next, currentLang: "es" });
    expect(result.current.state).toBe("searching");

    pending[0]?.resolve(null);
    pending[1]?.resolve(null);
    await settle();
    expect(result.current.state).toBe("searching");
    act(() => {
      vi.advanceTimersByTime(PICTOGRAM_WAIT_MS - 1);
    });
    expect(result.current.state).toBe("searching");

    pending[2]?.resolve(null);
    await settle();
    expect(result.current.state).toBe("ready");
    expect(pending.map((search) => search.keyword)).toEqual(["feria", "sábado", "plaza"]);
  });
});
