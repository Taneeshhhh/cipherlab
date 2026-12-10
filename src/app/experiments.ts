export type ExperimentId = 'rsa' | 'diffie-hellman' | 'hashing';

export interface Experiment {
  id: ExperimentId;
  title: string;
  navLabel: string;
  summary: string;
  notation: string;
  href: `#/${ExperimentId}`;
}

export const experiments: readonly Experiment[] = [
  {
    id: 'rsa',
    title: 'RSA',
    navLabel: 'RSA',
    summary: 'Build a key from two primes, then encrypt and recover a number.',
    notation: 'mᵉ mod n',
    href: '#/rsa',
  },
  {
    id: 'diffie-hellman',
    title: 'Diffie–Hellman',
    navLabel: 'Diffie–Hellman',
    summary: 'See how two people arrive at the same secret over a public channel.',
    notation: 'gᵃᵇ mod p',
    href: '#/diffie-hellman',
  },
  {
    id: 'hashing',
    title: 'SHA-256',
    navLabel: 'SHA-256',
    summary: 'Change one bit of a message and measure how its digest changes.',
    notation: 'H(m)',
    href: '#/hashing',
  },
];
