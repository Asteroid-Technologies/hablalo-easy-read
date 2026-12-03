export function printPage(target: Pick<Window, "print"> = window): void {
  target.print();
}
