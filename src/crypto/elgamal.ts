import { EDUCATIONAL_PRIME_MAX, isPrime, modInverseWithTrace, modPow, modPowWithTrace } from './numberTheory';

type Subgroup = {
  p: bigint;
  order: bigint;
  g: bigint;
};

function assertElement(value: bigint, { p, order }: Subgroup, label: string): void {
  if (value < 1n || value >= p || modPow(value, order, p) !== 1n) {
    throw new RangeError(`${label} must be a nonzero member of the subgroup, with value to the power of ${order} equal to 1 modulo ${p}.`);
  }
}

function assertExponent(value: bigint, order: bigint, label: string): void {
  if (value < 1n || value >= order) {
    throw new RangeError(`${label} must be between 1 and ${order - 1n}.`);
  }
}

export function elgamalSubgroup(p: bigint, g: bigint): Subgroup {
  const order = (p - 1n) / 2n;
  if (p < 7n || p > EDUCATIONAL_PRIME_MAX || !isPrime(p) || !isPrime(order)) {
    throw new RangeError('Choose an odd safe prime p from 7 to 10,000, with (p − 1) / 2 also prime.');
  }
  const group = { p, order, g };
  assertElement(g, group, 'The generator g');
  if (g === 1n) throw new RangeError('The generator g must be greater than 1.');
  return group;
}

export function runElgamal(group: Subgroup, x: bigint, message: bigint, k: bigint) {
  const { p, order, g } = group;
  assertExponent(x, order, 'The private exponent x');
  assertExponent(k, order, 'The one-time exponent k');
  assertElement(message, group, 'The message m');

  const publicValue = modPowWithTrace(g, x, p);
  const c1 = modPowWithTrace(g, k, p);
  const senderMask = modPowWithTrace(publicValue.result, k, p);
  const c2 = (message * senderMask.result) % p;
  const receiverMask = modPowWithTrace(c1.result, x, p);
  const inverse = modInverseWithTrace(receiverMask.result, p);
  const recovered = (c2 * inverse.inverse) % p;

  return { group, x, message, k, publicValue, c1, senderMask, c2, receiverMask, inverse, recovered };
}
