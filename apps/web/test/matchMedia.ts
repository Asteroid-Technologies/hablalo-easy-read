import { vi } from "vitest";

type Listener = () => void;

const matches = new Map<string, boolean>();
const listeners = new Map<string, Set<Listener>>();

function listenersOf(query: string): Set<Listener> {
  let set = listeners.get(query);
  if (!set) {
    set = new Set();
    listeners.set(query, set);
  }
  return set;
}

function fakeMatchMedia(query: string): MediaQueryList {
  return {
    media: query,
    get matches() {
      return matches.get(query) ?? false;
    },
    onchange: null,
    addEventListener: (_type: string, listener: Listener) => listenersOf(query).add(listener),
    removeEventListener: (_type: string, listener: Listener) => listenersOf(query).delete(listener),
    addListener: (listener: Listener) => listenersOf(query).add(listener),
    removeListener: (listener: Listener) => listenersOf(query).delete(listener),
    dispatchEvent: () => true,
  } as unknown as MediaQueryList;
}

export function installMatchMedia(): void {
  matches.clear();
  listeners.clear();
  vi.stubGlobal("matchMedia", vi.fn(fakeMatchMedia));
}

export function setMediaMatches(query: string, value: boolean): void {
  matches.set(query, value);
  for (const listener of listenersOf(query)) listener();
}
