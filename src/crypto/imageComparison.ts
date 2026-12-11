import { AES_BLOCK_BYTES } from './aes';
import { encryptAesMode, type AesMode } from './aesModes';
import { bytesToHex } from './hashing';

export const maximumImageWidth = 160;
export const maximumImageHeight = 112;
export const imageModes = ['ECB', 'CBC', 'CTR', 'GCM'] as const satisfies readonly AesMode[];

export function countRepeatedPixelBlocks(bytes: Uint8Array) {
  const seen = new Set<string>();
  let repeats = 0;
  for (let offset = 0; offset + AES_BLOCK_BYTES <= bytes.length; offset += AES_BLOCK_BYTES) {
    const key = bytesToHex(bytes.subarray(offset, offset + AES_BLOCK_BYTES));
    if (seen.has(key)) repeats++;
    else seen.add(key);
  }
  return repeats;
}

export async function compareImageEncryption(plaintext: Uint8Array) {
  if (plaintext.length < 1 || plaintext.length > maximumImageWidth * maximumImageHeight) {
    throw new RangeError('The grayscale image must fit within 160 × 112 pixels.');
  }

  const iv = crypto.getRandomValues(new Uint8Array(AES_BLOCK_BYTES));
  const counter = new Uint8Array(AES_BLOCK_BYTES);
  counter.set(crypto.getRandomValues(new Uint8Array(12)));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const zeroTail = new Uint8Array(Math.ceil(plaintext.length / AES_BLOCK_BYTES) * AES_BLOCK_BYTES);
  zeroTail.set(plaintext);
  const parameters = { ECB: new Uint8Array(), CBC: iv, CTR: counter, GCM: nonce };
  const encrypt = async (mode: AesMode) => {
    const key = crypto.getRandomValues(new Uint8Array(AES_BLOCK_BYTES));
    const parameter = parameters[mode];
    const result = await encryptAesMode(mode, {
      key,
      plaintext: mode === 'ECB' ? zeroTail : plaintext,
      parameter,
      aad: new Uint8Array(),
    });
    const pixels = result.ciphertext.subarray(0, plaintext.length);
    return {
      pixels,
      parameter,
      tag: result.tag,
      byteCount: result.ciphertext.length,
      repeatedBlocks: countRepeatedPixelBlocks(pixels),
    };
  };
  const [ECB, CBC, CTR, GCM] = await Promise.all(imageModes.map(encrypt));
  return { ECB, CBC, CTR, GCM };
}
