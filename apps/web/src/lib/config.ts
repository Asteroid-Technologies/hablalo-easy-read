export const DEFAULT_API_URL = "/api/simplify";

const API_QUERY_PARAM = "api";
const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

export interface ApiUrlSources {
  readonly envUrl: string | undefined;
  readonly search: string;
  readonly isDev: boolean;
}

function readDevOverride(search: string): string | undefined {
  const value = new URLSearchParams(search).get(API_QUERY_PARAM);
  if (!value) return undefined;
  try {
    return HTTP_PROTOCOLS.has(new URL(value).protocol) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function resolveApiUrl({ envUrl, search, isDev }: ApiUrlSources): string {
  const override = isDev ? readDevOverride(search) : undefined;
  return override ?? envUrl ?? DEFAULT_API_URL;
}
