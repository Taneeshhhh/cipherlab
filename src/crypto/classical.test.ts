import { describe, expect, it } from 'vitest';
import { transformCipher, type Cipher } from './classical';

const vectors: readonly [Cipher, readonly string[], string, string, string][] = [
  ['caesar', ['3'], 'HELLO!', 'KHOOR', 'HELLO'],
  ['affine', ['5', '8'], 'AFFINE CIPHER', 'IHHWVCSWFRCP', 'AFFINECIPHER'],
  ['vigenere', ['LEMON'], 'ATTACK AT DAWN', 'LXFOPVEFRNHR', 'ATTACKATDAWN'],
  ['playfair', ['PLAYFAIR EXAMPLE'], 'HIDE THE GOLD IN THE TREE STUMP', 'BMODZBXDNABEKUDMUIXMMOUVIF', 'HIDETHEGOLDINTHETREXESTUMP'],
  ['hill', ['3', '3', '2', '5'], 'HELP', 'HIAT', 'HELP'],
  ['rail-fence', ['3'], 'WE ARE DISCOVERED FLEE AT ONCE', 'WECRLTEERDSOEEFEAOCAIVDEN', 'WEAREDISCOVEREDFLEEATONCE'],
];

describe('classical cipher traces', () => {
  it.each(vectors)('matches the %s worked vector in both directions', (cipher, key, source, encrypted, decrypted) => {
    const result = transformCipher(cipher, source, key, 'encrypt');
    expect(result.output).toBe(encrypted);
    expect(result.steps.map(({ output }) => output).join('')).toBe(encrypted);
    expect(transformCipher(cipher, encrypted, key, 'decrypt').output).toBe(decrypted);
  });

  it('records Playfair fillers and retains Hill padding', () => {
    const key = ['KEYWORD'];
    const encrypted = transformCipher('playfair', 'XXJ', key, 'encrypt');
    expect(encrypted.prepared).toBe('XQXI');
    expect(encrypted.steps[0].calculation).toContain('inserted Q');
    expect(transformCipher('playfair', encrypted.output, key, 'decrypt').output).toBe('XQXI');
    const matrix = ['3', '3', '2', '5'];
    const padded = transformCipher('hill', 'CAT', matrix, 'encrypt');
    expect(padded.prepared).toBe('CATX');
    expect(transformCipher('hill', padded.output, matrix, 'decrypt').output).toBe('CATX');
  });

  it('rejects invalid keys and incomplete ciphertext blocks', () => {
    expect(() => transformCipher('affine', 'A', ['2', '0'], 'encrypt')).toThrow(/coprime/);
    expect(() => transformCipher('hill', 'AA', ['2', '0', '0', '2'], 'encrypt')).toThrow(/determinant/);
    expect(() => transformCipher('hill', 'A', ['3', '3', '2', '5'], 'decrypt')).toThrow(/even/);
    expect(() => transformCipher('playfair', 'A', ['KEY'], 'decrypt')).toThrow(/even/);
    expect(() => transformCipher('playfair', 'AJ', ['KEY'], 'decrypt')).toThrow(/in place of J/);
    expect(() => transformCipher('vigenere', 'A', ['123'], 'encrypt')).toThrow(/letter/);
    expect(() => transformCipher('rail-fence', 'ABC', ['1'], 'encrypt')).toThrow(/rails/);
    expect(() => transformCipher('caesar', 'A'.repeat(257), ['3'], 'encrypt')).toThrow(/256/);
  });

  it('round-trips rail layouts with incomplete rails and supports empty or short input', () => {
    for (let rails = 2; rails <= 8; rails++) {
      const key = [String(rails)];
      for (let length = 0; length <= 26; length++) {
        const input = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0, length);
        const ciphertext = transformCipher('rail-fence', input, key, 'encrypt');
        expect(transformCipher('rail-fence', ciphertext.output, key, 'decrypt').output).toBe(input);
      }
    }
    expect(transformCipher('caesar', 'A', ['-1'], 'encrypt').output).toBe('Z');
  });
});
