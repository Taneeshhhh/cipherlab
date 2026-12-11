type Reference = { title: string; href: string };
export type LessonGuide = {
  analogy: string;
  terms: readonly string[];
  action: string;
  formula: string;
  worked: string;
  pseudocode: string;
  prerequisites: readonly string[];
  caution: string;
  question: string;
  answer: string;
  reference?: Reference;
};

export const glossary = {
  'Plaintext': 'The original information before encryption, such as text, a photo, or a number.',
  'Ciphertext': 'Data produced by encryption. A suitable key is needed to recover the original information.',
  'Key': 'A value that controls a cryptographic operation. Users may keep it secret or publish it, depending on its role.',
  'Public key': 'A key that can be shared. Its role depends on the algorithm, such as verifying a signature or encrypting for the key holder.',
  'Private key': 'The secret counterpart of a public key. Its owner uses it to perform an operation such as signing or decrypting.',
  'Byte': 'A group of eight bits. A bit has two possible values, 0 and 1.',
  'Remainder': 'The amount left after taking away as many whole groups of the same size as possible.',
  'Modulus': 'The group size used when counting by remainders. A clock with 12 positions has modulus 12.',
  'Prime': 'A whole number greater than one that is divisible by only itself and one.',
  'Finite field': 'A finite set with arithmetic where addition, subtraction, multiplication, and division by a nonzero value stay inside the set.',
  'Block': 'A fixed-size piece of data processed together. AES uses blocks of sixteen bytes.',
  'Nonce': 'A value intended for one use in a given context. Some protocols also require it to be unpredictable.',
  'Digest': 'A fixed-size fingerprint calculated from data by a hash function.',
  'Tag': 'A short value checked to detect changes and, with the right key and protocol, authenticate a message.',
  'Signature': 'A value produced with a private key that lets someone use the public key to verify a message.',
  'Shared secret': 'Secret information independently held by two or more parties, often used to derive keys.',
  'Certificate': 'A signed statement binding a public key to an identity or other attributes.',
  'Trust anchor': 'A trusted key or certificate that the verifier accepts through local policy.',
  'Authentication': 'Checking who a party is, or whether it possesses the credential associated with an identity.',
  'Authorization': 'Deciding which actions an authenticated party may perform.',
  'Circuit': 'A recipe written as connected operations, where later operations consume earlier outputs.',
  'Homomorphism': 'A relationship that preserves an operation across representations, such as ciphertext multiplication representing plaintext addition.',
  'Share': 'One piece of information distributed to a custodian in a secret sharing scheme.',
  'Threshold': 'The minimum number of genuine shares required to reconstruct a secret.',
  'Lattice': 'A regular set of points formed by adding whole-number multiples of a set of directions.',
  'Encapsulation': 'An operation that uses a public key to generate a fresh shared secret and a ciphertext for its recipient.',
  'Commitment': 'A way to fix a choice while keeping it hidden, with a later opening that lets another party verify it.',
  'Transcript': 'The record of the messages exchanged so far in a protocol.',
} as const;

type Term = keyof typeof glossary;
const handbook = { title: 'Handbook of Applied Cryptography · Chapters 1, 2 and 7', href: 'https://cacr.uwaterloo.ca/hac/' };

function guide(analogy: string, terms: readonly Term[], action: string, formula: string, worked: string, pseudocode: string,
  prerequisites: readonly string[], caution: string, question: string, answer: string, reference?: Reference): LessonGuide {
  return { analogy, terms, action, formula, worked, pseudocode, prerequisites, caution, question, answer, reference };
}

