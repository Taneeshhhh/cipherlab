export interface Sha256Digest {
  bytes: Uint8Array;
  hex: string;
  binary: string;
}

function assertBytes(bytes: unknown): asserts bytes is Uint8Array {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected a Uint8Array.');
}

export function bytesToHex(bytes: Uint8Array): string {
  assertBytes(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function bytesToBinary(bytes: Uint8Array): string {
  assertBytes(bytes);
  return Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('');
}

/** Compute SHA-256 on the UTF-8 bytes accepted by the platform's TextEncoder. */
export async function sha256(text: string): Promise<Sha256Digest> {
  if (typeof text !== 'string') throw new TypeError('The message must be a string.');
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('SHA-256 is unavailable. A secure context with Web Crypto is required.');
  }
  const bytes = new Uint8Array(await subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return { bytes, hex: bytesToHex(bytes), binary: bytesToBinary(bytes) };
}

type Bit = 0 | 1;

export interface BitComparison {
  index: number;
  byteIndex: number;
  bitInByte: number;
  left: Bit;
  right: Bit;
  changed: boolean;
}

export interface BitComparisonResult {
  bits: readonly BitComparison[];
  xorBytes: Uint8Array;
  totalBits: number;
  hammingDistance: number;
  changedBitPercentage: number;
}

/** Compare equal-length byte arrays in most-significant-bit-first order. */
export function compareBits(left: Uint8Array, right: Uint8Array): BitComparisonResult {
  assertBytes(left);
  assertBytes(right);
  if (left.length !== right.length) throw new RangeError('Both inputs must contain the same number of bytes.');

  const xorBytes = new Uint8Array(left.length);
  const bits: BitComparison[] = [];
  let hammingDistance = 0;

  for (let byteIndex = 0; byteIndex < left.length; byteIndex += 1) {
    const leftByte = left[byteIndex];
    const rightByte = right[byteIndex];
    const xorByte = leftByte ^ rightByte;
    xorBytes[byteIndex] = xorByte;

    for (let bitInByte = 0; bitInByte < 8; bitInByte += 1) {
      const mask = 0x80 >> bitInByte;
      const changed = (xorByte & mask) !== 0;
      if (changed) hammingDistance += 1;
      bits.push({
        index: bits.length,
        byteIndex,
        bitInByte,
        left: (leftByte & mask) === 0 ? 0 : 1,
        right: (rightByte & mask) === 0 ? 0 : 1,
        changed,
      });
    }
  }
  const totalBits = bits.length;
  return {
    bits,
    xorBytes,
    totalBits,
    hammingDistance,
    changedBitPercentage: totalBits === 0 ? 0 : 100 * hammingDistance / totalBits,
  };
}
