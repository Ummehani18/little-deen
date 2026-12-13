/**
 * Ordering by drag and drop: pick up one picture and drop it on another to swap the two.
 * Pure functions, so the rules can be tested without a device.
 */
export type Rect = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

/**
 * The two items swapped. Out-of-range or equal positions return a copy unchanged, so a drop can
 * never lose an item or create a duplicate.
 */
export function swapItems<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < items.length;
  if (!valid(from) || !valid(to) || from === to) return next;
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

const contains = (rect: Rect, point: Point) =>
  point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;

/**
 * The position whose card is under the dragged card's centre, or null when it is over no other
 * card (the card then goes back to its place). Cards not measured yet are skipped.
 */
export function dropTargetAt(rects: readonly (Rect | undefined)[], point: Point, dragged: number): number | null {
  for (let position = 0; position < rects.length; position++) {
    const rect = rects[position];
    if (position !== dragged && rect && contains(rect, point)) return position;
  }
  return null;
}

/** The centre of a card after it has been moved by a drag. */
export function draggedCentre(rect: Rect, translationX: number, translationY: number): Point {
  return { x: rect.x + rect.width / 2 + translationX, y: rect.y + rect.height / 2 + translationY };
}

/** True when both lists hold exactly the same items, each once. */
export function isSamePermutation<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a.length !== b.length || new Set(a).size !== a.length) return false;
  const set = new Set(b);
  return set.size === b.length && a.every((item) => set.has(item));
}
