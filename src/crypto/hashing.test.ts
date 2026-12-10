import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { bytesToBinary, bytesToHex, compareBits, sha256 } from './hashing';

describe('SHA-256', () => {
  it.each([
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    ],
  ])('matches the known digest of %j', async (input, hex) => {
    const digest = await sha256(input);
    expect(digest.hex).toBe(hex);
    expect(digest.bytes).toHaveLength(32);
    expect(digest.binary).toHaveLength(256);
    expect(digest.binary.startsWith(digest.bytes[0].toString(2).padStart(8, '0'))).toBe(true);
  });

  it('matches an independent UTF-8 digest without trimming or Unicode normalization', async () => {
    const inputs = [' é🙂 ', ' e\u0301🙂 ', '\ud800', '\ufffd'];
    const digests = await Promise.all(inputs.map(sha256));
    for (const [index, input] of inputs.entries()) {
      expect(digests[index].hex).toBe(createHash('sha256').update(input, 'utf8').digest('hex'));
    }
    expect(digests[0].hex).not.toBe(digests[1].hex);
    expect(digests[2].hex).toBe(digests[3].hex);
  });

  it('rejects a non-string message and reports unavailable Web Crypto', async () => {
    await expect(sha256(123 as unknown as string)).rejects.toThrow(TypeError);
    vi.stubGlobal('crypto', undefined);
    try {
      await expect(sha256('abc')).rejects.toThrow(/secure context with Web Crypto/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('byte and bit representations', () => {
  it('preserves leading zeroes in hexadecimal and binary', () => {
    const bytes = Uint8Array.of(0x00, 0x01, 0x80, 0xff);
    expect(bytesToHex(bytes)).toBe('000180ff');
    expect(bytesToBinary(bytes)).toBe('00000000000000011000000011111111');
  });

  it('identifies and counts changed bits in most-significant-bit-first order', () => {
    const result = compareBits(Uint8Array.of(0x80, 0x0f), Uint8Array.of(0x01, 0x8f));
    expect(result.xorBytes).toEqual(Uint8Array.of(0x81, 0x80));
    expect(result.bits.filter((bit) => bit.changed)).toEqual([
      { index: 0, byteIndex: 0, bitInByte: 0, left: 1, right: 0, changed: true },
      { index: 7, byteIndex: 0, bitInByte: 7, left: 0, right: 1, changed: true },
      { index: 8, byteIndex: 1, bitInByte: 0, left: 0, right: 1, changed: true },
    ]);
    expect(result).toMatchObject({ totalBits: 16, hammingDistance: 3, changedBitPercentage: 18.75 });
  });

  it('matches the independently calculated distance for the abc and abb digests', async () => {
    const [left, right] = await Promise.all([sha256('abc'), sha256('abb')]);
    expect(compareBits(left.bytes, right.bytes)).toMatchObject({
      totalBits: 256, hammingDistance: 124, changedBitPercentage: 48.4375,
    });
    expect(compareBits(left.bytes, left.bytes).changedBitPercentage).toBe(0);
  });

  it('handles the all-changed and empty boundaries and rejects invalid byte inputs', () => {
    expect(compareBits(Uint8Array.of(0), Uint8Array.of(255)).changedBitPercentage).toBe(100);
    expect(compareBits(new Uint8Array(), new Uint8Array())).toMatchObject({
      bits: [], totalBits: 0, hammingDistance: 0, changedBitPercentage: 0,
    });
    expect(() => compareBits(Uint8Array.of(1), new Uint8Array())).toThrow(RangeError);
    expect(() => bytesToHex([1] as unknown as Uint8Array)).toThrow(TypeError);
    expect(() => compareBits([0] as unknown as Uint8Array, Uint8Array.of(0))).toThrow(TypeError);
  });
});
