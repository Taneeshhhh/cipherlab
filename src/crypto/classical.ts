import { gcd, modInverse } from './numberTheory';

export type Cipher = 'caesar' | 'affine' | 'vigenere' | 'playfair' | 'hill' | 'rail-fence';
export type Direction = 'encrypt' | 'decrypt';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const squareAlphabet = alphabet.replace('J', '');
const normalize = (text: string) => text.replace(/[^A-Za-z]/g, '').toUpperCase();
const wrap = (value: number, modulus: number) => ((value % modulus) + modulus) % modulus;
const indexOf = (letter: string) => alphabet.indexOf(letter);

export type CipherStep = { input: string; output: string; calculation: string };
type CipherReport = {
  steps: CipherStep[];
  prepared: string;
  diagram?: { label: string; rows: readonly (readonly string[])[] };
};

function whole(value: string) {
  if (!/^[+-]?\d{1,5}$/.test(value?.trim() ?? '')) {
    throw new RangeError('Use a whole number of at most five digits for each numeric key.');
  }
  return Number(value);
}

function keyword(value: string) {
  const normalized = normalize(value ?? '');
  if (!normalized) throw new RangeError('Enter at least one A–Z letter for the key.');
  return normalized;
}

function substitution(cipher: 'caesar' | 'affine' | 'vigenere', message: string, key: readonly string[], decrypt: boolean): CipherReport {
  const multiplier = cipher === 'affine' ? wrap(whole(key[0]), 26) : 1;
  if (gcd(BigInt(multiplier), 26n) !== 1n) throw new RangeError('The affine multiplier must be coprime to 26.');
  const inverse = decrypt && cipher === 'affine' ? Number(modInverse(BigInt(multiplier), 26n)) : 1;
  const shifts = cipher === 'vigenere' ? [...keyword(key[0])].map(indexOf) : [wrap(whole(key[cipher === 'affine' ? 1 : 0]), 26)];

  return {
    prepared: message,
    steps: [...message].map((input, index) => {
      const value = indexOf(input);
      const shift = shifts[index % shifts.length];
      const raw = decrypt ? inverse * (value - shift) : multiplier * value + shift;
      const result = wrap(raw, 26);
      const expression = cipher === 'affine'
        ? decrypt ? `${inverse} × (${value} − ${shift})` : `${multiplier} × ${value} + ${shift}`
        : `${value} ${decrypt ? '−' : '+'} ${shift}`;
      const keyLetter = cipher === 'vigenere' ? `Key letter ${alphabet[shift]}. ` : '';
      return { input, output: alphabet[result], calculation: `${keyLetter}(${expression}) mod 26 = ${result}` };
    }),
  };
}

function playfair(message: string, key: string, decrypt: boolean): CipherReport {
  if (decrypt && message.includes('J')) throw new RangeError('Playfair ciphertext uses I in place of J.');
  const square = [...new Set(keyword(key).replaceAll('J', 'I') + squareAlphabet)];
  const prepared = message.replaceAll('J', 'I');
  if (decrypt && prepared.length % 2) throw new RangeError('Playfair ciphertext must contain an even number of letters.');
  const steps: CipherStep[] = [];
  let position = 0;
  const direction = decrypt ? -1 : 1;

  while (position < prepared.length) {
    const left = prepared[position++];
    let right = prepared[position];
    let filler = false;
    if (!decrypt && (!right || left === right)) {
      right = left === 'X' ? 'Q' : 'X';
      filler = true;
    } else {
      position += 1;
    }

    const first = square.indexOf(left);
    const second = square.indexOf(right);
    const r1 = Math.floor(first / 5), c1 = first % 5;
    const r2 = Math.floor(second / 5), c2 = second % 5;
    let firstOut = r1 * 5 + c2;
    let secondOut = r2 * 5 + c1;
    let rule = 'Rectangle: exchange columns';
    if (r1 === r2) {
      firstOut = r1 * 5 + wrap(c1 + direction, 5);
      secondOut = r2 * 5 + wrap(c2 + direction, 5);
      rule = decrypt ? 'Same row: move left' : 'Same row: move right';
    } else if (c1 === c2) {
      firstOut = wrap(r1 + direction, 5) * 5 + c1;
      secondOut = wrap(r2 + direction, 5) * 5 + c2;
      rule = decrypt ? 'Same column: move up' : 'Same column: move down';
    }
    steps.push({ input: left + right, output: square[firstOut] + square[secondOut], calculation: rule + (filler ? ` · inserted ${right}` : '') });
  }

  return {
    steps,
    prepared: steps.map(({ input }) => input).join(''),
    diagram: { label: 'Key square · I and J share a position', rows: Array.from({ length: 5 }, (_, index) => square.slice(index * 5, index * 5 + 5)) },
  };
}

