import { calculatePrimeField, factorInteger, residue, solveCongruences, totient, type FieldOperation } from '../../crypto/foundations';
import { extendedGcd, modInverseWithTrace, modPowWithTrace } from '../../crypto/numberTheory';

export const lessons = {
  primes: {
    title: 'Primes and factorisation',
    description: 'Try divisors in order. Once a divisor squared exceeds the remaining number, any remaining factor greater than 1 is prime.',
    fields: [['n', 'Integer n', '360']],
  },
  euclid: {
    title: 'Euclidean algorithm',
    description: 'Replace the larger division problem with its remainder. Extended Euclid tracks how each remainder is built from the original inputs.',
    fields: [['a', 'First integer a', '240'], ['b', 'Second integer b', '46']],
  },
  clock: {
    title: 'Modular arithmetic clock',
    description: 'Start on a residue and walk forwards for a positive offset or backwards for a negative offset.',
    fields: [['a', 'Start a', '9'], ['b', 'Signed offset', '5'], ['m', 'Clock size m (2–32)', '12']],
  },
  inverse: {
    title: 'Modular multiplicative inverse',
    description: 'Find a factor that makes the product equal to 1 modulo m. Such a factor exists exactly when a and m are coprime.',
    fields: [['a', 'Integer a', '17'], ['m', 'Modulus m', '43']],
  },
  power: {
    title: 'Modular exponentiation',
    description: 'Square the reduced factor at every exponent bit. A set bit multiplies that factor into the accumulator.',
    fields: [['a', 'Base', '3'], ['e', 'Nonnegative exponent', '13'], ['m', 'Modulus m', '17']],
  },
  circle: {
    title: 'Modular multiplication circle',
    description: 'Each chord maps a residue x to kx modulo m. Inspect one chord to see its product and remainder.',
    fields: [['k', 'Multiplier k', '2'], ['m', 'Circle size m (2–32)', '17'], ['a', 'Inspect residue x', '4']],
  },
  totient: {
    title: 'Euler’s totient',
    description: 'Count the residues coprime to n. Each distinct prime factor removes a fraction 1/p of the current count.',
    fields: [['n', 'Integer n', '36']],
  },
  crt: {
    title: 'Chinese remainder theorem',
    description: 'Combine two remainder conditions with coprime moduli. The combined solution repeats at intervals equal to the product of the moduli.',
    fields: [['a', 'Remainder a', '2'], ['m', 'First modulus m', '3'], ['b', 'Remainder b', '3'], ['n', 'Second modulus n', '5']],
  },
  field: {
    title: 'Prime-field arithmetic',
    description: 'In a prime field, arithmetic is reduced modulo p. Division by a nonzero residue multiplies by its modular inverse.',
    fields: [['m', 'Prime modulus p', '7'], ['a', 'First operand a', '6'], ['b', 'Second operand b', '3']],
  },
} as const;

export type Lesson = keyof typeof lessons;
export type CircleDiagram = {
  size: number;
  links: readonly { from: number; to: number }[];
  start: number;
  end: number;
  caption: string;
};

type Report = { result: string; steps: readonly string[]; circle?: CircleDiagram; remainders?: readonly bigint[] };

const fieldSymbols: Record<FieldOperation, string> = { add: '+', subtract: '−', multiply: '×', divide: '÷' };

function readFields(lesson: Lesson, values: Record<string, string>) {
  return Object.fromEntries(lessons[lesson].fields.map(([key, label]) => {
    const raw = values[key]?.trim();
    if (!raw || !/^[+-]?\d{1,5}$/.test(raw)) throw new RangeError(`${label} needs a whole number of at most five digits.`);
    return [key, BigInt(raw)];
  }));
}

function drawingSize(modulus: bigint) {
  if (modulus < 2n || modulus > 32n) throw new RangeError('Choose a diagram size from 2 to 32.');
  return Number(modulus);
}

function euclidRows(trace: ReturnType<typeof extendedGcd>, a: bigint, b: bigint) {
  return [
    ...trace.steps.map(({ dividend, divisor, quotient, remainder }) =>
      `${dividend.remainder} = ${quotient} × ${divisor.remainder} + ${remainder.remainder}. Remainder = (${remainder.x}) × (${a}) + (${remainder.y}) × (${b}).`),
    `${trace.gcd} = (${trace.x}) × (${a}) + (${trace.y}) × (${b}). The last nonzero remainder is the GCD when at least one input is nonzero.`,
  ];
}

