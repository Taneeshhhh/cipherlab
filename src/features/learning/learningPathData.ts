export const learningStages = [
  { title: 'Why information needs protection', description: 'Imagine sending a note that only a friend should read. Now imagine a second note anyone may read, but nobody should change unnoticed. Decide which problem needs secrecy and which needs a way to check for changes.', lab: 'hashing', action: 'Compare two messages that differ by one letter.' },
  { title: 'Classical encryption', description: 'Make a simple alphabet rule. Explore how a key lets another person reverse it, and why a small set of keys is easy to guess.', lab: 'caesar', action: 'Shift a short word three places, then choose Use output as input to decrypt it.' },
  { title: 'Symmetric encryption', description: 'Both people use the same secret key. Modern encryption works on bytes and mixes them through a series of steps.', lab: 'aes', action: 'Step through the first round of the AES example.' },
  { title: 'Public-key cryptography', description: 'Share a key others can use to seal a message for you. Keep the key that opens the message.', lab: 'rsa', action: 'Generate an example key and encrypt a small number.' },
  { title: 'Hashing and integrity', description: 'Compare fixed-size fingerprints to check whether two copies contain the same bytes.', lab: 'hashing', action: 'Flip one input bit and compare how many digest bits change.' },
  { title: 'Digital signatures', description: 'Combine message integrity with evidence that someone holding a specific private key signed it.', lab: 'digital-signatures', action: 'Verify a signed message, change the copy, and verify again.' },
  { title: 'Key exchange', description: 'Agree on a shared secret even when other people can see the public messages exchanged along the way.', lab: 'diffie-hellman', action: 'Exchange public values and compare the two private results.' },
  { title: 'Certificates and trust', description: 'Connect a public key to an identity by checking who vouched for it and whether the name is the one you expect.', lab: 'pki', action: 'Compare the trusted and hostname-mismatch scenarios.' },
  { title: 'Secure communication', description: 'Bring key exchange, signatures and encryption together to protect a conversation.', lab: 'tls', action: 'Trace the handshake until the first protected application message.' },
  { title: 'Advanced encrypted computation', description: 'Let someone calculate a total from sealed numbers without handing over the key that opens them.', lab: 'encrypted-computation', action: 'Encrypt 12 and 19, combine them, and open the total.' },
] as const;

export function normalizeSearch(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchesSearch(query: string, content: string) {
  const text = normalizeSearch(content);
  return normalizeSearch(query).split(' ').every((token) => text.includes(token));
}
