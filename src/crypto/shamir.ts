import { residue } from './foundations';
import { modInverse } from './numberTheory';

export const sharingPrime = 257n;
export const shareCount = 5;
export type Share = Readonly<{ x: bigint; y: bigint }>;

function checkThreshold(threshold: number) {
  if (!Number.isInteger(threshold) || threshold < 2 || threshold > shareCount) {
    throw new RangeError('Choose a threshold from 2 to 5.');
  }
}

function checkValue(value: bigint) {
  if (value < 0n || value >= sharingPrime) throw new RangeError('Choose a field element from 0 to 256.');
}

export function splitSecret(secret: bigint, threshold: number, coefficients: readonly bigint[]): Share[] {
  checkThreshold(threshold);
  checkValue(secret);
  if (coefficients.length !== threshold - 1) throw new RangeError('Provide exactly threshold − 1 random coefficients.');
  coefficients.forEach(checkValue);
  const polynomial = [secret, ...coefficients].reverse();
  return Array.from({ length: shareCount }, (_, index) => {
    const x = BigInt(index + 1);
    const y = polynomial.reduce((accumulator, coefficient) => (accumulator * x + coefficient) % sharingPrime, 0n);
    return { x, y };
  });
}

export function recoverSecret(shares: readonly Share[], threshold: number) {
  checkThreshold(threshold);
  if (shares.length < threshold || shares.length > shareCount) throw new RangeError('Select at least the threshold number of shares, up to five.');
  if (new Set(shares.map(({ x }) => x)).size !== shares.length) throw new RangeError('Use distinct share indices.');
  for (const { x, y } of shares) {
    if (x < 1n || x > BigInt(shareCount)) throw new RangeError('Invalid share index.');
    checkValue(y);
  }
  const terms = shares.map(({ x, y }) => {
    const others = shares.filter((share) => share.x !== x);
    const numerator = residue(others.reduce((product, share) => product * -share.x, 1n), sharingPrime);
    const denominator = residue(others.reduce((product, share) => product * (x - share.x), 1n), sharingPrime);
    const weight = numerator * modInverse(denominator, sharingPrime) % sharingPrime;
    return { x, y, numerator, denominator, weight, contribution: y * weight % sharingPrime };
  });
  return { terms, secret: terms.reduce((sum, { contribution }) => sum + contribution, 0n) % sharingPrime };
}
