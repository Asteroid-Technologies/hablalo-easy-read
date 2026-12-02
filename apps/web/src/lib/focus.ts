export const QUERY_INPUT_ID = "q";

export function focusQueryBox(doc: Document = document): void {
  doc.getElementById(QUERY_INPUT_ID)?.focus();
}
