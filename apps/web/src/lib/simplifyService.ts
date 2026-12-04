import { createSimplifyApi } from "./api";
import { resolveApiUrl } from "./config";
import { simplify, type Simplifier } from "./simplify";

export function createSimplifier(apiUrl: string): Simplifier {
  const api = apiUrl === "" ? null : createSimplifyApi({ url: apiUrl });
  return (text, lang, level) => simplify(text, lang, level, { api });
}

export const appSimplifier: Simplifier = createSimplifier(
  resolveApiUrl({
    envUrl: import.meta.env.VITE_API_URL,
    search: globalThis.location.search,
    isDev: import.meta.env.DEV,
  }),
);
