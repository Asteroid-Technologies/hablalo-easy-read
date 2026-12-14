import type { Lang } from "@hablalo/easy-read";

export const VOICE_LANG: Readonly<Record<Lang, string>> = {
  es: "es-AR",
  pt: "pt-BR",
  en: "en-US",
};

export interface VoiceLike {
  readonly lang: string;
  readonly localService: boolean;
}

export interface SpeechErrorLike {
  readonly error: string;
}

export interface UtteranceLike {
  lang: string;
  rate: number;
  voice: VoiceLike | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechErrorLike) => void) | null;
}

export interface SynthLike {
  speak(utterance: UtteranceLike): void;
  cancel(): void;
  getVoices(): readonly VoiceLike[];
  addEventListener?(type: "voiceschanged", listener: () => void): void;
  removeEventListener?(type: "voiceschanged", listener: () => void): void;
}

export interface SpeechEngine {
  readonly synth: SynthLike;
  readonly createUtterance: (text: string) => UtteranceLike;
}

interface RecognitionAlternative {
  readonly transcript: string;
}

export interface RecognitionResultEvent {
  readonly results: ArrayLike<ArrayLike<RecognitionAlternative>>;
}

export interface Recognizer {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechErrorLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type RecognizerConstructor = new () => Recognizer;

export interface SpeechScope {
  readonly speechSynthesis?: unknown;
  readonly SpeechSynthesisUtterance?: unknown;
  readonly SpeechRecognition?: unknown;
  readonly webkitSpeechRecognition?: unknown;
}

const SILENT_RECOGNITION_ERRORS: ReadonlySet<string> = new Set(["no-speech", "aborted"]);
const CANCEL_SPEECH_ERRORS: ReadonlySet<string> = new Set(["interrupted", "canceled"]);

export function findSpeechEngine(scope: SpeechScope = globalThis): SpeechEngine | null {
  const synth = scope.speechSynthesis;
  const Utterance = scope.SpeechSynthesisUtterance;
  if (typeof synth !== "object" || synth === null || typeof Utterance !== "function") return null;
  const UtteranceConstructor = Utterance as new (text: string) => UtteranceLike;
  return {
    synth: synth as SynthLike,
    createUtterance: (text) => new UtteranceConstructor(text),
  };
}

export function findRecognizer(scope: SpeechScope = globalThis): RecognizerConstructor | null {
  const Recognition = scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
  return typeof Recognition === "function" ? (Recognition as RecognizerConstructor) : null;
}

export function isSilentRecognitionError(error: string): boolean {
  return SILENT_RECOGNITION_ERRORS.has(error);
}

export function isCancelSpeechError(error: string): boolean {
  return CANCEL_SPEECH_ERRORS.has(error);
}

function normalizeTag(tag: string): string {
  return tag.replace(/_/g, "-").toLowerCase();
}

export function pickVoice<Voice extends VoiceLike>(
  voices: readonly Voice[],
  lang: Lang,
): Voice | undefined {
  const exact = normalizeTag(VOICE_LANG[lang]);
  const sameLanguage = voices.filter((voice) => {
    const tag = normalizeTag(voice.lang);
    return tag === lang || tag.startsWith(`${lang}-`);
  });
  const local = sameLanguage.filter((voice) => voice.localService);
  const best = (list: readonly Voice[]) =>
    list.find((voice) => normalizeTag(voice.lang) === exact) ?? list[0];
  return best(local) ?? best(sameLanguage);
}