export function calculateLesson(lesson: Lesson, values: Record<string, string>, operation: FieldOperation): Report {
  const { a, b, m, n, k, e } = readFields(lesson, values);
  switch (lesson) {
    case 'primes': {
      const report = factorInteger(n);
      const steps = report.steps.map(({ dividend, divisor, quotient, remainder }) =>
        `${dividend} = ${divisor} × ${quotient} + ${remainder}. ${remainder === 0n ? 'Record this divisor and continue with the quotient.' : 'Try the next divisor.'}`);
      if (report.finalFactor) steps.push(`${report.finalFactor} remains after all necessary divisions and is prime.`);
      if (n === 1n) steps.push('The integer 1 has no prime factors.');
      return {
        result: report.prime ? `${n} is prime` : n === 1n ? '1 has no prime factors' : `${n} = ${report.factors.join(' × ')}`,
        steps,
      };
    }
    case 'euclid': {
      const trace = extendedGcd(a, b);
      const first = trace.steps[0];
      const remainders = first ? [
        first.dividend.remainder, first.divisor.remainder, ...trace.steps.map(({ remainder }) => remainder.remainder),
      ] : [trace.gcd, 0n];
      return { result: `gcd(${a}, ${b}) = ${trace.gcd}`, steps: euclidRows(trace, a, b), remainders };
    }
    case 'inverse': {
      const trace = modInverseWithTrace(a, m);
      return {
        result: `(${a})⁻¹ mod ${m} = ${trace.inverse}`,
        steps: [...euclidRows(trace.euclid, a, m), `(${a}) × ${trace.inverse} mod ${m} = ${residue(a * trace.inverse, m)}.`],
      };
    }
    case 'power': {
      const trace = modPowWithTrace(a, e, m);
      return {
        result: `(${a})^${e} mod ${m} = ${trace.result}`,
        steps: [
          `Reduce the base to ${trace.normalizedBase}. Start the accumulator at 1 mod ${m} = ${1n % m}.`,
          ...trace.steps.map((step) => `Bit ${step.bit}. Square ${step.factorBefore}: ${step.squared} mod ${m} = ${step.factorAfter}. ${step.product === undefined ? `Keep the accumulator at ${step.accumulatorAfter}.` : `Multiply: ${step.product} mod ${m} = ${step.accumulatorAfter}.`}`),
        ],
      };
    }
    case 'clock': {
      const size = drawingSize(m);
      if (b < -120n || b > 120n) throw new RangeError('Choose an offset from −120 to 120.');
      const start = residue(a, m);
      const end = residue(a + b, m);
      const direction = b < 0n ? -1n : 1n;
      const links = Array.from({ length: Math.abs(Number(b)) }, (_, index) => {
        const from = start + direction * BigInt(index);
        return { from: Number(residue(from, m)), to: Number(residue(from + direction, m)) };
      });
      return {
        result: `(${a} + (${b})) mod ${m} = ${end}`,
        steps: [`Start at ${a} mod ${m} = ${start}.`, ...links.map(({ from, to }) =>
          `(${from} ${direction > 0n ? '+' : '−'} 1) mod ${m} = ${to}`)],
        circle: { size, links, start: Number(start), end: Number(end), caption: `Start ${start} · signed offset ${b} · finish ${end}` },
      };
    }
    case 'circle': {
      const size = drawingSize(m);
      const start = residue(a, m);
      const end = residue(k * start, m);
      const links = Array.from({ length: size }, (_, from) => ({ from, to: Number(residue(BigInt(from) * k, m)) }));
      return {
        result: `(${k} × ${start}) mod ${m} = ${end}`,
        steps: [`Inspect x = ${a} mod ${m} = ${start}.`, `Multiply: ${k} × ${start} = ${k * start}.`, `Reduce: ${k * start} mod ${m} = ${end}.`],
        circle: { size, links, start: Number(start), end: Number(end), caption: `${start} maps to ${end} · fixed points have no chord` },
      };
    }
    case 'totient': {
      const report = totient(n);
      return {
        result: `φ(${n}) = ${report.result}`,
        steps: report.steps.length ? report.steps.map(({ prime, before, after }) =>
          `Prime factor ${prime}: (${before} ÷ ${prime}) × (${prime} − 1) = ${after}.`) : ['φ(1) = 1. The single residue 0 is coprime to 1.'],
      };
    }
    case 'crt': {
      const report = solveCongruences(a, m, b, n);
      return {
        result: `x ≡ ${report.result} (mod ${report.modulus})`,
        steps: [
          `Combine moduli: ${m} × ${n} = ${report.modulus}.`,
          ...report.rows.map((row) => `Modulo ${row.divisor}, the inverse of ${row.partial} is ${row.inverse}. Contribution: ${row.normalized} × ${row.partial} × ${row.inverse} = ${row.contribution}.`),
          `Reduce the sum: ${report.sum} mod ${report.modulus} = ${report.result}.`,
          `Check the remainders: ${report.result} mod ${m} = ${report.rows[0].normalized}, and ${report.result} mod ${n} = ${report.rows[1].normalized}.`,
        ],
      };
    }
    case 'field': {
      const report = calculatePrimeField(a, b, m, operation);
      const steps = [`Reduce inputs modulo ${m} to ${report.left} and ${report.right}.`];
      if (report.inverse !== undefined) steps.push(`Replace division by ${report.right} with multiplication by its inverse ${report.inverse}.`);
      steps.push(`Compute ${report.left} ${report.inverse === undefined ? fieldSymbols[operation] : '×'} ${report.inverse ?? report.right} = ${report.raw}. Reduce to ${report.result}.`);
      return { result: `${report.left} ${fieldSymbols[operation]} ${report.right} = ${report.result} in F_${m}`, steps };
    }
  }
}
