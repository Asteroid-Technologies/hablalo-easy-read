import { act } from "@testing-library/react";
import { vi } from "vitest";
import type {
  RecognitionResultEvent,
  Recognizer,
  SpeechErrorLike,
  UtteranceLike,
  VoiceLike,
} from "../src/lib/voice";

export class FakeUtterance implements UtteranceLike {
  readonly text: string;
  lang = "";
  rate = 1;
  voice: VoiceLike | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: SpeechErrorLike) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

export interface FakeVoice extends VoiceLike {
  readonly name: string;
}

export function installLateVoices() {
  let voices: readonly FakeVoice[] = [];
  const listeners = new Set<() => void>();
  const spoken: FakeUtterance[] = [];
  const synth = {
    speak: vi.fn((utterance: FakeUtterance) => {
      spoken.push(utterance);
    }),
    cancel: vi.fn(),
    getVoices: vi.fn(() => voices),
    addEventListener: vi.fn((_type: string, listener: () => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: string, listener: () => void) => {
      listeners.delete(listener);
    }),
  };
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  return {
    said: () => spoken.filter((utterance) => utterance.text !== ""),
    spoken,
    load(next: readonly FakeVoice[]) {
      voices = next;
      act(() => {
        for (const listener of listeners) listener();
      });
    },
  };
}

export function installSpeechSynthesis(voices: readonly FakeVoice[] = []) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    speak: vi.fn((utterance: FakeUtterance) => {
      spoken.push(utterance);
    }),
    cancel: vi.fn(),
    getVoices: vi.fn(() => voices),
  };
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);

  const said = () => spoken.filter((utterance) => utterance.text !== "");

  return {
    synth,
    spoken,
    said,
    start(utterance: FakeUtterance | undefined) {
      act(() => {
        utterance?.onstart?.();
      });
    },
    end(utterance: FakeUtterance | undefined) {
      act(() => {
        utterance?.onend?.();
      });
    },
    fail(utterance: FakeUtterance | undefined, error: string) {
      act(() => {
        utterance?.onerror?.({ error });
      });
    },
  };
}

export class FakeRecognizer implements Recognizer {
  static instances: FakeRecognizer[] = [];
  static failOnStart = false;

  lang = "";
  interimResults = true;
  continuous = true;
  onresult: ((event: RecognitionResultEvent) => void) | null = null;
  onerror: ((event: SpeechErrorLike) => void) | null = null;
  onend: (() => void) | null = null;
  readonly start = vi.fn(() => {
    if (FakeRecognizer.failOnStart) throw new Error("InvalidStateError");
  });
  readonly stop = vi.fn(() => {
    this.onend?.();
  });
  readonly abort = vi.fn();

  constructor() {
    FakeRecognizer.instances.push(this);
  }

  say(transcript: string) {
    act(() => {
      this.onresult?.({ results: [[{ transcript }]] });
      this.onend?.();
    });
  }

  fail(error: string) {
    act(() => {
      this.onerror?.({ error });
      this.onend?.();
    });
  }
}

export function installRecognition(property = "webkitSpeechRecognition") {
  FakeRecognizer.instances = [];
  FakeRecognizer.failOnStart = false;
  vi.stubGlobal(property, FakeRecognizer);
  return {
    last: () => FakeRecognizer.instances.at(-1),
    all: () => FakeRecognizer.instances,
  };
}
