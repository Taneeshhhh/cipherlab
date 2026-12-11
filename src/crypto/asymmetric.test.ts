import { describe, expect, it } from 'vitest';
import { elgamalSubgroup, runElgamal } from './elgamal';
import { encryptRabin, rabinParameters, recoverRabin } from './rabin';

describe('educational ElGamal', () => {
  it('matches the hand-calculated order-11 worked example', () => {
    const trace = runElgamal(elgamalSubgroup(23n, 2n), 6n, 8n, 3n);
    expect(trace.group.order).toBe(11n);
    expect(trace.publicValue.result).toBe(18n);
    expect([trace.c1.result, trace.c2]).toEqual([8n, 12n]);
    expect(trace.senderMask.result).toBe(13n);
    expect(trace.receiverMask.result).toBe(13n);
    expect(trace.inverse.inverse).toBe(16n);
    expect(trace.recovered).toBe(8n);
  });

  it('round-trips every group element with every legal example exponent', () => {
    const subgroup = elgamalSubgroup(23n, 2n);
    for (let value = 0n; value < 11n; value++) {
      const message = 2n ** value % 23n;
      for (let k = 1n; k <= 10n; k++) {
        const trace = runElgamal(subgroup, 6n, message, k);
        expect(trace.c1.result).toBe(2n ** k % 23n);
        expect(trace.recovered).toBe(message);
      }
    }
  });

  it('rejects unsafe prime choices, nonmembers, identity generators and invalid exponents', () => {
    const group = elgamalSubgroup(23n, 2n);
    expect(() => elgamalSubgroup(21n, 2n)).toThrow(/safe prime/i);
    expect(() => elgamalSubgroup(13n, 2n)).toThrow(/safe prime/i);
    expect(() => elgamalSubgroup(23n, 1n)).toThrow(/greater than/i);
    expect(() => elgamalSubgroup(23n, 5n)).toThrow(/member of the subgroup/i);
    expect(() => runElgamal(group, 0n, 8n, 3n)).toThrow(/private exponent/i);
    expect(() => runElgamal(group, 6n, 5n, 3n)).toThrow(/message/i);
    expect(() => runElgamal(group, 6n, 8n, 11n)).toThrow(/one-time exponent/i);
  });
});

describe('educational Rabin', () => {
  it('matches each of the four hand-checked candidates for n = 77 and c = 15', () => {
    const parameters = rabinParameters(7n, 11n);
    const ciphertext = encryptRabin(20n, parameters);
    expect(ciphertext).toBe(15n);
    const roots = recoverRabin(ciphertext, parameters).candidates;
    expect(roots.map(({ combination }) => combination.result)).toEqual([13n, 20n, 57n, 64n]);
    for (const { a, b, combination } of roots) {
      expect(combination.result ** 2n % 77n).toBe(ciphertext);
      expect(combination.result % 7n).toBe(a);
      expect(combination.result % 11n).toBe(b);
    }
  });

  it('matches an exhaustive square-root search for every allowed worked input', () => {
    const parameters = rabinParameters(7n, 11n);
    const residues = Array.from({ length: 76 }, (_, index) => BigInt(index + 1));
    for (const message of residues.filter((value) => value % 7n > 0n && value % 11n > 0n)) {
      const ciphertext = encryptRabin(message, parameters);
      const expected = residues.filter((value) => value ** 2n % parameters.n === ciphertext);
      const { candidates } = recoverRabin(ciphertext, parameters);
      expect(candidates.map(({ combination }) => combination.result)).toEqual(expected);
    }
  });

  it('rejects duplicate factors, unsuitable primes, shared factors and nonsquares', () => {
    const parameters = rabinParameters(7n, 11n);
    expect(() => rabinParameters(7n, 7n)).toThrow(/distinct/i);
    expect(() => rabinParameters(5n, 11n)).toThrow(/remainder 3/i);
    expect(() => rabinParameters(15n, 11n)).toThrow(/primes/i);
    expect(() => encryptRabin(7n, parameters)).toThrow(/shares no factor/i);
    expect(() => recoverRabin(2n, parameters)).toThrow(/no square root/i);
  });
});
