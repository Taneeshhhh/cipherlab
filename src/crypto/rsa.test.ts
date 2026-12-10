import { describe, expect, it } from 'vitest';
import { decryptRsa, encryptRsa, eulerTotientForPrimes, generateRsaKeys } from './rsa';

describe('textbook RSA', () => {
  it('computes the standard worked key, ciphertext, and recovered message', () => {
    const keys = generateRsaKeys(61n, 53n, 17n);
    expect(keys).toMatchObject({
      n: 3233n,
      totient: 3120n,
      publicKey: { n: 3233n, e: 17n },
      privateKey: { n: 3233n, d: 2753n },
      inverse: { euclid: { gcd: 1n, x: -367n, y: 2n } },
    });
    const encryption = encryptRsa(65n, keys.publicKey);
    expect(encryption.result).toBe(2790n);
    expect(encryption.steps.map(({ bit }) => bit)).toEqual([1, 0, 0, 0, 1]);
    const decryption = decryptRsa(2790n, keys.privateKey);
    expect(decryption).toMatchObject({ base: 2790n, exponent: 2753n, modulus: 3233n, result: 65n });
    expect(decryption.steps.at(-1)?.accumulatorAfter).toBe(65n);
  });

  it('matches direct cubing and round-trips every residue of the smallest teaching modulus', () => {
    const { publicKey, privateKey } = generateRsaKeys(3n, 5n, 3n);
    for (let message = 0n; message < 15n; message += 1n) {
      const ciphertext = encryptRsa(message, publicKey).result;
      expect(ciphertext).toBe(message ** 3n % 15n);
      expect(decryptRsa(ciphertext, privateKey).result).toBe(message);
    }
  });

  it('computes the distinct-prime totient with 2 and accepts a prime near the teaching cap', () => {
    expect(eulerTotientForPrimes(2n, 11n)).toBe(10n);
    expect(eulerTotientForPrimes(53n, 61n)).toBe(3120n);
    expect(generateRsaKeys(9_973n, 3n, 5n)).toMatchObject({ n: 29_919n, totient: 19_944n });
  });

  it.each([
    [2n, 5n, 3n], [3n, 3n, 3n], [3n, 9n, 3n], [3n, 10_007n, 3n],
    [3n, 5n, 1n], [3n, 5n, 8n], [3n, 5n, 2n],
  ])('rejects the invalid teaching key (%s, %s, %s)', (p, q, exponent) => {
    expect(() => generateRsaKeys(p, q, exponent)).toThrow(RangeError);
  });

  it('rejects repeated or composite factors, invalid operands, and out-of-range key fields', () => {
    const { publicKey, privateKey } = generateRsaKeys(3n, 5n, 3n);
    expect(() => eulerTotientForPrimes(5n, 5n)).toThrow(RangeError);
    expect(() => eulerTotientForPrimes(4n, 5n)).toThrow(RangeError);
    expect(() => encryptRsa(-1n, publicKey)).toThrow(RangeError);
    expect(() => encryptRsa(15n, publicKey)).toThrow(RangeError);
    expect(() => decryptRsa(-1n, privateKey)).toThrow(RangeError);
    expect(() => decryptRsa(15n, privateKey)).toThrow(RangeError);
    expect(() => encryptRsa(4 as unknown as bigint, publicKey)).toThrow(TypeError);
    expect(() => encryptRsa(4n, { n: 14n, e: 3n })).toThrow(RangeError);
    expect(() => decryptRsa(4n, { n: 15n, d: 0n })).toThrow(RangeError);
  });
});
