/** True when the viewport has reached (or nearly reached) the document end. */
export function atScrollBottom(
  scrollY: number,
  viewportHeight: number,
  scrollHeight: number,
  thresholdPx = 32,
): boolean {
  return scrollY + viewportHeight >= scrollHeight - thresholdPx;
}