import { describe, expect, it } from 'vitest';
import { calculatePrimeField, factorInteger, residue, solveCongruences, totient } from './foundations';
import { gcd } from './numberTheory';

describe('number theory exercises', () => {
  it('factors small integers and exposes exact divisions', () => {
    const report = factorInteger(360n);
    expect(report.factors).toEqual([2n, 2n, 2n, 3n, 3n, 5n]);
    expect(report.steps[0]).toEqual({ dividend: 360n, divisor: 2n, quotient: 180n, remainder: 0n });
    expect(report.steps).toContainEqual({ dividend: 45n, divisor: 2n, quotient: 22n, remainder: 1n });
    expect(factorInteger(9973n).prime).toBe(true);
    expect(factorInteger(1n).factors).toEqual([]);
    expect(factorInteger(1n).prime).toBe(false);
    expect(() => factorInteger(0n)).toThrow(RangeError);
    expect(() => factorInteger(10001n)).toThrow(RangeError);
  });

  it('matches Euler’s totient against direct coprime counting', () => {
    for (let n = 1n; n <= 100n; n++) {
      let count = 0n;
      for (let x = 0n; x < n; x++) if (gcd(x, n) === 1n) count++;
      expect(totient(n).result).toBe(count);
    }
    expect(totient(36n).steps).toEqual([
      { prime: 2n, before: 36n, after: 18n },
      { prime: 3n, before: 18n, after: 12n },
    ]);
  });

  it('solves and verifies signed remainders with coprime moduli', () => {
    expect(solveCongruences(2n, 3n, 3n, 5n)).toMatchObject({ result: 8n, modulus: 15n });
    const result = solveCongruences(-1n, 5n, 2n, 7n);
    expect(result.result).toBe(9n);
    expect(residue(result.result, 5n)).toBe(4n);
    expect(residue(result.result, 7n)).toBe(2n);
    expect(() => solveCongruences(2n, 6n, 2n, 9n)).toThrow(/coprime/);
  });

  it('normalizes negative residues and validates the prime field', () => {
    expect(residue(-4n, 3n)).toBe(2n);
    expect(() => residue(5n, 0n)).toThrow(RangeError);
    expect(calculatePrimeField(6n, 3n, 7n, 'divide')).toMatchObject({ inverse: 5n, result: 2n });
    expect(calculatePrimeField(2n, 3n, 7n, 'subtract').result).toBe(6n);
    expect(calculatePrimeField(-2n, 3n, 7n, 'multiply').result).toBe(1n);
    expect(calculatePrimeField(6n, 3n, 7n, 'add').result).toBe(2n);
    expect(() => calculatePrimeField(3n, 7n, 7n, 'divide')).toThrow(/Zero/);
    expect(() => calculatePrimeField(1n, 1n, 9n, 'add')).toThrow(/prime modulus/);
  });
});
