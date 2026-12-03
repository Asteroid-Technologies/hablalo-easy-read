import type { Page } from "@playwright/test";

export interface FakeVoice {
  readonly name: string;
  readonly lang: string;
  readonly localService: boolean;
}

export interface SpeechSetup {
  readonly synthesis: boolean;
  readonly recognition: boolean;
  readonly voices: readonly FakeVoice[];
}

export interface SpokenUtterance {
  readonly text: string;
  readonly lang: string;
  readonly rate: number;
}

export const DEFAULT_VOICES: readonly FakeVoice[] = [
  { name: "Fake es-AR", lang: "es-AR", localService: true },
  { name: "Fake pt-BR", lang: "pt-BR", localService: true },
  { name: "Fake en-US", lang: "en-US", localService: true },
];

interface SpeechTestHooks {
  readonly spoken: SpokenUtterance[];
  current(): string | null;
  endCurrent(): void;
}

interface DictationTestHooks {
  readonly startedLangs: string[];
  isListening(): boolean;
  say(transcript: string): void;
}

interface TestWindow {
  __speech?: SpeechTestHooks;
  __dictation?: DictationTestHooks;
}

function installInBrowser(setup: SpeechSetup): void {
  const target = window as unknown as Record<string, unknown> & TestWindow;

  const remove = (name: string) => {
    let proto: object | null = target;
    while (proto !== null) {
      if (Object.hasOwn(proto, name)) Reflect.deleteProperty(proto, name);
      proto = Object.getPrototypeOf(proto) as object | null;
    }
    Object.defineProperty(target, name, { value: undefined, configurable: true, writable: true });
  };

  const define = (name: string, value: unknown) => {
    Object.defineProperty(target, name, { value, configurable: true, writable: true });
  };

  interface FakeUtterance {
    text: string;
    lang: string;
    rate: number;
    voice: unknown;
    onstart: (() => void) | null;
    onend: (() => void) | null;
    onerror: ((event: { error: string }) => void) | null;
  }

  if (setup.synthesis) {
    const spoken: SpokenUtterance[] = [];
    let queue: FakeUtterance[] = [];
    let current: FakeUtterance | null = null;

    const finish = () => {
      const done = current;
      if (done === null) return;
      current = null;
      done.onend?.();
      startNext();
    };

    const startNext = () => {
      if (current !== null) return;
      const next = queue.shift();
      if (next === undefined) return;
      current = next;
      next.onstart?.();
      if (next.text === "") finish();
    };

    define(
      "SpeechSynthesisUtterance",
      class implements FakeUtterance {
        text: string;
        lang = "";
        rate = 1;
        voice: unknown = null;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        onerror: ((event: { error: string }) => void) | null = null;
        constructor(text = "") {
          this.text = text;
        }
      },
    );
    define("speechSynthesis", {
      speaking: false,
      pending: false,
      paused: false,
      onvoiceschanged: null,
      getVoices: () =>
        setup.voices.map((voice) => ({ ...voice, voiceURI: voice.name, default: false })),
      speak(utterance: FakeUtterance) {
        spoken.push({ text: utterance.text, lang: utterance.lang, rate: utterance.rate });
        queue.push(utterance);
        setTimeout(startNext, 0);
      },
      cancel() {
        queue = [];
        current = null;
      },
      pause: () => undefined,
      resume: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    target.__speech = {
      spoken,
      current: () => current?.text ?? null,
      endCurrent: finish,
    };
  } else {
    remove("speechSynthesis");
    remove("SpeechSynthesisUtterance");
  }

  if (setup.recognition) {
    interface FakeRecognizer {
      onresult: ((event: unknown) => void) | null;
      onend: (() => void) | null;
    }
    const listening = new Set<FakeRecognizer>();
    const startedLangs: string[] = [];
    const FakeRecognition = class implements FakeRecognizer {
      lang = "";
      interimResults = false;
      continuous = false;
      onresult: ((event: unknown) => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        startedLangs.push(this.lang);
        listening.add(this);
      }
      stop() {
        listening.delete(this);
        this.onend?.();
      }
      abort() {
        listening.delete(this);
      }
    };
    define("SpeechRecognition", FakeRecognition);
    define("webkitSpeechRecognition", FakeRecognition);
    target.__dictation = {
      startedLangs,
      isListening: () => listening.size > 0,
      say(transcript) {
        const [recognizer] = listening;
        if (recognizer === undefined) throw new Error("Dictation is not listening.");
        listening.delete(recognizer);
        recognizer.onresult?.({ results: [[{ transcript }]] });
        recognizer.onend?.();
      },
    };
  } else {
    remove("SpeechRecognition");
    remove("webkitSpeechRecognition");
  }
}

export async function installSpeech(page: Page, setup: SpeechSetup): Promise<void> {
  await page.addInitScript(installInBrowser, setup);
}

export class SpeechControl {
  constructor(private readonly page: Page) {}

  spoken(): Promise<SpokenUtterance[]> {
    return this.page.evaluate(() => (window as TestWindow).__speech?.spoken.slice() ?? []);
  }

  current(): Promise<string | null> {
    return this.page.evaluate(() => (window as TestWindow).__speech?.current() ?? null);
  }

  async endCurrent(): Promise<void> {
    await this.page.evaluate(() => {
      (window as TestWindow).__speech?.endCurrent();
    });
  }

  dictationLangs(): Promise<string[]> {
    return this.page.evaluate(() => (window as TestWindow).__dictation?.startedLangs.slice() ?? []);
  }

  isListening(): Promise<boolean> {
    return this.page.evaluate(() => (window as TestWindow).__dictation?.isListening() ?? false);
  }

  async say(transcript: string): Promise<void> {
    await this.page.evaluate((text) => {
      (window as TestWindow).__dictation?.say(text);
    }, transcript);
  }
}
