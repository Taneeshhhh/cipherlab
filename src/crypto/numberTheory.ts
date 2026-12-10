export const EDUCATIONAL_PRIME_MAX = 10_000n;

export function assertBigInt(value: unknown, label: string): asserts value is bigint {
  if (typeof value !== 'bigint') {
    throw new TypeError(`${label} must be a bigint.`);
  }
}

export function isPrime(value: bigint): boolean {
  assertBigInt(value, 'Candidate');
  if (value < 2n) return false;
  if (value % 2n === 0n) return value === 2n;
  for (let divisor = 3n; divisor * divisor <= value; divisor += 2n) {
    if (value % divisor === 0n) return false;
  }
  return true;
}

export function gcd(a: bigint, b: bigint): bigint {
  assertBigInt(a, 'First operand');
  assertBigInt(b, 'Second operand');
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a < 0n ? -a : a;
}

export interface BezoutRemainder {
  remainder: bigint;
  x: bigint;
  y: bigint;
}

export interface EuclideanStep {
  dividend: BezoutRemainder;
  divisor: BezoutRemainder;
  quotient: bigint;
  remainder: BezoutRemainder;
}

export interface ExtendedGcdResult {
  gcd: bigint;
  x: bigint;
  y: bigint;
  steps: readonly EuclideanStep[];
}

/** Each row's remainder equals x * a + y * b for the original inputs. */
export function extendedGcd(a: bigint, b: bigint): ExtendedGcdResult {
  assertBigInt(a, 'First operand');
  assertBigInt(b, 'Second operand');
  const signA = a < 0n ? -1n : 1n;
  const signB = b < 0n ? -1n : 1n;
  let dividend = { remainder: a * signA, x: signA, y: 0n };
  let divisor = { remainder: b * signB, x: 0n, y: signB };
  const steps: EuclideanStep[] = [];

  while (divisor.remainder !== 0n) {
    const quotient = dividend.remainder / divisor.remainder;
    const remainder = {
      remainder: dividend.remainder % divisor.remainder,
      x: dividend.x - quotient * divisor.x,
      y: dividend.y - quotient * divisor.y,
    };
    steps.push({ dividend, divisor, quotient, remainder });
    [dividend, divisor] = [divisor, remainder];
  }

  return { gcd: dividend.remainder, x: dividend.x, y: dividend.y, steps };
}

function modulo(value: bigint, modulus: bigint): bigint {
  return ((value % modulus) + modulus) % modulus;
}

export interface ModularInverseTrace {
  value: bigint;
  modulus: bigint;
  inverse: bigint;
  euclid: ExtendedGcdResult;
}

export function modInverseWithTrace(value: bigint, modulus: bigint): ModularInverseTrace {
  assertBigInt(value, 'Value');
  assertBigInt(modulus, 'Modulus');
  if (modulus <= 1n) throw new RangeError('The inverse modulus must be greater than one.');

  const euclid = extendedGcd(value, modulus);
  if (euclid.gcd !== 1n) {
    throw new RangeError('The value and modulus must be coprime to have a modular inverse.');
  }
  return { value, modulus, inverse: modulo(euclid.x, modulus), euclid };
}

export function modInverse(value: bigint, modulus: bigint): bigint {
  return modInverseWithTrace(value, modulus).inverse;
}

export interface ModularPowerStep {
  exponentBefore: bigint;
  exponentAfter: bigint;
  bit: 0 | 1;
  factorBefore: bigint;
  squared: bigint;
  factorAfter: bigint;
  accumulatorBefore: bigint;
  product?: bigint;
  accumulatorAfter: bigint;
}

export interface ModularPowerTrace {
  base: bigint;
  exponent: bigint;
  modulus: bigint;
  normalizedBase: bigint;
  result: bigint;
  steps: readonly ModularPowerStep[];
}

function validatePowerInputs(base: bigint, exponent: bigint, modulus: bigint): void {
  assertBigInt(base, 'Base');
  assertBigInt(exponent, 'Exponent');
  assertBigInt(modulus, 'Modulus');
  if (exponent < 0n || modulus <= 0n) {
    throw new RangeError('The exponent must be nonnegative and the modulus must be positive.');
  }
}

function squareAndMultiply(
  factor: bigint,
  remaining: bigint,
  modulus: bigint,
  steps?: ModularPowerStep[],
): bigint {
  let result = 1n % modulus;

  while (remaining > 0n) {
    const exponentAfter = remaining / 2n;
    const bit = remaining % 2n === 1n ? 1 : 0;
    const product = bit === 1 ? result * factor : undefined;
    const accumulatorAfter = product === undefined ? result : product % modulus;
    const squared = factor * factor;
    const factorAfter = squared % modulus;
    steps?.push({
      exponentBefore: remaining, exponentAfter, bit,
      factorBefore: factor, squared, factorAfter,
      accumulatorBefore: result, product, accumulatorAfter,
    });
    [remaining, factor, result] = [exponentAfter, factorAfter, accumulatorAfter];
  }
  return result;
}

/** Compute base^exponent modulo a positive modulus by repeated squaring. */
export function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  validatePowerInputs(base, exponent, modulus);
  return squareAndMultiply(modulo(base, modulus), exponent, modulus);
}

/** Return the same calculation with its least-significant-bit-first steps. */
export function modPowWithTrace(base: bigint, exponent: bigint, modulus: bigint): ModularPowerTrace {
  validatePowerInputs(base, exponent, modulus);
  const normalizedBase = modulo(base, modulus);
  const steps: ModularPowerStep[] = [];
  const result = squareAndMultiply(normalizedBase, exponent, modulus, steps);
  return { base, exponent, modulus, normalizedBase, result, steps };
}
