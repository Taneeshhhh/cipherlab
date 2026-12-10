export type SignatureScheme = 'RSA-PSS' | 'ECDSA';

export function generateSignatureKeys(subtle: SubtleCrypto, scheme: SignatureScheme) {
  const algorithm: RsaHashedKeyGenParams | EcKeyGenParams = scheme === 'RSA-PSS'
    ? { name: scheme, modulusLength: 2048, publicExponent: Uint8Array.of(1, 0, 1), hash: 'SHA-256' }
    : { name: scheme, namedCurve: 'P-256' };
  return subtle.generateKey(algorithm, false, ['sign', 'verify']);
}

export function generateHmacKey(subtle: SubtleCrypto) {
  return subtle.generateKey({ name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']);
}

function proofParameters(key: CryptoKey) {
  switch (key.algorithm.name) {
    case 'RSA-PSS': return { name: 'RSA-PSS', saltLength: 32 } satisfies RsaPssParams;
    case 'ECDSA': return { name: 'ECDSA', hash: 'SHA-256' } satisfies EcdsaParams;
    case 'HMAC': return 'HMAC';
    default: throw new TypeError('Choose an HMAC, RSA-PSS, or ECDSA key.');
  }
}

const encoder = new TextEncoder();

export async function authenticateText(subtle: SubtleCrypto, key: CryptoKey, message: string) {
  return new Uint8Array(await subtle.sign(proofParameters(key), key, encoder.encode(message)));
}

export function verifyText(subtle: SubtleCrypto, key: CryptoKey, message: string, proof: Uint8Array<ArrayBuffer>) {
  return subtle.verify(proofParameters(key), key, proof, encoder.encode(message));
}
