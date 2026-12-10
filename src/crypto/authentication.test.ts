import { constants, createHash, createPublicKey, verify } from 'node:crypto';
import { expect, it } from 'vitest';
import { authenticateText, generateHmacKey, generateSignatureKeys, verifyText } from './authentication';
import { bytesToHex, flipBit, inputBitDistance, sha256Bytes } from './hashing';

const { subtle } = globalThis.crypto;
const hmac = { name: 'HMAC', hash: 'SHA-256' };

it.each([
  { key: new Uint8Array(20).fill(0x0b), text: 'Hi There', expected: 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7' },
  { key: new TextEncoder().encode('Jefe'), text: 'what do ya want for nothing?', expected: '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843' },
])('matches RFC 4231 HMAC-SHA-256 for $text', async ({ key, text, expected }) => {
  const secret = await subtle.importKey('raw', key, hmac, false, ['sign', 'verify']);
  const tag = await authenticateText(subtle, secret, text);
  expect(bytesToHex(tag)).toBe(expected);
  await expect(verifyText(subtle, secret, text, tag)).resolves.toBe(true);
  await expect(verifyText(subtle, secret, text + '!', tag)).resolves.toBe(false);
});

it('generates a non-exportable HMAC key and rejects the wrong key or a modified tag', async () => {
  const key = await generateHmacKey(subtle);
  const other = await generateHmacKey(subtle);
  expect(key.extractable).toBe(false);
  expect(key.algorithm).toMatchObject({ length: 256, hash: { name: 'SHA-256' } });
  const tag = await authenticateText(subtle, key, '');
  await expect(verifyText(subtle, key, '', tag)).resolves.toBe(true);
  await expect(verifyText(subtle, other, '', tag)).resolves.toBe(false);
  await expect(verifyText(subtle, key, '', flipBit(tag, 0))).resolves.toBe(false);
});

it.each([
  { scheme: 'RSA-PSS' as const, size: 256, options: { padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 } },
  { scheme: 'ECDSA' as const, size: 64, options: { dsaEncoding: 'ieee-p1363' as const } },
])('verifies $scheme with both Web Crypto and the separate Node signing API', async ({ scheme, size, options }) => {
  const keys = await generateSignatureKeys(subtle, scheme);
  const other = await generateSignatureKeys(subtle, scheme);
  const message = 'CipherLab · café 🌒';
  const signature = await authenticateText(subtle, keys.privateKey, message);
  expect(keys.privateKey.extractable).toBe(false);
  expect(signature).toHaveLength(size);
  await expect(verifyText(subtle, keys.publicKey, message, signature)).resolves.toBe(true);
  await expect(verifyText(subtle, keys.publicKey, message.normalize('NFD'), signature)).resolves.toBe(false);
  await expect(verifyText(subtle, keys.publicKey, message, flipBit(signature, 0))).resolves.toBe(false);
  await expect(verifyText(subtle, other.publicKey, message, signature)).resolves.toBe(false);
  const encoded = Buffer.from(await subtle.exportKey('spki', keys.publicKey));
  const key = createPublicKey({ key: encoded, format: 'der', type: 'spki' });
  expect(verify('sha256', Buffer.from(message), { key, ...options }, signature)).toBe(true);
});

it('flips exact input bytes without decoding and counts the actual bit changes', async () => {
  const input = Uint8Array.of(0xc3, 0xa8);
  const flipped = flipBit(input, 8);
  expect(input).toEqual(Uint8Array.of(0xc3, 0xa8));
  expect(flipped).toEqual(Uint8Array.of(0xc3, 0x28));
  expect(inputBitDistance(input, flipped)).toBe(1);
  expect(inputBitDistance(input, new Uint8Array())).toBeNull();
  expect(inputBitDistance(Uint8Array.of(0, 0), Uint8Array.of(255, 255))).toBe(16);
  expect(() => flipBit(input, -1)).toThrow(RangeError);
  expect(() => flipBit(input, 16)).toThrow(RangeError);
  expect((await sha256Bytes(flipped)).hex).toBe(createHash('sha256').update(flipped).digest('hex'));
});
