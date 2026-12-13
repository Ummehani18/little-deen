/** A new array in random order. */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Shuffles until the order differs from the original, so a puzzle never starts solved. */
export function shuffleUntilDifferent<T>(items: readonly T[]): T[] {
  if (items.length < 2) return [...items];
  let result = shuffle(items);
  let attempts = 0;
  while (result.every((item, index) => item === items[index]) && attempts < 20) {
    result = shuffle(items);
    attempts++;
  }
  return result;
}
