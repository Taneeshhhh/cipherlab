export const AES_BLOCK_BYTES = 16;

export function decodeHex(text: string, label: string, bytes?: number): Uint8Array<ArrayBuffer> {
  const hex = text.replace(/\s/g, '');
  if (!/^(?:[0-9a-fA-F]{2})*$/.test(hex)) throw new RangeError(`${label} requires complete hexadecimal bytes.`);
  if (bytes !== undefined && hex.length !== bytes * 2) {
    throw new RangeError(`${label} requires exactly ${bytes} bytes.`);
  }
  return Uint8Array.from(hex.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16));
}

export function multiplyAesBytes(a: number, b: number) {
  let left = a;
  let right = b;
  let product = 0;
  while (right > 0) {
    if (right & 1) product ^= left;
    left = ((left << 1) ^ (left & 0x80 ? 0x11b : 0)) & 0xff;
    right >>>= 1;
  }
  return product;
}

function makeSbox() {
  return Uint8Array.from({ length: 256 }, (_, byte) => {
    // x^254 is the inverse of nonzero x in the AES field. Zero maps to zero before the affine step.
    let inverse = 1;
    let factor = byte;
    for (let exponent = 254; exponent > 0; exponent >>>= 1) {
      if (exponent & 1) inverse = multiplyAesBytes(inverse, factor);
      factor = multiplyAesBytes(factor, factor);
    }
    const rotate = (bits: number) => ((inverse << bits) | (inverse >>> (8 - bits))) & 0xff;
    return inverse ^ rotate(1) ^ rotate(2) ^ rotate(3) ^ rotate(4) ^ 0x63;
  });
}

const sbox = makeSbox();

export interface KeyExpansionStep {
  inputWord: Uint8Array;
  rotated: Uint8Array;
  substituted: Uint8Array;
  constant: number;
  adjusted: Uint8Array;
}

export function expandAes128(key: Uint8Array) {
  if (key.length !== AES_BLOCK_BYTES) throw new RangeError('AES-128 requires a 16-byte key.');
  const roundKeys = [key.slice()];
  const steps: KeyExpansionStep[] = [];
  let constant = 1;
  for (let round = 1; round <= 10; round++) {
    const previous = roundKeys[round - 1];
    const inputWord = previous.slice(12);
    const rotated = Uint8Array.of(inputWord[1], inputWord[2], inputWord[3], inputWord[0]);
    const substituted = rotated.map((byte) => sbox[byte]);
    const adjusted = substituted.slice();
    adjusted[0] ^= constant;
    const next = previous.map((byte, index) => byte ^ (index < 4 ? adjusted[index] : 0));
    for (let index = 4; index < next.length; index++) next[index] ^= next[index - 4];
    roundKeys.push(next);
    steps.push({ inputWord, rotated, substituted, constant, adjusted });
    constant = multiplyAesBytes(constant, 2);
  }
  return { roundKeys, steps };
}

export type RoundOperation = 'Input' | 'SubBytes' | 'ShiftRows' | 'MixColumns' | 'AddRoundKey';

export interface AesFrame {
  round: number;
  operation: RoundOperation;
  state: Uint8Array;
}

export const mixCoefficients = [
  [2, 3, 1, 1],
  [1, 2, 3, 1],
  [1, 1, 2, 3],
  [3, 1, 1, 2],
] as const;

function encryptBlock(block: Uint8Array, keys: readonly Uint8Array[], observe?: (frame: AesFrame) => void) {
  let state = block.map((byte, index) => byte ^ keys[0][index]);
  observe?.({ round: 0, operation: 'Input', state: block.slice() });
  observe?.({ round: 0, operation: 'AddRoundKey', state });
  for (let round = 1; round <= 10; round++) {
    state = state.map((byte) => sbox[byte]);
    observe?.({ round, operation: 'SubBytes', state });

    const substituted = state;
    state = state.map((_, index) => substituted[4 * ((Math.floor(index / 4) + index % 4) % 4) + index % 4]);
    observe?.({ round, operation: 'ShiftRows', state });

    if (round < 10) {
      const shifted = state;
      state = state.map((_, index) => {
        const column = index - index % 4;
        return mixCoefficients[index % 4].reduce((value, coefficient, row) =>
          value ^ multiplyAesBytes(coefficient, shifted[column + row]), 0);
      });
      observe?.({ round, operation: 'MixColumns', state });
    }
    state = state.map((byte, index) => byte ^ keys[round][index]);
    observe?.({ round, operation: 'AddRoundKey', state });
  }
  return state;
}

/** Educational, byte-oriented AES. The trace exposes keys and uses data-dependent operations. */
export function traceAes128(block: Uint8Array, key: Uint8Array) {
  if (block.length !== AES_BLOCK_BYTES) throw new RangeError('AES uses a 16-byte block.');
  const expansion = expandAes128(key);
  const frames: AesFrame[] = [];
  const ciphertext = encryptBlock(block, expansion.roundKeys, (frame) => frames.push(frame));
  return { expansion, frames, ciphertext };
}

/** Raw ECB blocks for deterministic classroom comparisons. */
export function encryptEducationalEcb(plaintext: Uint8Array, key: Uint8Array) {
  if (plaintext.length === 0 || plaintext.length % AES_BLOCK_BYTES !== 0) {
    throw new RangeError('The raw ECB exercise requires whole 16-byte blocks.');
  }
  const { roundKeys } = expandAes128(key);
  const output = new Uint8Array(plaintext.length);
  for (let offset = 0; offset < plaintext.length; offset += AES_BLOCK_BYTES) {
    output.set(encryptBlock(plaintext.subarray(offset, offset + AES_BLOCK_BYTES), roundKeys), offset);
  }
  return output;
}
