export const QUERY_INPUT_ID = "q";
export const RESULTS_STATUS_ID = "status";

export function focusQueryBox(doc: Document = document): void {
  doc.getElementById(QUERY_INPUT_ID)?.focus();
}

export function focusResultsStatus(doc: Document = document): void {
  doc.getElementById(RESULTS_STATUS_ID)?.focus();
}
