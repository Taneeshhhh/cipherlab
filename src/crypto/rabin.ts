import { solveCongruences } from './foundations';
import { EDUCATIONAL_PRIME_MAX, gcd, isPrime, modPowWithTrace } from './numberTheory';

export function rabinParameters(p: bigint, q: bigint) {
  if (p === q) throw new RangeError('Choose two distinct primes.');
  if ([p, q].some((value) => value < 3n || value > EDUCATIONAL_PRIME_MAX || value % 4n !== 3n || !isPrime(value))) {
    throw new RangeError('Choose primes from 3 to 10,000 that each leave remainder 3 when divided by 4.');
  }
  return { p, q, n: p * q };
}

export function encryptRabin(message: bigint, { n }: ReturnType<typeof rabinParameters>): bigint {
  if (message < 1n || message >= n || gcd(message, n) !== 1n) {
    throw new RangeError(`Choose a whole number from 1 to ${n - 1n} that shares no factor with n.`);
  }
  return message * message % n;
}

export function recoverRabin(ciphertext: bigint, { p, q, n }: ReturnType<typeof rabinParameters>) {
  if (ciphertext < 1n || ciphertext >= n || gcd(ciphertext, n) !== 1n) {
    throw new RangeError(`Choose a ciphertext from 1 to ${n - 1n} that shares no factor with n.`);
  }
  const rootP = modPowWithTrace(ciphertext, (p + 1n) / 4n, p);
  const rootQ = modPowWithTrace(ciphertext, (q + 1n) / 4n, q);
  if (rootP.result ** 2n % p !== ciphertext % p || rootQ.result ** 2n % q !== ciphertext % q) {
    throw new RangeError('The ciphertext has no square root modulo n.');
  }
  const candidates = [rootP.result, p - rootP.result].flatMap((a) =>
    [rootQ.result, q - rootQ.result].map((b) => ({
      a,
      b,
      combination: solveCongruences(a, p, b, q),
    }))
  ).sort((left, right) => left.combination.result < right.combination.result ? -1 : 1);
  return { rootP, rootQ, candidates };
}