export const lessonGuides: Record<string, LessonGuide> = {
  'prime-numbers': guide(
    'A clock lets you count past its last number and return to the start. The same idea keeps calculations inside a finite set.',
    ['Remainder', 'Modulus', 'Prime', 'Finite field'], 'Pick Modular arithmetic clock. Start at 9, move forward 5, and predict where you land on a 12-position clock.',
    '(a + b) mod m = the least nonnegative remainder of a + b', '9 + 5 = 14. Remove one full turn of 12 to land at 2.',
    'value ← a + b\nreturn the remainder of value divided by m', [],
    'A clock can use a composite modulus. Division by every nonzero position only works when the modulus is prime.', 'Where does 17 land on a 12-position clock?', 'At 5, because 17 = 12 + 5.', handbook),
  caesar: guide(
    'Imagine placing a second alphabet underneath the first and sliding it along. Each original letter now points to its replacement.',
    ['Plaintext', 'Ciphertext', 'Key'], 'Select Caesar. Encrypt A with shift 3 to get D. Choose Use output as input to decrypt D and recover A.',
    'Caesar assigns A = 0 … Z = 25 and computes c = (m + k) mod 26.', 'Y = 24. With k = 3, 27 mod 26 = 1, so Y becomes B.',
    'for each letter at index m\n  write alphabet[(m + shift) mod 26]', ['prime-numbers'],
    'Caesar has only 26 possible shifts. Try them all and inspect which candidate reads sensibly. Classical ciphers are historical teaching tools.',
    'What reverses a shift of 3?', 'Subtract 3 and wrap around the same alphabet.', handbook),
  aes: guide(
    'AES repeatedly rearranges and mixes a small block so the secret key affects every part of the result.',
    ['Byte', 'Block', 'Key', 'Ciphertext'], 'Load the AES example. Observe the state before and after ShiftRows, then inspect MixColumns.',
    'AddRoundKey computes state′ = state ⊕ roundKey, one byte at a time.', 'For one byte, 0x32 XOR 0x2b = 0x19. XOR writes 1 where the corresponding bits differ.',
    'add the initial round key\nrepeat SubBytes, ShiftRows, MixColumns, AddRoundKey\nrun the last round without MixColumns', ['prime-numbers'],
    'AES encrypts one 16-byte block at a time. Real messages need a suitable mode and key handling. AES-128 has ten rounds.',
    'Which round omits MixColumns?', 'The final round.', { title: 'FIPS 197 · Advanced Encryption Standard', href: 'https://csrc.nist.gov/pubs/fips/197/final' }),
  'block-modes': guide(
    'A mode tells AES how to handle a message with several blocks. A good mode can stop two identical blocks from looking identical after encryption.',
    ['Block', 'Nonce', 'Tag'], 'Open ECB and look for familiar shapes in the image. Switch to GCM and test the original and modified tag.',
    'ECB uses Cᵢ = AES(K, Pᵢ). In CTR, Cᵢ = Pᵢ ⊕ AES(K, counterᵢ).', 'If two ECB plaintext blocks both contain sixteen zero bytes, their ciphertext blocks match under the same key.',
    'choose a fresh nonce as required by the mode\nencrypt with the selected mode\nfor AEAD, verify the tag before releasing plaintext', ['aes'],
    'GCM provides authenticated encryption. CTR alone permits undetected changes. Reuse of a GCM nonce with the same key can break security.',
    'Why can an ECB-encrypted image still show outlines?', 'Repeated identical plaintext blocks give repeated ciphertext blocks.'),
  rsa: guide(
    'A public lock lets anyone seal a box for you. Only your private key should open it.',
    ['Prime', 'Public key', 'Private key', 'Modulus'], 'Load the worked RSA example to see the keys, ciphertext, and recovered number. Step through the encryption trace, then edit a number and run it yourself.',
    'n = pq, φ(n) = (p − 1)(q − 1), ed ≡ 1 mod φ(n).', 'With p = 61, q = 53 and e = 17, n = 3233 and d = 2753. Encrypting 65 gives 2790. Decryption recovers 65.',
    'compute n and φ from p and q\nfind d by modular inversion\nreturn (m^e mod n)^d mod n', ['prime-numbers'],
    'Raw RSA is deterministic and unsuitable for real encryption. RSA-OAEP adds encoding with randomness. Modular exponentiation uses logarithmically many multiplications in the exponent.',
    'Which key does the recipient keep private?', 'The key that recovers the message, containing the private exponent d.'),
  'diffie-hellman': guide(
    'Two people mix private choices into public starting values. Combining the exchanged results in the right order gives both the same secret.',
    ['Prime', 'Modulus', 'Shared secret'], 'Generate both public values, exchange them, and compare Alice’s and Bob’s independently computed results.',
    'A = gᵃ mod p, B = gᵇ mod p, and Bᵃ ≡ Aᵇ mod p.', 'With p = 23, g = 5, a = 6 and b = 15, A = 8 and B = 19. Both derive 2.',
    'publish g^localSecret mod p\nreceive a valid peer value\ncompute peerValue^localSecret mod p', ['prime-numbers'],
    'Key agreement alone does not authenticate the other party. Real protocols bind the exchange to a trusted identity.',
    'Do Alice and Bob send their private numbers?', 'No. They send only their public values.'),
  ecc: guide(
    'A line through two points gives a rule for finding a third point. Repeating this rule builds an arithmetic of points.',
    ['Finite field', 'Remainder'], 'Add the default points in the real view. Switch to Prime field and try adding a point to its reflection.',
    'For slope λ, x(R) = λ² − x(P) − x(Q) and y(R) = λ(x(P) − x(R)) − y(P).', 'On y² = x³ − x + 1, the line through (−1,1) and (0,1) is horizontal. Reflecting the third crossing gives (1,−1).',
    'handle infinity and vertical lines\ncompute the secant or tangent slope\nfind the third intersection, then reflect', ['prime-numbers'],
    'Real curves give intuition. Cryptography uses finite groups. Double-and-add takes a logarithmic number of group operations in the scalar.',
    'What point acts like zero?', 'The point at infinity. Adding it leaves the other point as it was.'),
  ecdh: guide(
    'Both people start from the same point and each adds it to itself a private number of times. Public points help both arrive at a shared point.',
    ['Public key', 'Private key', 'Shared secret'], 'Generate public points, exchange them, and compare the two private results before trying the browser P-256 demonstration.',
    'With generator G, A = aG, B = bG, and aB = bA = (ab)G.', 'On the demo curve, a = 5 and b = 7 yield A = (9,16), B = (0,6), and shared point (10,11).',
    'publish scalarMultiply(private, G)\ncompute scalarMultiply(private, peerPoint)', ['ecc', 'diffie-hellman'],
    'Standard P-256 uses approved parameters. The raw shared value needs a suitable key derivation function and authenticated protocol.',
    'What travels between the participants?', 'Public points. Each private scalar stays with its owner.'),
  elgamal: guide(
    'A public key lets anyone prepare a different seal for the same number. The owner can remove that seal using the private key.',
    ['Public key', 'Private key', 'Ciphertext'], 'Load the example. Compare the two ciphertext values with the recovered message, then change the one-time exponent and run it again.',
    'y = gˣ mod p, c₁ = gᵏ mod p, c₂ = m · yᵏ mod p. Recover m by multiplying c₂ by (c₁ˣ)⁻¹.',
    'With p = 23, g = 2, x = 6, k = 3 and m = 8, the public value is 18 and the ciphertext pair is (8, 12). The shared mask is 13.',
    'derive the public key from the private exponent\nchoose a fresh one-time exponent\nsend the public share and masked message\nrecover with the inverse of the shared mask', ['prime-numbers', 'diffie-hellman'],
    'The teaching group is small and the worked nonce is public. Textbook ElGamal is malleable. A real system needs vetted parameters, authenticated encryption, and proper message encoding.',
    'What changes when the one-time exponent changes?', 'The public share and shared mask change. A valid decryption still recovers the same message.'),
  rabin: guide(
    'Imagine a lock that returns several possible originals when opened. The receiver needs an additional rule to identify the intended one.',
    ['Prime', 'Modulus', 'Ciphertext'], 'Load the example and compare the candidate roots. Square each one modulo 77 to see why they all fit.',
    'c = m² mod n. Find roots modulo p and q, then combine each sign choice with the Chinese remainder theorem.',
    'With p = 7, q = 11 and m = 20, the ciphertext is 15 modulo 77. Its four roots are 13, 20, 57, and 64.',
    'square the message modulo p × q\nfind the two signed roots modulo each prime\ncombine each pair by CRT and remove duplicates', ['prime-numbers', 'rsa'],
    'Raw Rabin gives a deterministic square. The private factors recover root candidates. A separate encoding or disambiguation rule is needed to recover the intended message.',
    'Can the receiver identify the original from the four roots alone?', 'No. All four square to the same ciphertext. An agreed encoding can help distinguish them.'),
  'image-encryption': guide(
    'A digital image contains many repeated patches. If encryption treats identical patches independently, the encoded image can preserve a recognizable outline.',
    ['Byte', 'Block', 'Ciphertext', 'Nonce', 'Tag'], 'Load the bundled image and compare the plaintext and ECB outline. Switch the second ciphertext view to GCM and inspect its authentication tag.',
    'ECB encrypts each 16-byte block separately. CBC combines each block with the prior ciphertext, while CTR and GCM use counter-driven keystreams.',
    'Two identical plaintext blocks produce identical ECB ciphertext under the same key. With CBC, different incoming chaining blocks usually make their outputs different.',
    'decode the image into a bounded byte grid\nencrypt the same grid in both modes\nrender ciphertext bytes as pixels\nshow any authentication tag separately', ['aes', 'block-modes'],
    'The images visualise raw ciphertext as pixels. Visual noise alone says nothing about authentication, nonce discipline, or resistance to other threats.',
    'Why can ECB preserve an outline?', 'Identical blocks encrypt to identical blocks under the same key, preserving where repetitions occur.'),
  hashing: guide(
    'A hash works like a fingerprint for a message. A small edit can make the fingerprint look very different.',
    ['Byte', 'Digest'], 'Load the one-bit example. Compare the input distance with the number of changed digest bits.',
    'Hamming distance = number of positions where A XOR B equals 1.', 'The strings 1010 and 1111 differ at two of four positions, a distance of 2 or 50%.',
    'encode both messages as bytes\nhash each byte sequence\ncount differing positions', [],
    'A hash alone cannot tell you who wrote a message. Use a trusted reference, a MAC, or a signature depending on the goal.',
    'Must changing one input bit change exactly half the digest?', 'No. Roughly half is an expectation across varied inputs.'),
  hmac: guide(
    'Think of a shared seal. Either holder can attach a seal that the other can check.',
    ['Tag', 'Shared secret', 'Digest'], 'Generate a key, compute a tag and verify it. Change just the received message and verify again.',
    'HMAC = H((K₀ XOR opad) ‖ H((K₀ XOR ipad) ‖ message)).', 'RFC 4231 uses twenty copies of byte 0x0b with “Hi There” and obtains a 32-byte SHA-256 tag beginning b0344c61.',
    'compute the tag with a standard HMAC API\nverify the received bytes and tag with the same key', ['hashing'],
    'Either key holder can make tags. A valid tag gives no way to distinguish which holder created it, and it can still verify on a replayed message.',
    'Does an HMAC hide the words in a message?', 'No. HMAC authenticates bytes. Encryption addresses confidentiality.'),
  'digital-signatures': guide(
    'A signer carries a private seal. Anyone holding a trusted public copy of the associated key can check the seal on a document.',
    ['Signature', 'Public key', 'Private key'], 'Generate an ECDSA key pair. Sign the sample, verify it, then edit the received message while keeping the signature.',
    'Verify(publicKey, message, Sign(privateKey, message)) = true for a valid signature.', 'Web Crypto P-256 ECDSA returns two 32-byte integers r and s, producing a 64-byte signature.',
    'generate a key pair\nsign the original bytes with the private key\nverify the received bytes with the public key', ['hashing', 'rsa', 'ecc'],
    'A signature can be evidence. Its value depends on key custody, identity binding and the signing process. RSA-PSS and ECDSA are different signature schemes.',
    'What else is needed to know who signed?', 'A trusted way to link the verification key to the expected signer.'),
  pki: guide(
    'A certificate works like a signed introduction. You decide whether to trust it by following who vouched for whom.',
    ['Certificate', 'Trust anchor', 'Public key'], 'Inspect Evaluate certificate path. Compare the trusted case with hostname mismatch.',
    'The leaf and intermediate signatures must verify, and policy must accept the trust anchor, time, and service identity.', 'On model day 10, a certificate valid through day 8 fails the time check even when the signatures link correctly.',
    'build a path to a trusted anchor\nverify signatures and constraints\ncheck reference identity and applicable revocation policy', ['digital-signatures'],
    'A self-signed root does not establish its own trust. The verifier’s policy supplies the trust anchor.',
    'Can a valid certificate for catalog.example prove the archive.example identity?', 'No. The intended service name must match the certificate identity.'),
  'challenge-response': guide(
    'A verifier asks a fresh question each time. Someone who copied yesterday’s answer should fail today’s check.',
    ['Nonce', 'Authentication', 'Signature'], 'Compare Fresh response with Old response to a new challenge. Inspect the nonce in each.',
    'The MAC or signature binds the context and nonce to the response.', 'A proof bound to N1 does not satisfy a pending challenge for N2.',
    'issue and store a one-use nonce\nverify response for context and nonce\nconsume the challenge after acceptance', ['hmac', 'digital-signatures'],
    'Freshness helps prevent delayed replay. Real-time relaying also requires attention to authenticated context, channel and identity.',
    'Why record whether the challenge was used?', 'So the verifier can reject a second copy of an already accepted response.'),
  kerberos: guide(
    'A central ticket desk gives you a reusable pass for requesting tickets to particular services. The service still decides what you can do.',
    ['Authentication', 'Authorization', 'Shared secret'], 'Compare Authenticated and permitted with Authenticated but denied. Inspect AP-REP and the access decision.',
    'The service checks the ticket, authenticator freshness and prior use before applying policy.', 'A timestamp of 115 is 5 model units away from a clock value of 120, which fits the model’s tolerance.',
    'obtain a ticket-granting ticket\nrequest a service ticket\npresent ticket plus fresh authenticator\napply local access policy', ['challenge-response', 'block-modes'],
    'The KDC holds sensitive credential material. A valid ticket authenticates a principal and grants only the actions allowed by service policy.',
    'Can authentication succeed while authorization fails?', 'Yes. A service may recognise the person and still deny the action.'),
  tls: guide(
    'Before sharing a private conversation, two peers agree on how to protect it and check who is on the other end.',
    ['Certificate', 'Transcript', 'Shared secret'], 'Find ServerHello, CertificateVerify, and both Finished messages. Switch to an untrusted certificate to see where the flow stops.',
    'Finished = HMAC(finishedKey, transcriptHash). Distinct labels derive directional traffic keys.', 'The model binds handshake traffic secrets to ClientHello plus ServerHello. Application traffic secrets use the transcript through Server Finished.',
    'exchange ephemeral public shares\nderive handshake secrets\ncheck certificate, signature and both Finished messages\nprotect records with application keys', ['ecdh', 'pki', 'digital-signatures', 'hmac', 'block-modes'],
    'A protected connection authenticates an endpoint under its trust model. It does not judge the trustworthiness of content that endpoint sends.',
    'Which step proves the server controls the certificate key?', 'CertificateVerify signs the handshake transcript with the certified private key.'),
  'encrypted-computation': guide(
    'A clerk can combine two sealed donations without reading the amounts. The person holding the key opens the combined total.',
    ['Plaintext', 'Ciphertext', 'Homomorphism'], 'Generate keys, encrypt 12 and 19, combine the ciphertexts, and decrypt. Change the inputs to 75 and 7 and try again.',
    'E(a) × E(b) mod n² decrypts to (a + b) mod n.', 'For n = 77, 12 + 19 = 31. In the wraparound example, 75 + 7 = 82 gives 5 modulo 77.',
    'encrypt each value with fresh randomness\nmultiply ciphertexts and reduce modulo n²\ndecrypt and compare with the plaintext sum', ['rsa', 'prime-numbers'],
    'Paillier supplies addition of hidden values and multiplication by a known scalar. Arbitrary multiplication of two hidden values requires a different scheme.',
    'What does the evaluator need to add the values?', 'The two ciphertexts and public modulus. The private key stays with the owner.'),
  'homomorphic-encryption': guide(
    'A recipe can combine hidden ingredients in stages. The owner alone opens the finished result.',
    ['Circuit', 'Homomorphism', 'Ciphertext'], 'Switch from A + B to (A × B) × (A × B), then follow the symbolic steps to the plaintext reference.',
    'Depth(add) = max(leftDepth, rightDepth). Depth(multiply) = 1 + max(leftDepth, rightDepth).', 'With A = 2 and B = 3, the two inner products both yield 6. Their outer product is 36 with a multiplicative depth of 2.',
    'count multiplication depth along each dependency path\ncompute the plaintext reference\ncompare with decryption when a real backend is present', ['encrypted-computation'],
    'Noise depends on the actual scheme and parameters. This walkthrough calculates depth and reference values only. Backend performance and bootstrapping remain research work.',
    'Does a depth of two mean the model performed encryption?', 'No. It measured structure in the circuit and evaluated the reference in plaintext.'),
  'secret-sharing': guide(
    'Several custodians hold pieces of a secret. They must gather enough pieces before a meeting can recover it.',
    ['Share', 'Threshold', 'Finite field'], 'Split 42 with a threshold of three. Pick two shares, then add a third and recover the value.',
    'Use f(0) = secret and evaluate the random polynomial at distinct nonzero x values.', 'For f(x) = 42 + 3x + 5x² mod 257, the first three shares are (1,50), (2,68), and (3,96). Interpolating at zero gives 42.',
    'sample t − 1 fresh coefficients\nmake f(0) the secret and distribute points\ninterpolate f(0) from at least t shares', ['prime-numbers'],
    'The basic scheme preserves secrecy below the threshold with fresh coefficients, and assumes shares are authentic. This exercise evaluates Lagrange interpolation in O(t²) field operations for t selected shares.',
    'How many shares does a 3-of-5 threshold need?', 'Any three genuine shares from the same split.'),
  'post-quantum': guide(
    'A repeating pattern helps picture the structure behind lattice cryptography. A small offset makes an observation imperfect.',
    ['Lattice', 'Encapsulation', 'Shared secret'], 'Move the offset slider. Then follow the encapsulation and decapsulation messages.',
    'A lattice consists of integer combinations i b₁ + j b₂. The illustration adds the error vector e.', 'The point (2,1) plus offset (3,0) gives the observation (5,1).',
    'recipient publishes an encapsulation key\nsender produces shared secret and ciphertext\nrecipient decapsulates with its private key', ['ecdh'],
    'ML-KEM relies on a high-dimensional module-lattice hardness assumption. The two-dimensional diagram and message walkthrough are conceptual.',
    'Which encapsulation output is sent to the recipient?', 'The ciphertext. The sender keeps its copy of the shared secret.'),
  'zero-knowledge': guide(
    'You can check one rule about a hidden picture without seeing the whole picture.',
    ['Commitment'], 'Commit a round with one conflicting edge. Open C–D, then repeat with another edge.',
    'For one bad edge among E and a uniformly random challenge, one round detects it with probability 1/E.', 'With four edges and one conflict, detection is 1/4 in one round. Missing it twice independently has probability (3/4)² = 9/16.',
    'randomly relabel and commit every vertex\nverifier selects a fresh uniform edge\nopen its two endpoints and check they differ', ['challenge-response', 'hashing'],
    'One passing round does not prove the entire graph. Real protocols must provide binding and hiding commitments. This diagram supplies neither cryptographic guarantee.',
    'Why change the labels between rounds?', 'So openings from independent rounds cannot be joined into a consistent map of the hidden coloring.'),
};