function hill(message: string, key: readonly string[], decrypt: boolean): CipherReport {
  const [a, b, c, d] = Array.from({ length: 4 }, (_, i) => wrap(whole(key[i]), 26));
  const determinant = a * d - b * c;
  if (gcd(BigInt(determinant), 26n) !== 1n) {
    throw new RangeError('The Hill key determinant must be coprime to 26.');
  }
  if (decrypt && message.length % 2) throw new RangeError('Hill ciphertext must contain an even number of letters.');
  const inverse = decrypt ? Number(modInverse(BigInt(determinant), 26n)) : 1;
  const matrix = (decrypt ? [d, -b, -c, a].map((entry) => wrap(inverse * entry, 26)) : [a, b, c, d]);
  const prepared = message.length % 2 ? message + 'X' : message;
  const steps: CipherStep[] = [];

  for (let i = 0; i < prepared.length; i += 2) {
    const input = prepared.slice(i, i + 2);
    const [x, y] = [...input].map(indexOf);
    const first = wrap(matrix[0] * x + matrix[1] * y, 26);
    const second = wrap(matrix[2] * x + matrix[3] * y, 26);
    steps.push({
      input,
      output: alphabet[first] + alphabet[second],
      calculation: `(${matrix[0]}×${x} + ${matrix[1]}×${y}, ${matrix[2]}×${x} + ${matrix[3]}×${y}) mod 26 = (${first}, ${second})`,
    });
  }
  return {
    steps,
    prepared,
    diagram: { label: `${decrypt ? 'Inverse' : 'Key'} matrix mod 26 · determinant ${determinant}`, rows: [matrix.slice(0, 2).map(String), matrix.slice(2).map(String)] },
  };
}

function railFence(message: string, key: string, decrypt: boolean): CipherReport & { output: string } {
  const depth = whole(key);
  if (depth < 2 || depth > 8) throw new RangeError('Choose between 2 and 8 rails.');
  const rails = Array.from({ length: depth }, (): number[] => []);
  for (let index = 0; index < message.length; index += 1) {
    const cycle = index % (2 * (depth - 1));
    rails[Math.min(cycle, 2 * (depth - 1) - cycle)].push(index);
  }
  const order = rails.flat();
  const output: string[] = [];
  const steps = order.map((position, index) => {
    const inputPosition = decrypt ? index : position;
    const outputPosition = decrypt ? position : index;
    output[outputPosition] = message[inputPosition];
    return { input: message[inputPosition], output: message[inputPosition], calculation: `Position ${inputPosition + 1} → ${outputPosition + 1}` };
  });
  const original = decrypt ? output : [...message];
  const visibleColumns = Math.min(message.length, 20);

  return {
    steps,
    prepared: message,
    diagram: {
      label: message.length > visibleColumns ? 'Zigzag route · first 20 positions' : 'Zigzag route',
      rows: rails.map((rail) => Array.from({ length: visibleColumns }, (_, index) => rail.includes(index) ? original[index] : '·')),
    },
    // Steps follow rail-reading order, so the plaintext is reconstructed by position.
    output: output.join(''),
  };
}

export function transformCipher(cipher: Cipher, text: string, keys: readonly string[], direction: Direction) {
  const message = normalize(text);
  if (message.length > 256) throw new RangeError('Use a message with at most 256 letters.');
  const decrypt = direction === 'decrypt';
  if (cipher === 'rail-fence') return railFence(message, keys[0], decrypt);
  const report = cipher === 'playfair' ? playfair(message, keys[0], decrypt)
    : cipher === 'hill' ? hill(message, keys, decrypt)
    : substitution(cipher, message, keys, decrypt);
  return { ...report, output: report.steps.map((step) => step.output).join('') };
}
