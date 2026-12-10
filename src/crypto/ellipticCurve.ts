import { residue } from './foundations';
import { isPrime, modInverse } from './numberTheory';

export type Point<T> = { readonly x: T; readonly y: T } | null;
export type Curve<T> = { readonly a: T; readonly b: T };
export type PrimeCurve = Curve<bigint> & { readonly p: bigint };
export type Addition<T> = {
  result: Point<T>;
  kind: 'identity' | 'vertical' | 'secant' | 'tangent';
  numerator?: T;
  denominator?: T;
  inverse?: T;
  slope?: T;
};

export function validatePrimeCurve({ p, a, b }: PrimeCurve): PrimeCurve {
  if (p < 5n || p > 97n || !isPrime(p)) throw new RangeError('Choose a prime p from 5 to 97.');
  a = residue(a, p);
  b = residue(b, p);
  if (residue(4n * a ** 3n + 27n * b ** 2n, p) === 0n) {
    throw new RangeError('This curve is singular. Change a or b so 4a³ + 27b² is nonzero modulo p.');
  }
  return { p, a, b };
}

function assertFieldPoint({ p, a, b }: PrimeCurve, point: Point<bigint>) {
  if (!point) return;
  const { x, y } = point;
  if (x < 0n || x >= p || y < 0n || y >= p || residue(y * y - x ** 3n - a * x - b, p) !== 0n) {
    throw new RangeError('Select a point on the curve with coordinates between 0 and p − 1.');
  }
}

export function fieldPoints(parameters: PrimeCurve) {
  const { p, a, b } = validatePrimeCurve(parameters);
  const points: NonNullable<Point<bigint>>[] = [];
  for (let x = 0n; x < p; x++) {
    const right = residue(x ** 3n + a * x + b, p);
    for (let y = 0n; y < p; y++) {
      if (y * y % p === right) points.push({ x, y });
    }
  }
  return points;
}

function fieldAddition({ p, a }: PrimeCurve, left: Point<bigint>, right: Point<bigint>): Addition<bigint> {
  if (!left || !right) return { kind: 'identity', result: left ?? right };
  if (left.x === right.x && (left.y + right.y) % p === 0n) return { kind: 'vertical', result: null };
  const tangent = left.x === right.x;
  const numerator = residue(tangent ? 3n * left.x ** 2n + a : right.y - left.y, p);
  const denominator = residue(tangent ? 2n * left.y : right.x - left.x, p);
  const inverse = modInverse(denominator, p);
  const slope = residue(numerator * inverse, p);
  const x = residue(slope ** 2n - left.x - right.x, p);
  const y = residue(slope * (left.x - x) - left.y, p);
  return { kind: tangent ? 'tangent' : 'secant', result: { x, y }, numerator, denominator, inverse, slope };
}

export function addFieldPoints(parameters: PrimeCurve, left: Point<bigint>, right: Point<bigint>) {
  const curve = validatePrimeCurve(parameters);
  assertFieldPoint(curve, left);
  assertFieldPoint(curve, right);
  return fieldAddition(curve, left, right);
}

function multiply<T>(point: Point<T>, scalar: bigint, add: (left: Point<T>, right: Point<T>) => Addition<T>) {
  if (scalar < 0n || scalar > 1000n) throw new RangeError('Choose a scalar from 0 to 1,000.');
  let result: Point<T> = null;
  let addend = point;
  const steps = [];
  for (let remaining = scalar, bit = 0; remaining > 0n; remaining >>= 1n, bit++) {
    const take = (remaining & 1n) === 1n;
    const before = result;
    if (take) result = add(result, addend).result;
    steps.push({ bit, take, addend, before, result });
    if (remaining > 1n) addend = add(addend, addend).result;
  }
  return { result, steps };
}

export function multiplyFieldPoint(parameters: PrimeCurve, point: Point<bigint>, scalar: bigint) {
  const curve = validatePrimeCurve(parameters);
  assertFieldPoint(curve, point);
  return multiply(point, scalar, (left, right) => fieldAddition(curve, left, right));
}

export function fieldOrbit(parameters: PrimeCurve, point: Point<bigint>) {
  const curve = validatePrimeCurve(parameters);
  assertFieldPoint(curve, point);
  const multiples = [null] as Point<bigint>[];
  let current = fieldAddition(curve, null, point).result;
  while (current) {
    multiples.push(current);
    current = fieldAddition(curve, current, point).result;
  }
  return multiples;
}

export function validateRealCurve({ a, b }: Curve<number>) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 8 || Math.abs(b) > 8) {
    throw new RangeError('Choose coefficients between −8 and 8.');
  }
  if (4 * a ** 3 + 27 * b ** 2 === 0) throw new RangeError('This curve is singular. Change a or b.');
  return { a, b };
}

export function realPoint({ a, b }: Curve<number>, x: number, branch: 1 | -1): Point<number> {
  const squared = x ** 3 + a * x + b;
  return squared >= 0 ? { x, y: branch * Math.sqrt(squared) } : null;
}

export function addRealPoints({ a }: Curve<number>, left: Point<number>, right: Point<number>): Addition<number> {
  if (!left || !right) return { kind: 'identity', result: left ?? right };
  const tangent = left.x === right.x;
  if (tangent && left.y === -right.y) return { kind: 'vertical', result: null };
  const numerator = tangent ? 3 * left.x ** 2 + a : right.y - left.y;
  const denominator = tangent ? 2 * left.y : right.x - left.x;
  const slope = numerator / denominator;
  const x = slope ** 2 - left.x - right.x;
  const y = slope * (left.x - x) - left.y;
  return { kind: tangent ? 'tangent' : 'secant', result: { x, y }, numerator, denominator, slope };
}

export function multiplyRealPoint(curve: Curve<number>, point: NonNullable<Point<number>>, scalar: bigint) {
  return multiply<number>(point, scalar, (left, right) => addRealPoints(curve, left, right));
}
