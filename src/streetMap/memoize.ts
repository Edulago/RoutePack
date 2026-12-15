/** Stores results by key, so each expensive calculation runs only once. */
export function memoize<I, O>(calculate: (input: I) => O, getKey: (input: I) => string) {
  const cache = new Map<string, O>();
  return (input: I): O => {
    const key = getKey(input);
    if (!cache.has(key)) cache.set(key, calculate(input));
    return cache.get(key)!;
  };
}
