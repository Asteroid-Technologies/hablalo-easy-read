export type Theme = "light" | "dark" | "hc";

export interface ScanContext {
  readonly state: string;
  readonly theme: Theme;
  readonly viewport: string;
}

export interface A11yException {
  readonly rule: string;
  /** Exact axe target. Use a stable selector (class, role or fixed id), never a React useId id such as #_r_1_. */
  readonly target: string;
  readonly wcag: string;
  readonly reason: string;
  readonly approval: string;
  readonly appliesTo: (context: ScanContext) => boolean;
}

export const A11Y_EXCEPTIONS: readonly A11yException[] = [];
