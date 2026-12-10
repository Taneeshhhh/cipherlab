import { expect, it } from 'vitest';
import { addPaillier, decryptPaillier, encryptPaillier, generatePaillierKeys } from './paillier';
import { recoverSecret, splitSecret } from './shamir';
import { evaluateCircuit } from './circuitModel';

it('matches a Paillier fixture independently computed with repeated multiplication', () => {
  const { publicKey, privateKey } = generatePaillierKeys(7n, 11n);
  expect(publicKey).toEqual({ n: 77n, g: 78n });
  expect(privateKey).toEqual({ n: 77n, lambda: 30n, mu: 18n });
  const left = encryptPaillier(publicKey, 12n, 2n).ciphertext;
  const right = encryptPaillier(publicKey, 19n, 3n).ciphertext;
  expect([left, right]).toEqual([2636n, 229n]);
  expect(addPaillier(publicKey, left, right)).toBe(4815n);
  expect(decryptPaillier(privateKey, 4815n).plaintext).toBe(31n);
});

it('round trips every toy residue and adds encrypted values with modular wraparound', () => {
  const { publicKey, privateKey } = generatePaillierKeys(7n, 11n);
  const encrypt = (message: bigint, randomizer: bigint) => encryptPaillier(publicKey, message, randomizer).ciphertext;
  for (let message = 0n; message < publicKey.n; message++) {
    expect(decryptPaillier(privateKey, encrypt(message, 2n)).plaintext).toBe(message);
    expect(decryptPaillier(privateKey, addPaillier(publicKey, encrypt(message, 2n), encrypt(75n, 3n))).plaintext).toBe((message + 75n) % 77n);
  }
  expect(encrypt(12n, 2n)).not.toBe(encrypt(12n, 3n));
  expect(() => generatePaillierKeys(3n, 7n)).toThrow(/coprime|gcd/);
  expect(() => generatePaillierKeys(7n, 7n)).toThrow(/distinct/);
  expect(() => encrypt(77n, 2n)).toThrow(/Plaintext/);
  expect(() => encrypt(12n, 7n)).toThrow(/randomizer/);
  expect(() => decryptPaillier(privateKey, 11n)).toThrow(/Ciphertext/);
});

it('reconstructs the worked Shamir polynomial from all ten three-share subsets or more', () => {
  const shares = splitSecret(42n, 3, [3n, 5n]);
  expect(shares.map(({ y }) => y)).toEqual([50n, 68n, 96n, 134n, 182n]);
  for (let mask = 0; mask < 32; mask++) {
    const selected = shares.filter((_, index) => mask & (1 << index));
    if (selected.length < 3) expect(() => recoverSecret(selected, 3)).toThrow(/threshold/);
    else expect(recoverSecret(selected, 3).secret).toBe(42n);
  }
  expect(() => recoverSecret([shares[0], shares[0], shares[1]], 3)).toThrow(/distinct/);
  expect(() => splitSecret(257n, 3, [3n, 5n])).toThrow(/field/);
  expect(() => splitSecret(42n, 3, [3n])).toThrow(/coefficients/);
  expect(recoverSecret(splitSecret(0n, 2, [0n]), 2).secret).toBe(0n);
});

it('counts multiplication depth along the longest path in the plaintext reference', () => {
  const product = { operation: 'multiply', left: { input: 'a' }, right: { input: 'b' } } as const;
  expect(evaluateCircuit({ operation: 'add', left: product, right: product }, { a: 2, b: 3 })).toEqual({ value: 12, depth: 1 });
  expect(evaluateCircuit({ operation: 'multiply', left: product, right: product }, { a: 2, b: 3 })).toEqual({ value: 36, depth: 2 });
});
