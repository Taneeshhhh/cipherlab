import { gcd, isPrime, modInverse, modPow } from './numberTheory';

export type PaillierPublicKey = Readonly<{ n: bigint; g: bigint }>;
export type PaillierPrivateKey = Readonly<{ n: bigint; lambda: bigint; mu: bigint }>;

export function generatePaillierKeys(p: bigint, q: bigint) {
  if (p < 3n || p > 97n || q < 3n || q > 97n || p === q || !isPrime(p) || !isPrime(q)) {
    throw new RangeError('Choose two distinct odd primes from 3 to 97.');
  }
  const n = p * q;
  const lambda = (p - 1n) * (q - 1n) / gcd(p - 1n, q - 1n);
  if (gcd(lambda, n) !== 1n) throw new RangeError('Choose primes with gcd(λ, n) = 1 for g = n + 1.');
  return {
    publicKey: { n, g: n + 1n },
    privateKey: { n, lambda, mu: modInverse(lambda, n) },
  };
}

function checkCiphertext(ciphertext: bigint, n: bigint) {
  if (ciphertext < 1n || ciphertext >= n * n || gcd(ciphertext, n) !== 1n) {
    throw new RangeError('Ciphertext must be a unit modulo n².');
  }
}

export function encryptPaillier({ n, g }: PaillierPublicKey, plaintext: bigint, randomizer: bigint) {
  if (plaintext < 0n || plaintext >= n) throw new RangeError('Plaintext must be in the range 0 to n − 1.');
  if (randomizer < 1n || randomizer >= n || gcd(randomizer, n) !== 1n) {
    throw new RangeError('The randomizer must be in the range 1 to n − 1 and coprime to n.');
  }
  const modulus = n * n;
  const encoded = modPow(g, plaintext, modulus);
  const randomized = modPow(randomizer, n, modulus);
  return { encoded, randomized, ciphertext: encoded * randomized % modulus };
}

/** Evaluator operation. Its inputs are public parameters and two ciphertexts. */
export function addPaillier({ n }: PaillierPublicKey, left: bigint, right: bigint) {
  checkCiphertext(left, n);
  checkCiphertext(right, n);
  return left * right % (n * n);
}

export function decryptPaillier({ n, lambda, mu }: PaillierPrivateKey, ciphertext: bigint) {
  checkCiphertext(ciphertext, n);
  const power = modPow(ciphertext, lambda, n * n);
  const lValue = (power - 1n) / n;
  return { power, lValue, plaintext: lValue * mu % n };
}
