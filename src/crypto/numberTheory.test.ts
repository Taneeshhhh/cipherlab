import { describe, expect, it } from 'vitest';
import { modPow } from './numberTheory';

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
  });
});
