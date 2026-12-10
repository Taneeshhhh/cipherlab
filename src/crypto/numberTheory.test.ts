import { describe, expect, it } from 'vitest';
import { extendedGcd, gcd, isPrime, modInverse, modInverseWithTrace, modPow, modPowWithTrace } from './numberTheory';

describe('primality and Euclidean arithmetic', () => {
  it.each([2n, 3n, 97n, 9_973n])('recognizes the prime %s', (value) => {
    expect(isPrime(value)).toBe(true);
  });

  it.each([-7n, 0n, 1n, 4n, 49n, 9_999n])('rejects the non-prime %s', (value) => {
    expect(isPrime(value)).toBe(false);
  });

  it('normalizes the GCD of signed operands and handles zero', () => {
    expect(gcd(-84n, 30n)).toBe(6n);
    expect(gcd(0n, -30n)).toBe(30n);
    expect(gcd(0n, 0n)).toBe(0n);
    expect(() => isPrime(7 as unknown as bigint)).toThrow(TypeError);
  });

  it('records valid Bézout identities and division rows for signed inputs', () => {
    const a = -240n;
    const b = 46n;
    const { gcd: result, x, y, steps } = extendedGcd(a, b);
    expect({ result, x, y }).toEqual({ result: 2n, x: 9n, y: 47n });
    expect(x * a + y * b).toBe(result);
    expect(steps.map((step) => step.quotient)).toEqual([5n, 4n, 1n, 1n, 2n]);
    for (const step of steps) {
      expect(step.dividend.remainder).toBe(step.quotient * step.divisor.remainder + step.remainder.remainder);
      for (const row of [step.dividend, step.divisor, step.remainder]) {
        expect(row.x * a + row.y * b).toBe(row.remainder);
      }
    }
    expect(extendedGcd(0n, 0n)).toMatchObject({ gcd: 0n, steps: [] });
  });

  it('normalizes a negative Bézout coefficient into the modular inverse', () => {
    expect(modInverseWithTrace(17n, 3120n)).toMatchObject({
      inverse: 2753n, euclid: { gcd: 1n, x: -367n, y: 2n },
    });
    expect(modInverse(-3n, 11n)).toBe(7n);
    expect(() => modInverse(6n, 9n)).toThrow(RangeError);
    expect(() => modInverse(3n, 1n)).toThrow(RangeError);
  });
});

describe('modPow', () => {
  it('walks all 16 nonzero residues before returning to one', () => {
    const residues = Array.from({ length: 16 }, (_, exponent) => modPow(3n, BigInt(exponent), 17n));

    expect(residues).toEqual([1n, 3n, 9n, 10n, 13n, 5n, 15n, 11n, 16n, 14n, 8n, 7n, 4n, 12n, 2n, 6n]);
    expect(modPow(3n, 16n, 17n)).toBe(1n);
  });

  it('reduces negative bases and the identity modulo one', () => {
    expect(modPow(-3n, 3n, 17n)).toBe(7n);
    expect(modPow(3n, 0n, 1n)).toBe(0n);
  });

  it('rejects invalid exponents and moduli', () => {
    expect(() => modPow(3n, -1n, 17n)).toThrow(RangeError);
    expect(() => modPow(3n, 1n, 0n)).toThrow(RangeError);
    expect(() => modPow(3 as unknown as bigint, 1n, 17n)).toThrow(TypeError);
  });

  it('matches direct exponentiation and exposes reduced square-and-multiply steps', () => {
    for (const base of [-20n, -1n, 0n, 7n, 23n]) {
      for (let exponent = 0n; exponent < 16n; exponent += 1n) {
        const modulus = 23n;
        const reference = ((base ** exponent) % modulus + modulus) % modulus;
        const trace = modPowWithTrace(base, exponent, modulus);
        expect(trace.result).toBe(reference);
        expect(modPow(base, exponent, modulus)).toBe(reference);
        for (const step of trace.steps) {
          expect(step.exponentBefore).toBe(step.exponentAfter * 2n + BigInt(step.bit));
          expect(step.squared).toBe(step.factorBefore ** 2n);
          expect(step.factorAfter).toBe(step.squared % modulus);
          const product = step.bit === 1 ? step.accumulatorBefore * step.factorBefore : undefined;
          expect(step.product).toBe(product);
          expect(step.accumulatorAfter).toBe((product ?? step.accumulatorBefore) % modulus);
        }
      }
    }
    expect(modPowWithTrace(6n, 0n, 1n)).toMatchObject({ normalizedBase: 0n, result: 0n, steps: [] });
  });
});