export const researchContext: Record<string, string> = {
  'prime-numbers': 'Euclid’s algorithm is an ancient way to find a greatest common divisor. Successive remainders shrink quickly, unlike trial division for factorisation. Its extended form is used to find modular inverses when building RSA keys.',
  caesar: 'Classical substitution changes letters, while transposition rearranges positions. Both preserve patterns modern block ciphers are designed to hide. Use them to study historical methods or puzzles.',
  aes: 'NIST standardised Rijndael as AES in 2001. DES had a much smaller effective key size. AES is used with modes such as GCM in secure transport and storage.',
  'block-modes': 'Classic modes such as CBC and CTR provide confidentiality under the right conditions. GCM also authenticates records and is used in TLS. CBC encryption depends on the previous ciphertext block, whereas CTR permits independently processing distinct counters.',
  rsa: 'RSA was introduced in the 1970s. RSA-OAEP encrypts short inputs, typically key material, while RSA-PSS signs. Modern TLS 1.3 uses ephemeral key establishment in place of RSA key transport.',
  'diffie-hellman': 'Diffie and Hellman published public key agreement in 1976. Finite-field Diffie–Hellman uses modular powers, while ECDH uses point multiplication. TLS 1.3 defines groups from both families.',
  ecc: 'Elliptic curve groups were proposed for cryptography in the 1980s. Compared with traditional finite-field systems, well-chosen curves can meet comparable classical security targets with smaller public keys. The same group arithmetic supports ECDH and ECDSA.',
  ecdh: 'Ephemeral ECDH is widely used in secure transport. Its public shares are curve points, unlike the modular powers in finite-field Diffie–Hellman. Fresh ephemeral keys can help protect old sessions if a long-term signing key is later exposed.',
  elgamal: 'ElGamal’s 1985 construction applies a Diffie–Hellman-style exchange to encryption. Unlike textbook RSA encryption, it uses fresh randomness per message and produces a pair of group values.',
  rabin: 'Rabin’s construction dates to 1979. Finding square roots for a suitable composite connects to factoring. RSA’s valid encryption exponent instead defines a permutation on the message space.',
  'image-encryption': 'The familiar ECB image demonstration makes repeated-block leakage visible. Modern image storage and transfer should use authenticated encryption with protocol-managed keys and nonces.',
  hashing: 'SHA-256 belongs to the SHA-2 family standardised by NIST. Unlike SHA-1, SHA-256 has no known practical collision attack. Software release digests can check integrity when obtained through an authenticated source.',
  hmac: 'HMAC was standardised in the 1990s and is still used for protocol and API authentication. In contrast with a public-key signature, a verifier here must also possess the shared secret.',
  'digital-signatures': 'RSA-PSS uses an RSA key and a random salt. ECDSA uses a curve and per-signature scalar, and has compact signatures. Signature schemes are used for software updates, document signing, and handshake authentication.',
  pki: 'X.509 certificate hierarchies underpin most HTTPS deployments. Other trust models, such as a pinned public key, distribute trust differently. How relying parties process stale or unavailable revocation information is a policy choice.',
  'challenge-response': 'Challenge-response systems are used to test credential possession without simply sending a reusable password. A public-key verifier can store the public key, whereas an HMAC verifier needs secret verification material.',
  kerberos: 'Kerberos grew out of MIT Project Athena in the 1980s and remains common in enterprise single sign-on. Its ticket model uses a central trusted service, unlike a public certificate hierarchy with distributed trust anchors.',
  tls: 'TLS 1.3 was standardised in 2018. It protects web and other application traffic, removes older TLS 1.2 choices such as RSA key transport, and encrypts most handshake messages after ServerHello.',
  'encrypted-computation': 'Paillier’s 1999 construction is useful for totals, for example combining encrypted votes in protocols that separately check ballot validity. Circuits that multiply two private inputs require a richer scheme.',
  'homomorphic-encryption': 'Modern FHE research followed the first general feasibility results in 2009. Exact integer schemes and approximate schemes serve different workloads. Lower-cost bootstrapping and efficient encrypted inference remain active engineering and research problems.',
  'secret-sharing': 'Shamir proposed polynomial sharing in 1979. It can help distribute authority for key recovery. Unlike simply dividing a message into chunks, fewer than the threshold of genuine shares do not reveal any part of the value.',
  'post-quantum': 'NIST published ML-KEM in 2024. It addresses a different set of assumptions from ECDH. Deployment work includes hybrid key establishment, interoperable implementations, and resistance to side-channel leakage.',
  'zero-knowledge': 'The graph-coloring protocol illustrates a classic interactive construction. Modern proof systems can support privately proving properties of credentials or computations, with different assumptions and costs for proof size and verification.',
};
