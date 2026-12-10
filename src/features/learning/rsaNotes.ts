import type { LearningContent } from './content';

export const rsaNotes = {
  Intuition: {
    paragraphs: [
      'Imagine leaving an open lock where anyone can use it to secure a box. You keep the key that opens the lock. RSA uses a public key to transform a message and a private key to recover it.',
    ],
    terminology: [
      { term: 'Modulus', definition: 'The number that sets the range of possible remainders.' },
      { term: 'Coprime', definition: 'Two integers whose greatest common divisor is 1.' },
    ],
  },
  Mathematics: {
    paragraphs: [
      'For distinct primes p and q, compute n = pq and φ(n) = (p − 1)(q − 1). Choose e coprime to φ(n), then find its modular inverse d using extended Euclid.',
      'For a message m in the range 0 ≤ m < n, compute c = mᵉ mod n. Recover m by raising c to the power d modulo n.',
    ],
    examples: [
      {
        title: 'Two primes and one message',
        prompt: 'Find the modulus, totient, private exponent, and the residue that represents the encrypted message.',
        inputs: { p: '61', q: '53', e: '17', m: '65' },
      },
    ],
  },
  Research: {
    paragraphs: [
      'The exercise exposes the raw RSA operations and uses small primes. Repeated encryption of the same number with the same public key gives the same ciphertext. RSA-OAEP is a standardized encryption scheme that uses randomized encoding before applying the RSA operation.',
    ],
    references: [
      { title: 'RFC 8017 §5.1 · RSA encryption and decryption primitives', href: 'https://www.rfc-editor.org/rfc/rfc8017.html#section-5.1' },
      { title: 'RFC 8017 §7.1 · RSA-OAEP', href: 'https://www.rfc-editor.org/rfc/rfc8017.html#section-7.1' },
    ],
  },
} satisfies LearningContent;
