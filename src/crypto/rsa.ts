import {
  assertBigInt,
  EDUCATIONAL_PRIME_MAX,
  isPrime,
  modInverseWithTrace,
  modPowWithTrace,
  type ModularInverseTrace,
  type ModularPowerTrace,
} from './numberTheory';

export interface RsaPublicKey {
  n: bigint;
  e: bigint;
}

export interface RsaPrivateKey {
  n: bigint;
  d: bigint;
}

export interface RsaKeyGeneration {
  p: bigint;
  q: bigint;
  n: bigint;
  totient: bigint;
  publicKey: RsaPublicKey;
  privateKey: RsaPrivateKey;
  inverse: ModularInverseTrace;
}

/** Euler's totient of pq for distinct primes, including the prime 2. */
export function eulerTotientForPrimes(p: bigint, q: bigint): bigint {
  assertBigInt(p, 'p');
  assertBigInt(q, 'q');
  if (p === q || !isPrime(p) || !isPrime(q)) {
    throw new RangeError('p and q must be distinct prime numbers.');
  }
  return (p - 1n) * (q - 1n);
}

/** Small, deterministic textbook RSA keys for instruction. Production RSA requires a standard scheme. */
export function generateRsaKeys(p: bigint, q: bigint, e: bigint): RsaKeyGeneration {
  assertBigInt(p, 'p');
  assertBigInt(q, 'q');
  assertBigInt(e, 'Public exponent');
  if (p < 3n || p > EDUCATIONAL_PRIME_MAX || q < 3n || q > EDUCATIONAL_PRIME_MAX) {
    throw new RangeError(`RSA primes must be in the range 3 to ${EDUCATIONAL_PRIME_MAX}.`);
  }

  const totient = eulerTotientForPrimes(p, q);
  if (e <= 1n || e >= totient) {
    throw new RangeError('The public exponent must be greater than one and less than the totient.');
  }

  const n = p * q;
  const inverse = modInverseWithTrace(e, totient);
  return { p, q, n, totient, publicKey: { n, e }, privateKey: { n, d: inverse.inverse }, inverse };
}

function applyRsa(
  value: bigint,
  n: bigint,
  exponent: bigint,
  minimumExponent: bigint,
  inputLabel: string,
): ModularPowerTrace {
  assertBigInt(value, inputLabel);
  assertBigInt(n, 'RSA modulus');
  assertBigInt(exponent, 'RSA exponent');
  if (n < 15n || n % 2n === 0n || n >= EDUCATIONAL_PRIME_MAX ** 2n) {
    throw new RangeError('The RSA modulus is outside the teaching range for odd moduli.');
  }
  if (exponent < minimumExponent || exponent >= n) {
    throw new RangeError('The RSA exponent is outside the teaching range for this modulus.');
  }
  if (value < 0n || value >= n) {
    throw new RangeError(`${inputLabel} must be a nonnegative integer less than the RSA modulus.`);
  }
  return modPowWithTrace(value, exponent, n);
}

/** Apply the raw RSA public operation to a numerical message. */
export function encryptRsa(message: bigint, { n, e }: RsaPublicKey): ModularPowerTrace {
  return applyRsa(message, n, e, 2n, 'Message');
}

/** Apply the raw RSA private operation to a numerical ciphertext. */
export function decryptRsa(ciphertext: bigint, { n, d }: RsaPrivateKey): ModularPowerTrace {
  return applyRsa(ciphertext, n, d, 1n, 'Ciphertext');
}
