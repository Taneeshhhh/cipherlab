import {
  assertBigInt,
  EDUCATIONAL_PRIME_MAX,
  isPrime,
  modPowWithTrace,
  type ModularPowerTrace,
} from './numberTheory';

export interface DhParameters {
  p: bigint;
  g: bigint;
}

export interface DhGeneratorCheck {
  primeFactor: bigint;
  power: ModularPowerTrace;
}

export interface DhGeneratorInspection extends DhParameters {
  groupOrder: bigint;
  generatorChecks: readonly DhGeneratorCheck[];
  isGenerator: boolean;
}

export interface ValidatedDhParameters extends DhGeneratorInspection {
  isGenerator: true;
}

function distinctPrimeFactors(value: bigint): bigint[] {
  const factors: bigint[] = [];
  for (let candidate = 2n; candidate * candidate <= value; candidate += 1n) {
    if (value % candidate === 0n) {
      factors.push(candidate);
      do {
        value /= candidate;
      } while (value % candidate === 0n);
    }
  }
  if (value > 1n) factors.push(value);
  return factors;
}

/** Test whether g has full order in the multiplicative group modulo p. */
export function inspectDhGenerator(p: bigint, g: bigint): DhGeneratorInspection {
  assertBigInt(p, 'Prime modulus');
  assertBigInt(g, 'Generator candidate');
  if (p < 5n || p > EDUCATIONAL_PRIME_MAX || !isPrime(p)) {
    throw new RangeError(`The modulus must be prime and in the range 5 to ${EDUCATIONAL_PRIME_MAX}.`);
  }
  if (g < 2n || g > p - 2n) {
    throw new RangeError('The generator candidate must be in the range 2 to p - 2.');
  }

  const groupOrder = p - 1n;
  const generatorChecks = distinctPrimeFactors(groupOrder).map((primeFactor) => ({
    primeFactor,
    power: modPowWithTrace(g, groupOrder / primeFactor, p),
  }));
  return {
    p, g, groupOrder, generatorChecks,
    isGenerator: generatorChecks.every(({ power }) => power.result !== 1n),
  };
}

export function validateDhParameters(p: bigint, g: bigint): ValidatedDhParameters {
  const inspection = inspectDhGenerator(p, g);
  if (!inspection.isGenerator) {
    throw new RangeError('The generator candidate must generate the full multiplicative group.');
  }
  return { ...inspection, isGenerator: true };
}

function validatePrivateExponent(exponent: bigint, p: bigint): void {
  assertBigInt(exponent, 'Private exponent');
  if (exponent < 1n || exponent > p - 2n) {
    throw new RangeError('The private exponent must be in the range 1 to p - 2.');
  }
}

export function generateDhPublicValue({ p, g }: DhParameters, privateExponent: bigint): ModularPowerTrace {
  validateDhParameters(p, g);
  validatePrivateExponent(privateExponent, p);
  return modPowWithTrace(g, privateExponent, p);
}

/** Use a nonzero residue from the full teaching group as the peer value. */
export function deriveDhSharedSecret(
  { p, g }: DhParameters,
  privateExponent: bigint,
  peerPublicValue: bigint,
): ModularPowerTrace {
  validateDhParameters(p, g);
  validatePrivateExponent(privateExponent, p);
  assertBigInt(peerPublicValue, 'Peer public value');
  if (peerPublicValue < 1n || peerPublicValue >= p) {
    throw new RangeError('The peer public value must be in the range 1 to p - 1.');
  }
  return modPowWithTrace(peerPublicValue, privateExponent, p);
}

export interface DhExchange {
  publicParameters: ValidatedDhParameters;
  publicValues: { alice: bigint; bob: bigint };
  alice: { publicValueTrace: ModularPowerTrace; sharedSecretTrace: ModularPowerTrace };
  bob: { publicValueTrace: ModularPowerTrace; sharedSecretTrace: ModularPowerTrace };
}

/** Simulate unauthenticated educational Diffie–Hellman. Participant traces contain private data. */
export function runDhExchange(
  { p, g }: DhParameters,
  alicePrivate: bigint,
  bobPrivate: bigint,
): DhExchange {
  const publicParameters = validateDhParameters(p, g);
  validatePrivateExponent(alicePrivate, p);
  validatePrivateExponent(bobPrivate, p);
  const alicePublic = modPowWithTrace(g, alicePrivate, p);
  const bobPublic = modPowWithTrace(g, bobPrivate, p);

  return {
    publicParameters,
    publicValues: { alice: alicePublic.result, bob: bobPublic.result },
    alice: { publicValueTrace: alicePublic, sharedSecretTrace: modPowWithTrace(bobPublic.result, alicePrivate, p) },
    bob: { publicValueTrace: bobPublic, sharedSecretTrace: modPowWithTrace(alicePublic.result, bobPrivate, p) },
  };
}
