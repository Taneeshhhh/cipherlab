export async function compareBrowserEcdh(crypto: SubtleCrypto) {
  const algorithm = { name: 'ECDH', namedCurve: 'P-256' };
  const [alice, bob] = await Promise.all([
    crypto.generateKey(algorithm, false, ['deriveBits']),
    crypto.generateKey(algorithm, false, ['deriveBits']),
  ]);
  const [fromAlice, fromBob] = await Promise.all([
    crypto.deriveBits({ name: 'ECDH', public: bob.publicKey }, alice.privateKey, 256),
    crypto.deriveBits({ name: 'ECDH', public: alice.publicKey }, bob.privateKey, 256),
  ]);
  const a = new Uint8Array(fromAlice);
  const b = new Uint8Array(fromBob);
  return { matches: a.length === b.length && a.every((byte, index) => byte === b[index]), bits: a.length * 8 };
}
