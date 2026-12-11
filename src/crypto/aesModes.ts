import { AES_BLOCK_BYTES, encryptEducationalEcb } from './aes';

export type AesMode = 'ECB' | 'CBC' | 'CTR' | 'GCM';
type ModeInput = { key: Uint8Array; plaintext: Uint8Array; parameter: Uint8Array; aad: Uint8Array };

const tagBytes = 16;
const gcmNonceBytes = 12;

function getSubtle() {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Web Crypto is unavailable. Use a secure context such as HTTPS or localhost.');
  return subtle;
}

function gcmParameters(nonce: Uint8Array, aad: Uint8Array): AesGcmParams {
  return { name: 'AES-GCM', iv: new Uint8Array(nonce), additionalData: new Uint8Array(aad), tagLength: tagBytes * 8 };
}

export async function encryptAesMode(mode: AesMode, { key, plaintext, parameter, aad }: ModeInput) {
  if (key.length !== AES_BLOCK_BYTES) throw new RangeError('AES-128 requires a 16-byte key.');
  if (mode === 'ECB') return { ciphertext: encryptEducationalEcb(plaintext, key), tag: null };
  const size = mode === 'GCM' ? gcmNonceBytes : AES_BLOCK_BYTES;
  if (parameter.length !== size) throw new RangeError(`This ${mode} exercise expects a ${size}-byte parameter.`);

  const subtle = getSubtle();
  const keyHandle = await subtle.importKey('raw', new Uint8Array(key), `AES-${mode}`, false, ['encrypt']);
  const params = mode === 'GCM' ? gcmParameters(parameter, aad)
    : mode === 'CBC' ? { name: 'AES-CBC', iv: new Uint8Array(parameter) }
    : { name: 'AES-CTR', counter: new Uint8Array(parameter), length: 32 };
  const bytes = new Uint8Array(await subtle.encrypt(params, keyHandle, new Uint8Array(plaintext)));
  if (mode === 'GCM') return { ciphertext: bytes.slice(0, -tagBytes), tag: bytes.slice(-tagBytes) };
  return { ciphertext: bytes, tag: null };
}

export async function verifyGcmTag(key: Uint8Array, nonce: Uint8Array, aad: Uint8Array, ciphertext: Uint8Array, tag: Uint8Array) {
  if (key.length !== AES_BLOCK_BYTES) throw new RangeError('AES-128 requires a 16-byte key.');
  if (nonce.length !== gcmNonceBytes) throw new RangeError('This GCM exercise uses a 12-byte nonce.');
  if (tag.length !== tagBytes) throw new RangeError('This GCM exercise uses a 16-byte tag.');
  const subtle = getSubtle();
  const keyHandle = await subtle.importKey('raw', new Uint8Array(key), 'AES-GCM', false, ['decrypt']);
  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext);
  combined.set(tag, ciphertext.length);
  try {
    await subtle.decrypt(gcmParameters(nonce, aad), keyHandle, combined);
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'OperationError') return false;
    throw error;
  }
}

/** Increment the rightmost 32 bits, preserving the first 96 bits. */
function incrementCounter(block: Uint8Array, index: number) {
  const counter = block.slice();
  const view = new DataView(counter.buffer, counter.byteOffset, counter.byteLength);
  view.setUint32(12, view.getUint32(12) + index);
  return counter;
}

export function gcmInitialCounter(nonce: Uint8Array) {
  if (nonce.length !== gcmNonceBytes) throw new RangeError('This GCM exercise uses a 12-byte nonce.');
  const block = new Uint8Array(16);
  block.set(nonce);
  block[15] = 1;
  return block;
}

export function describeModeBlocks(mode: AesMode, plaintext: Uint8Array, ciphertext: Uint8Array, parameter: Uint8Array) {
  const padding = mode === 'CBC' ? AES_BLOCK_BYTES - plaintext.length % AES_BLOCK_BYTES : 0;
  const input = new Uint8Array(plaintext.length + padding);
  input.set(plaintext);
  input.fill(padding, plaintext.length);
  const initialCounter = mode === 'GCM' ? gcmInitialCounter(parameter) : parameter;

  return Array.from({ length: Math.ceil(input.length / AES_BLOCK_BYTES) }, (_, index) => {
    const offset = index * AES_BLOCK_BYTES;
    const block = input.slice(offset, offset + AES_BLOCK_BYTES);
    const output = ciphertext.slice(offset, offset + AES_BLOCK_BYTES);
    if (mode === 'ECB') return { block, dependency: null, aesInput: block, mask: null, output };
    if (mode === 'CBC') {
      const dependency = index === 0 ? parameter : ciphertext.slice(offset - AES_BLOCK_BYTES, offset);
      return { block, dependency, aesInput: block.map((byte, i) => byte ^ dependency[i]), mask: null, output };
    }
    const counter = incrementCounter(initialCounter, index + (mode === 'GCM' ? 1 : 0));
    return { block, dependency: counter, aesInput: counter, mask: block.map((byte, i) => byte ^ output[i]), output };
  });
}
