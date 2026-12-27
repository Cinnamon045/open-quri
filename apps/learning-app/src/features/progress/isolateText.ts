/** Keeps a name in one writing direction from reordering a sentence in the other. */
export function isolateText(text: string): string {
  return `\u2068${text}\u2069`
}
