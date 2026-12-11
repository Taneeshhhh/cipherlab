import { describe, expect, it } from 'vitest';
import { decodeHex, encryptEducationalEcb, multiplyAesBytes, traceAes128 } from './aes';
import { describeModeBlocks, encryptAesMode, verifyGcmTag } from './aesModes';
import { bytesToHex } from './hashing';

const hex = (value: string) => decodeHex(value, 'Vector');

describe('AES-128 round trace', () => {
  it('matches FIPS 197 Appendix C.1, including intermediate states and round keys', () => {
    const trace = traceAes128(hex('00112233445566778899aabbccddeeff'), hex('000102030405060708090a0b0c0d0e0f'));
    expect(bytesToHex(trace.ciphertext)).toBe('69c4e0d86a7b0430d8cdb78070b4c55a');
    expect(trace.frames.filter(({ round }) => round === 1).map(({ state }) => bytesToHex(state))).toEqual([
      '63cab7040953d051cd60e0e7ba70e18c',
      '6353e08c0960e104cd70b751bacad0e7',
      '5f72641557f5bc92f7be3b291db9f91a',
      '89d810e8855ace682d1843d8cb128fe4',
    ]);
    expect(trace.frames.filter(({ round }) => round === 10).map(({ operation }) => operation))
      .toEqual(['SubBytes', 'ShiftRows', 'AddRoundKey']);
    expect(bytesToHex(trace.expansion.roundKeys[1])).toBe('d6aa74fdd2af72fadaa678f1d6ab76fe');
    expect(bytesToHex(trace.expansion.roundKeys[10])).toBe('13111d7fe3944a17f307a78b4d2b30c5');
    expect(multiplyAesBytes(0x57, 0x13)).toBe(0xfe);
  });

  it('validates complete bytes, block length, and key length', () => {
    expect(() => hex('foo')).toThrow(RangeError);
    expect(() => hex('a')).toThrow(RangeError);
    expect(() => traceAes128(hex('00'), new Uint8Array(16))).toThrow(/block/);
    expect(() => traceAes128(new Uint8Array(16), hex('00'))).toThrow(/key/);
    expect(() => encryptEducationalEcb(hex('00'), new Uint8Array(16))).toThrow(/whole/);
  });
});

describe('AES block modes', () => {
  const key = hex('2b7e151628aed2a6abf7158809cf4f3c');
  const plaintext = hex('6bc1bee22e409f96e93d7e117393172a ae2d8a571e03ac9c9eb76fac45af8e51');
  const aad = hex('');

  it('rejects malformed detached GCM inputs before verification', async () => {
    const nonce = new Uint8Array(12);
    const ciphertext = new Uint8Array(16);
    const tag = new Uint8Array(16);
    await expect(verifyGcmTag(new Uint8Array(32), nonce, aad, ciphertext, tag)).rejects.toThrow(/16-byte key/);
    await expect(verifyGcmTag(key, new Uint8Array(16), aad, ciphertext, tag)).rejects.toThrow(/12-byte nonce/);
    await expect(verifyGcmTag(key, nonce, aad, ciphertext, new Uint8Array(15))).rejects.toThrow(/16-byte tag/);
    await expect(verifyGcmTag(key, nonce, aad, ciphertext, new Uint8Array(17))).rejects.toThrow(/16-byte tag/);
  });

  it('matches the SP 800-38A ECB vector and preserves repeated block equality', () => {
    expect(bytesToHex(encryptEducationalEcb(plaintext, key))).toBe('3ad77bb40d7a3660a89ecaf32466ef97f5d3d58503b9699de785895a96fdbaaf');
    const repeated = encryptEducationalEcb(new Uint8Array(32).fill(5), key);
    expect(repeated.slice(0, 16)).toEqual(repeated.slice(16));
  });

  it('matches SP 800-38A CBC and describes the additional Web Crypto padding block', async () => {
    const parameter = hex('000102030405060708090a0b0c0d0e0f');
    const { ciphertext } = await encryptAesMode('CBC', { key, plaintext, parameter, aad });
    expect(bytesToHex(ciphertext.slice(0, 32))).toBe('7649abac8119b246cee98e9b12e9197d5086cb9b507219ee95db113a917678b2');
    expect(ciphertext).toHaveLength(48);
    const rows = describeModeBlocks('CBC', plaintext, ciphertext, parameter);
    expect(rows[0].dependency).toEqual(parameter);
    expect(rows[1].dependency).toEqual(ciphertext.slice(0, 16));
    expect(rows[2].block).toEqual(new Uint8Array(16).fill(16));
  });

  it('matches SP 800-38A CTR with the illustrated 32-bit counter suffix', async () => {
    const parameter = hex('f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff');
    const { ciphertext } = await encryptAesMode('CTR', { key, plaintext, parameter, aad });
    expect(bytesToHex(ciphertext)).toBe('874d6191b620e3261bef6864990db6ce9806f66b7970fdff8617187bb9fffdff');
    const rows = describeModeBlocks('CTR', plaintext, ciphertext, parameter);
    expect(bytesToHex(rows[1].aesInput)).toBe('f0f1f2f3f4f5f6f7f8f9fafbfcfdff00');
    expect(rows[1].mask).toEqual(encryptEducationalEcb(rows[1].aesInput, key));
  });

  it('matches the one-block zero AES-GCM vector and rejects altered authentication data', async () => {
    const key = new Uint8Array(16), plaintext = new Uint8Array(16), parameter = new Uint8Array(12);
    const { ciphertext, tag } = await encryptAesMode('GCM', { key, plaintext, parameter, aad });
    expect(bytesToHex(ciphertext)).toBe('0388dace60b6a392f328c2b971b2fe78');
    expect(tag && bytesToHex(tag)).toBe('ab6e47d42cec13bdf53a67b21257bddf');
    expect(tag).not.toBeNull();
    if (!tag) throw new Error('Expected GCM tag');
    expect(await verifyGcmTag(key, parameter, aad, ciphertext, tag)).toBe(true);
    expect(await verifyGcmTag(key, parameter, Uint8Array.of(1), ciphertext, tag)).toBe(false);
    const modified = tag.slice();
    modified[0] ^= 1;
    expect(await verifyGcmTag(key, parameter, aad, ciphertext, modified)).toBe(false);
    expect(bytesToHex(describeModeBlocks('GCM', plaintext, ciphertext, parameter)[0].aesInput))
      .toBe('00000000000000000000000000000002');
  });
});
