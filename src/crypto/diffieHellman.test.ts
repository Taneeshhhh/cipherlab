import { describe, expect, it } from 'vitest';
import {
  deriveDhSharedSecret,
  generateDhPublicValue,
  inspectDhGenerator,
  runDhExchange,
  validateDhParameters,
} from './diffieHellman';

describe('educational Diffie–Hellman', () => {
  it('computes both sides of the standard p=23 worked exchange', () => {
    const exchange = runDhExchange({ p: 23n, g: 5n }, 6n, 15n);
    expect(exchange.publicValues).toEqual({ alice: 8n, bob: 19n });
    expect(exchange.alice.publicValueTrace).toMatchObject({ base: 5n, exponent: 6n, result: 8n });
    expect(exchange.bob.publicValueTrace).toMatchObject({ base: 5n, exponent: 15n, result: 19n });
    expect(exchange.alice.sharedSecretTrace).toMatchObject({ base: 19n, exponent: 6n, result: 2n });
    expect(exchange.bob.sharedSecretTrace).toMatchObject({ base: 8n, exponent: 15n, result: 2n });
    expect(exchange.alice.sharedSecretTrace.steps.at(-1)?.accumulatorAfter).toBe(2n);
    expect(exchange.publicParameters.generatorChecks.map(({ primeFactor, power }) =>
      [primeFactor, power.exponent, power.result],
    )).toEqual([[2n, 11n, 22n], [11n, 2n, 2n]]);
  });

  it('matches direct powers across every allowed exponent of the smallest group', () => {
    const parameters = validateDhParameters(5n, 2n);
    for (let a = 1n; a <= 3n; a += 1n) {
      for (let b = 1n; b <= 3n; b += 1n) {
        const alicePublic = generateDhPublicValue(parameters, a).result;
        const bobPublic = generateDhPublicValue(parameters, b).result;
        expect(alicePublic).toBe(2n ** a % 5n);
        expect(bobPublic).toBe(2n ** b % 5n);
        const reference = 2n ** (a * b) % 5n;
        expect(deriveDhSharedSecret(parameters, a, bobPublic).result).toBe(reference);
        expect(deriveDhSharedSecret(parameters, b, alicePublic).result).toBe(reference);
      }
    }
    expect(deriveDhSharedSecret(parameters, 3n, 1n).result).toBe(1n);
    expect(deriveDhSharedSecret(parameters, 3n, 4n).result).toBe(4n);
  });

  it('reports the failing subgroup check even when the first generator check passes', () => {
    const inspection = inspectDhGenerator(13n, 5n);
    expect(inspection.isGenerator).toBe(false);
    expect(inspection.generatorChecks.map(({ primeFactor, power }) => [primeFactor, power.result]))
      .toEqual([[2n, 12n], [3n, 1n]]);
    expect(() => validateDhParameters(13n, 5n)).toThrow(RangeError);
  });

  it.each([[3n, 2n], [15n, 2n], [10_007n, 2n], [23n, 1n], [23n, 22n]])(
    'rejects invalid public parameters (%s, %s)',
    (p, g) => expect(() => validateDhParameters(p, g)).toThrow(RangeError),
  );

  it('rejects invalid exponents, zero and out-of-range peer values, and forged group input', () => {
    const parameters = { p: 23n, g: 5n };
    expect(() => generateDhPublicValue(parameters, 0n)).toThrow(RangeError);
    expect(() => generateDhPublicValue(parameters, 22n)).toThrow(RangeError);
    expect(() => deriveDhSharedSecret(parameters, 6n, 0n)).toThrow(RangeError);
    expect(() => deriveDhSharedSecret(parameters, 6n, 23n)).toThrow(RangeError);
    expect(() => deriveDhSharedSecret(parameters, 6n, 8 as unknown as bigint)).toThrow(TypeError);
    expect(() => runDhExchange(parameters, 6n, 0n)).toThrow(RangeError);
    expect(() => generateDhPublicValue({ p: 23n, g: 4n }, 6n)).toThrow(RangeError);
  });
});
