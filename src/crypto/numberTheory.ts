/** Compute base^exponent modulo a positive modulus by repeated squaring. */
export function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  if (exponent < 0n || modulus <= 0n) {
    throw new RangeError('The exponent must be nonnegative and the modulus must be positive.');
  }

  let factor = ((base % modulus) + modulus) % modulus;
  let remaining = exponent;
  let result = 1n % modulus;

  while (remaining > 0n) {
    if (remaining % 2n === 1n) {
      result = (result * factor) % modulus;
    }
    remaining /= 2n;
    factor = (factor * factor) % modulus;
  }

  return result;
}
