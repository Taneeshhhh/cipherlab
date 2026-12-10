import { EDUCATIONAL_PRIME_MAX, gcd, isPrime, modInverse } from './numberTheory';

export function residue(value: bigint, modulus: bigint) {
  if (modulus <= 0n) throw new RangeError('Use a positive modulus.');
  const remainder = value % modulus;
  return remainder < 0n ? remainder + modulus : remainder;
}

export function factorInteger(value: bigint) {
  if (value < 1n || value > EDUCATIONAL_PRIME_MAX) {
    throw new RangeError('Choose a whole number from 1 to 10,000.');
  }

  const factors: bigint[] = [];
  const steps: { dividend: bigint; divisor: bigint; quotient: bigint; remainder: bigint }[] = [];
  let remaining = value;

  for (let divisor = 2n; divisor * divisor <= remaining;) {
    const quotient = remaining / divisor;
    const remainder = remaining % divisor;
    steps.push({ dividend: remaining, divisor, quotient, remainder });
    if (remainder === 0n) {
      factors.push(divisor);
      remaining = quotient;
    } else {
      divisor += 1n;
    }
  }
  if (remaining > 1n) factors.push(remaining);
  return { factors, steps, finalFactor: remaining > 1n ? remaining : null, prime: factors.length === 1 };
}

export function totient(value: bigint) {
  const { factors } = factorInteger(value);
  let result = value;
  const steps = [...new Set(factors)].map((prime) => {
    const before = result;
    result = (result / prime) * (prime - 1n);
    return { prime, before, after: result };
  });
  return { result, steps };
}

export function solveCongruences(a: bigint, m: bigint, b: bigint, n: bigint) {
  if (m <= 1n || n <= 1n || gcd(m, n) !== 1n) {
    throw new RangeError('Use two coprime moduli greater than 1.');
  }

  const modulus = m * n;
  const rows = [[a, m, n], [b, n, m]].map(([value, divisor, partial]) => {
    const inverse = modInverse(partial, divisor);
    const normalized = residue(value, divisor);
    return { normalized, divisor, partial, inverse, contribution: normalized * partial * inverse };
  });
  const sum = rows[0].contribution + rows[1].contribution;
  return { result: residue(sum, modulus), modulus, sum, rows };
}

export type FieldOperation = 'add' | 'subtract' | 'multiply' | 'divide';

export function calculatePrimeField(a: bigint, b: bigint, p: bigint, operation: FieldOperation) {
  if (p < 2n || p > EDUCATIONAL_PRIME_MAX || !isPrime(p)) {
    throw new RangeError('Choose a prime modulus from 2 to 10,000.');
  }

  const left = residue(a, p);
  const right = residue(b, p);
  if (operation === 'divide' && right === 0n) {
    throw new RangeError('Zero has no multiplicative inverse in a field.');
  }
  const inverse = operation === 'divide' ? modInverse(right, p) : undefined;
  const raw = operation === 'add' ? left + right
    : operation === 'subtract' ? left - right
    : left * (inverse ?? right);
  return { left, right, inverse, raw, result: residue(raw, p) };
}
