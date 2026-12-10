/** Uniform small integer from browser randomness without modulo bias. */
export function randomBelow(limit: number, source: Crypto = globalThis.crypto): number {
  const range = 2 ** 32;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > range) throw new RangeError('Invalid random range.');
  if (!source?.getRandomValues) throw new Error('Browser randomness is unavailable.');
  const ceiling = range - range % limit;
  const sample = new Uint32Array(1);
  do source.getRandomValues(sample); while (sample[0] >= ceiling);
  return sample[0] % limit;
}
