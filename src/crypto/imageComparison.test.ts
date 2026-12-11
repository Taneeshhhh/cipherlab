import { describe, expect, it } from 'vitest';
import { compareImageEncryption, countRepeatedPixelBlocks } from './imageComparison';

describe('the image encryption exhibit', () => {
  it('counts repeated complete blocks and ignores incomplete tails', () => {
    const bytes = Uint8Array.of(...new Uint8Array(32).fill(23), 23);
    expect(countRepeatedPixelBlocks(bytes)).toBe(1);
    bytes[31] = 24;
    expect(countRepeatedPixelBlocks(bytes)).toBe(0);
  });

  it('preserves ECB repetition and separates CBC padding, CTR bytes, and the GCM tag', async () => {
    const pixels = new Uint8Array(49).fill(23);
    const { ECB, CBC, CTR, GCM } = await compareImageEncryption(pixels);
    expect(ECB.repeatedBlocks).toBe(2);
    for (const image of [ECB, CBC, CTR, GCM]) expect(image.pixels).toHaveLength(49);
    expect(ECB.byteCount).toBe(64);
    expect(CBC.byteCount).toBe(64);
    expect(CTR.byteCount).toBe(49);
    expect(GCM.byteCount).toBe(49);
    expect(GCM.tag).toHaveLength(16);
    expect(GCM.parameter).toHaveLength(12);
    expect(CTR.parameter.slice(12)).toEqual(new Uint8Array(4));
  });

  it('rejects empty or oversized rasters', async () => {
    await expect(compareImageEncryption(new Uint8Array())).rejects.toThrow(RangeError);
    await expect(compareImageEncryption(new Uint8Array(160 * 112 + 1))).rejects.toThrow(RangeError);
  });
});
