import { describe, expect, it } from 'vitest';
import {
  addFieldPoints, addRealPoints, fieldOrbit, fieldPoints, multiplyFieldPoint, multiplyRealPoint,
  realPoint, validatePrimeCurve, validateRealCurve, type Point,
} from './ellipticCurve';
import { compareBrowserEcdh } from './browserEcdh';

const curve = { p: 17n, a: 2n, b: 2n };
const base = { x: 5n, y: 1n };
const twice = { x: 6n, y: 3n };
const threeTimes = { x: 10n, y: 6n };

describe('prime-field elliptic curves', () => {
  it('matches known multiples and their modular trace', () => {
    expect(fieldPoints(curve)).toHaveLength(18);
    expect(addFieldPoints(curve, base, base)).toEqual({
      kind: 'tangent', numerator: 9n, denominator: 2n, inverse: 9n, slope: 13n, result: twice,
    });
    expect(addFieldPoints(curve, base, twice).result).toEqual(threeTimes);
    expect(multiplyFieldPoint(curve, base, 5n)).toMatchObject({
      result: { x: 9n, y: 16n }, steps: [{ take: true }, { take: false }, { take: true }],
    });
    expect(fieldOrbit(curve, base)).toHaveLength(19);
    expect(multiplyFieldPoint(curve, base, 19n).result).toBeNull();
  });

  it('covers infinity, inverse pairs, zero scalars and vertical tangents', () => {
    expect(addFieldPoints(curve, null, null).result).toBeNull();
    expect(addFieldPoints(curve, null, base).result).toEqual(base);
    expect(addFieldPoints(curve, base, { x: 5n, y: 16n })).toEqual({ kind: 'vertical', result: null });
    expect(addFieldPoints({ p: 5n, a: 1n, b: 0n }, { x: 0n, y: 0n }, { x: 0n, y: 0n }))
      .toEqual({ kind: 'vertical', result: null });
    expect(multiplyFieldPoint(curve, base, 0n)).toEqual({ result: null, steps: [] });
    expect(multiplyFieldPoint(curve, null, 9n).result).toBeNull();
    expect(fieldOrbit(curve, null)).toEqual([null]);
  });

  it('validates curves, coordinates and scalar limits', () => {
    expect(validatePrimeCurve({ p: 17n, a: -15n, b: 19n })).toEqual(curve);
    for (const p of [2n, 3n, 15n, 101n]) expect(() => fieldPoints({ ...curve, p })).toThrow(/prime/);
    expect(() => fieldPoints({ p: 17n, a: 0n, b: 0n })).toThrow(/singular/);
    expect(() => addFieldPoints(curve, { x: 0n, y: 0n }, base)).toThrow(/point on the curve/);
    expect(() => addFieldPoints(curve, { x: 22n, y: 1n }, base)).toThrow(/coordinates/);
    expect(() => multiplyFieldPoint(curve, base, -1n)).toThrow(/scalar/);
    expect(() => multiplyFieldPoint(curve, base, 1001n)).toThrow(/scalar/);
  });

  it('agrees with a small-field reference that searches slopes and reflects the remaining intersection', () => {
    const mod = (value: bigint) => ((value % 17n) + 17n) % 17n;
    const points = Array.from({ length: 289 }, (_, index) => ({ x: BigInt(index % 17), y: BigInt(Math.floor(index / 17)) }))
      .filter(({ x, y }) => mod(y ** 2n) === mod(x ** 3n + 2n * x + 2n));
    function reference(left: Point<bigint>, right: Point<bigint>): Point<bigint> {
      if (!left || !right) return left ?? right;
      const equal = left.x === right.x && left.y === right.y;
      const slope = Array.from({ length: 17 }, (_, value) => BigInt(value)).find((s) => equal
        ? mod(2n * left.y * s) === mod(3n * left.x ** 2n + 2n)
        : mod(left.y + s * (right.x - left.x)) === right.y);
      if (slope === undefined) return null;
      // Evaluate the line/cubic intersections as a polynomial with known first two roots.
      const remainder = points.find((point) => {
        if (mod(left.y + slope * (point.x - left.x)) !== point.y) return false;
        return mod(point.x + left.x + right.x) === mod(slope * slope);
      });
      if (!remainder) throw new Error('Expected a third intersection.');
      return { x: remainder.x, y: mod(-remainder.y) };
    }
    for (const left of [null, ...points]) {
      for (const right of [null, ...points]) expect(addFieldPoints(curve, left, right).result).toEqual(reference(left, right));
      let repeated: Point<bigint> = null;
      for (let scalar = 0n; scalar <= 38n; scalar++) {
        expect(multiplyFieldPoint(curve, left, scalar).result).toEqual(repeated);
        repeated = reference(repeated, left);
      }
    }
  });

  it('derives the same ECDH point from independent public values', () => {
    const alice = multiplyFieldPoint(curve, base, 5n).result;
    const bob = multiplyFieldPoint(curve, base, 7n).result;
    expect(alice).toEqual({ x: 9n, y: 16n });
    expect(bob).toEqual({ x: 0n, y: 6n });
    expect(multiplyFieldPoint(curve, bob, 5n).result).toEqual({ x: 10n, y: 11n });
    expect(multiplyFieldPoint(curve, alice, 7n).result).toEqual({ x: 10n, y: 11n });
  });
});

describe('real elliptic curve geometry', () => {
  const real = { a: -1, b: 1 };
  it('finds the reflected third intersection and tangent sum', () => {
    const p = realPoint(real, -1, 1)!;
    const q = realPoint(real, 0, 1)!;
    expect(addRealPoints(real, p, q)).toMatchObject({ kind: 'secant', slope: 0, result: { x: 1, y: -1 } });
    expect(addRealPoints(real, p, p)).toMatchObject({ kind: 'tangent', slope: 1, result: { x: 3, y: -5 } });
    expect(multiplyRealPoint(real, p, 3n).result).toEqual({ x: 0.25, y: 0.875 });
  });

  it('handles inverse pairs, missing branches and singular curves', () => {
    expect(realPoint(real, -5, 1)).toBeNull();
    expect(addRealPoints(real, realPoint(real, 0, 1), realPoint(real, 0, -1))).toEqual({ kind: 'vertical', result: null });
    expect(addRealPoints({ a: -1, b: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }).result).toBeNull();
    expect(() => validateRealCurve({ a: -3, b: 2 })).toThrow(/singular/);
  });
});

it('generates fresh P-256 pairs and compares independent Web Crypto derivations', async () => {
  await expect(compareBrowserEcdh(globalThis.crypto.subtle)).resolves.toEqual({ matches: true, bits: 256 });
});
