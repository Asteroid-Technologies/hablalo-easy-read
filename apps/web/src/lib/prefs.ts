import { LangSchema, type Lang } from "@hablalo/easy-read";
import { z } from "zod";

export const PREFS_STORAGE_KEY = "her-prefs";
export const DARK_SCHEME_CLASS = "scheme-dark";

export const PrefsSchema = z.object({
  fs: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(0),
  hc: z.boolean().catch(false),
  dark: z.boolean().catch(false),
  dys: z.boolean().catch(false),
  rate: z.number().min(0.6).max(1.3).catch(0.9),
});

const StoredPrefsSchema = PrefsSchema.extend({
  lang: LangSchema.optional().catch(undefined),
});

export type Prefs = z.infer<typeof PrefsSchema>;

export interface StoredPrefs {
  readonly prefs: Prefs;
  readonly lang: Lang | undefined;
}

export type PrefsStorage = Pick<Storage, "getItem" | "setItem">;

export const DEFAULT_PREFS: Prefs = PrefsSchema.parse({});

function browserStorage(): PrefsStorage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function readRaw(storage: PrefsStorage | undefined): unknown {
  try {
    return JSON.parse(storage?.getItem(PREFS_STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function readStoredPrefs(storage = browserStorage()): StoredPrefs {
  const result = StoredPrefsSchema.safeParse(readRaw(storage));
  if (!result.success) return { prefs: DEFAULT_PREFS, lang: undefined };
  const { lang, ...prefs } = result.data;
  return { prefs, lang };
}

export function savePrefs(prefs: Prefs, lang: Lang, storage = browserStorage()): boolean {
  try {
    storage?.setItem(PREFS_STORAGE_KEY, JSON.stringify({ ...prefs, lang }));
    return storage !== undefined;
  } catch {
    return false;
  }
}

export function applyPrefs(prefs: Prefs, doc: Document = document): void {
  const { documentElement, body } = doc;
  documentElement.classList.toggle("fs-1", prefs.fs === 1);
  documentElement.classList.toggle("fs-2", prefs.fs === 2);
  documentElement.classList.toggle(DARK_SCHEME_CLASS, prefs.dark || prefs.hc);
  body.classList.toggle("hc", prefs.hc);
  body.classList.toggle("dark", prefs.dark);
  body.classList.toggle("dys", prefs.dys);
}
