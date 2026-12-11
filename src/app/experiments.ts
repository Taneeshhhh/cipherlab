import type { ComponentType } from 'react';
import type { LearningContent } from '../features/learning/content';
import { rsaNotes } from '../features/learning/rsaNotes';

export const categories = {
  foundations: 'Mathematical foundations',
  classical: 'Classical cryptography',
  symmetric: 'Symmetric cryptography',
  asymmetric: 'Asymmetric cryptography',
  'key-exchange': 'Key exchange',
  integrity: 'Integrity and authenticity',
  identity: 'Identity and trust',
  communication: 'Secure communication',
  advanced: 'Advanced cryptography',
  privacy: 'Privacy-preserving computing',
} as const;

export type CategoryId = keyof typeof categories;
export const categoryIds = Object.keys(categories) as CategoryId[];

type LabStatus =
  | { status: 'planned' | 'engine-ready'; load?: never }
  | { status: 'available'; load: () => Promise<{ default: ComponentType }> };

type ExperimentDefinition = {
  id: string;
  title: string;
  category: CategoryId;
  release: 1 | 2 | 3 | 4 | 'future';
  difficulty: 'Introductory' | 'Intermediate' | 'Advanced';
  prerequisites: readonly string[];
  related: readonly string[];
  mode: 'computation' | 'simulation' | 'mixed';
  summary: string;
  limitations: string;
  notation?: string;
  learning?: LearningContent;
} & LabStatus;

export type Experiment = ExperimentDefinition & { href: `#/${string}` };

const definitions: readonly ExperimentDefinition[] = [
  {
    id: 'rsa', title: 'RSA', category: 'asymmetric', release: 1, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/rsa/RsaLab'), mode: 'computation', notation: 'mᵉ mod n',
    learning: rsaNotes,
    summary: 'Build a key from two primes, then encrypt and recover a number.',
    limitations: 'Textbook RSA uses small primes and raw, deterministic operations. Production encryption requires a standard scheme such as RSA-OAEP.',
    prerequisites: ['Prime numbers', 'Modular inverses', 'Modular exponentiation'], related: ['prime-numbers', 'diffie-hellman', 'digital-signatures'],
  },
  {
    id: 'diffie-hellman', title: 'Diffie–Hellman', category: 'key-exchange', release: 1, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/diffie-hellman/DiffieHellmanLab'), mode: 'mixed', notation: 'gᵃᵇ mod p',
    summary: 'See how two people arrive at the same secret over a public channel.',
    limitations: 'The arithmetic uses small teaching groups and the exchange is local. Unauthenticated Diffie–Hellman provides no peer identity.',
    prerequisites: ['Prime numbers', 'Modular exponentiation'], related: ['prime-numbers', 'ecdh', 'tls'],
  },
  {
    id: 'hashing', title: 'SHA-256', category: 'integrity', release: 1, difficulty: 'Introductory',
    status: 'available', load: () => import('../features/hashing/HashingLab'), mode: 'computation', notation: 'H(m)',
    summary: 'Change one bit of a message and measure how its digest changes.',
    limitations: 'Uses browser Web Crypto in a secure context. A digest alone provides no proof of who sent a message.',
    prerequisites: ['Bytes and binary'], related: ['hmac', 'digital-signatures'],
  },
  {
    id: 'aes', title: 'AES', category: 'symmetric', release: 1, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/symmetric/AesLab'), mode: 'computation',
    summary: 'Trace AES-128 round transformations, individual state bytes, and key expansion.',
    limitations: 'Round traces are educational. Production-style encryption belongs in an established API with an appropriate mode.',
    prerequisites: ['Bytes and binary', 'Finite fields'], related: ['prime-numbers', 'block-modes'],
  },
  {
    id: 'ecc', title: 'Elliptic curve cryptography', category: 'asymmetric', release: 1, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/ecc/EccLab'), mode: 'computation', notation: 'y² = x³ + ax + b',
    summary: 'Connect geometric point addition with scalar multiplication over finite fields.',
    limitations: 'Small curves are for visualisation. Production operations require approved curves and established APIs.',
    prerequisites: ['Modular inverses', 'Finite fields'], related: ['prime-numbers', 'ecdh', 'digital-signatures', 'pki', 'tls'],
  },
  {
    id: 'ecdh', title: 'Elliptic curve Diffie–Hellman', category: 'key-exchange', release: 1, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/ecc/EcdhLab'), mode: 'mixed', notation: 'a(bG) = b(aG)',
    summary: 'Follow two independent scalar multiplications to a shared point, then run a P-256 exchange in your browser.',
    limitations: 'The toy group exposes intermediate values. The Web Crypto demonstration runs locally. Both exchanges illustrate key agreement without peer authentication.',
    prerequisites: ['Elliptic curve point addition', 'Scalar multiplication'], related: ['ecc', 'diffie-hellman', 'digital-signatures', 'pki', 'tls'],
  },
  {
    id: 'elgamal', title: 'ElGamal encryption', category: 'asymmetric', release: 4, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/asymmetric/ElgamalLab'), mode: 'computation',
    summary: 'Explore how an ephemeral scalar randomises public-key encryption.',
    limitations: 'Textbook ElGamal is malleable. Small example groups are for teaching.',
    prerequisites: ['Cyclic groups', 'Diffie–Hellman'], related: ['diffie-hellman', 'ecc'],
  },
  {
    id: 'rabin', title: 'Rabin cryptosystem', category: 'asymmetric', release: 4, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/asymmetric/RabinLab'), mode: 'computation',
    summary: 'Square a message modulo a composite and explore the ambiguity of its square roots.',
    limitations: 'Textbook squaring is deterministic. Recovering the intended message requires disambiguating the roots.',
    prerequisites: ['Prime numbers', 'Chinese remainder theorem'], related: ['prime-numbers', 'rsa'],
  },
  {
    id: 'prime-numbers', title: 'Mathematical foundations', category: 'foundations', release: 2, difficulty: 'Introductory',
    status: 'available', load: () => import('../features/foundations/FoundationsLab'), mode: 'computation',
    summary: 'Explore primes, Euclid, modular clocks and powers, totients, congruences, and prime fields.',
    limitations: 'Prime factorisation and diagrams use bounded educational integers. The congruence exercise uses two coprime moduli.',
    prerequisites: ['Divisibility'], related: ['rsa', 'diffie-hellman', 'ecc', 'caesar'],
  },
  {
    id: 'caesar', title: 'Classical cryptography', category: 'classical', release: 2, difficulty: 'Introductory',
    status: 'available', load: () => import('../features/classical/ClassicalLab'), mode: 'computation',
    summary: 'Trace Caesar, Affine, Vigenère, Playfair, Hill, and rail-fence transformations in both directions.',
    limitations: 'Historical teaching ciphers for A–Z text. Unsuitable for modern security.',
    prerequisites: ['Remainders'], related: ['prime-numbers'],
  },
  {
    id: 'block-modes', title: 'Block cipher modes', category: 'symmetric', release: 2, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/symmetric/ModeLab'), mode: 'computation',
    summary: 'Compare ECB, CBC, CTR, and GCM using block dependencies, tag verification, and a pixel-pattern exhibit.',
    limitations: 'ECB and fixed presets are for teaching. Real operations require mode-appropriate IVs or nonces and an authentication policy.',
    prerequisites: ['AES blocks', 'Exclusive OR'], related: ['aes', 'image-encryption'],
  },
  {
    id: 'hmac', title: 'HMAC', category: 'integrity', release: 2, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/integrity/HmacLab'), mode: 'computation',
    summary: 'Generate a shared key, compute an HMAC-SHA-256 tag, and test whether a modified message verifies.',
    limitations: 'This symmetric construction assumes both parties already hold the same key.',
    prerequisites: ['Hash functions', 'Shared secrets'], related: ['hashing', 'digital-signatures'],
  },
  {
    id: 'digital-signatures', title: 'Digital signatures', category: 'integrity', release: 2, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/integrity/SignaturesLab'), mode: 'computation',
    summary: 'Sign and verify with RSA-PSS or ECDSA, then edit the received message and compare the verdict.',
    limitations: 'A valid signature binds the message to a signing key. Identity also needs a trusted key binding.',
    prerequisites: ['Hash functions', 'Public and private keys'], related: ['hashing', 'rsa', 'ecc', 'pki'],
  },
  {
    id: 'pki', title: 'Public key infrastructure', category: 'identity', release: 3, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/protocols/PkiLab'), mode: 'simulation',
    summary: 'Examine X.509 certificates, trust anchors, and certificate chain decisions.',
    limitations: 'A local model uses synthetic certificates and a fictional trust store.',
    prerequisites: ['Digital signatures', 'Public keys'], related: ['digital-signatures', 'tls'],
  },
  {
    id: 'challenge-response', title: 'Challenge-response authentication', category: 'identity', release: 3, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/protocols/ChallengeLab'), mode: 'simulation',
    summary: 'See how a fresh challenge binds a response to an authentication attempt.',
    limitations: 'The participants and credentials are synthetic and isolated within the lab.',
    prerequisites: ['Nonces', 'Message authentication'], related: ['hmac', 'digital-signatures', 'kerberos'],
  },
  {
    id: 'kerberos', title: 'Kerberos', category: 'identity', release: 3, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/protocols/KerberosLab'), mode: 'simulation',
    summary: 'Follow a ticket from initial authentication through service access.',
    limitations: 'The simulation uses a fictional realm, local actors, and synthetic tickets.',
    prerequisites: ['Symmetric keys', 'Challenge-response authentication'], related: ['challenge-response', 'block-modes', 'pki'],
  },
  {
    id: 'tls', title: 'TLS 1.3 handshake', category: 'communication', release: 3, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/protocols/TlsLab'), mode: 'simulation',
    summary: 'Trace how a handshake combines key establishment, authentication, and transcript verification.',
    limitations: 'This protocol model runs locally with synthetic endpoints and keys.',
    prerequisites: ['Key exchange', 'Digital signatures', 'Certificate chains'], related: ['ecdh', 'pki', 'digital-signatures', 'hashing', 'block-modes'],
  },
  {
    id: 'homomorphic-encryption', title: 'Fully homomorphic encryption', category: 'advanced', release: 4, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/advanced/FheLab'), mode: 'simulation',
    summary: 'Rehearse an encrypted circuit and compare multiplication depth across recipes.',
    limitations: 'Conceptual circuit model. It evaluates a plaintext reference and generates no ciphertext.',
    prerequisites: ['Modular arithmetic', 'Public-key encryption'], related: ['encrypted-computation', 'rsa'],
  },
  {
    id: 'secret-sharing', title: 'Shamir’s secret sharing', category: 'advanced', release: 4, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/advanced/ShamirLab'), mode: 'computation',
    summary: 'Deal five finite-field shares and choose which custodians reconstruct the secret.',
    limitations: 'Small educational field. Shares are visible and reconstruction assumes authentic inputs.',
    prerequisites: ['Finite fields', 'Modular inverses'], related: ['prime-numbers', 'encrypted-computation'],
  },
  {
    id: 'post-quantum', title: 'Post-quantum key establishment', category: 'advanced', release: 4, difficulty: 'Introductory',
    status: 'available', load: () => import('../features/advanced/PqLab'), mode: 'simulation',
    summary: 'Move an observation on a toy lattice and trace a modern key encapsulation exchange.',
    limitations: 'The lattice is two-dimensional and the KEM sequence produces no cryptographic keys or ciphertext.',
    prerequisites: ['Public and private keys'], related: ['prime-numbers', 'ecdh', 'tls'],
  },
  {
    id: 'zero-knowledge', title: 'Zero-knowledge proofs', category: 'advanced', release: 4, difficulty: 'Introductory',
    status: 'available', load: () => import('../features/advanced/ZkLab'), mode: 'simulation',
    summary: 'Challenge one edge of a hidden coloring and inspect the revealed endpoints.',
    limitations: 'A conceptual graph-coloring round uses symbolic commitments.',
    prerequisites: ['Graphs', 'Randomness'], related: ['challenge-response', 'hashing'],
  },
  {
    id: 'image-encryption', title: 'Image encryption comparisons', category: 'symmetric', release: 4, difficulty: 'Intermediate',
    status: 'available', load: () => import('../features/symmetric/ImageEncryptionLab'), mode: 'computation',
    summary: 'Compare how block encryption modes affect structure in an image.',
    limitations: 'Use synthetic or locally selected images. Visual appearance alone provides no security guarantee.',
    prerequisites: ['Image bytes', 'Block cipher modes'], related: ['aes', 'block-modes'],
  },
  {
    id: 'encrypted-computation', title: 'Computation on encrypted data', category: 'privacy', release: 4, difficulty: 'Advanced',
    status: 'available', load: () => import('../features/advanced/PaillierLab'), mode: 'computation',
    summary: 'Encrypt two numbers, sum their Paillier ciphertexts, and compare the decrypted total with a plaintext reference.',
    limitations: 'Actual ciphertext arithmetic with small educational keys. The example supports private addition.',
    prerequisites: ['Modular arithmetic', 'Public and private keys'], related: ['homomorphic-encryption', 'prime-numbers', 'rsa', 'secret-sharing'],
  },
];

export const experiments: readonly Experiment[] = definitions.map((experiment) => ({
  ...experiment,
  href: `#/${experiment.id}`,
}));

export const availableExperimentGroups = categoryIds.map((id) => ({
  id,
  title: categories[id],
  labs: experiments.filter((experiment) => experiment.category === id && experiment.status === 'available'),
})).filter(({ labs }) => labs.length > 0);

export const statusLabels = {
  planned: 'Planned',
  'engine-ready': 'In development',
  available: 'Available',
} as const;

export const modeLabels = {
  computation: 'Local computation',
  simulation: 'Local simulation',
  mixed: 'Computation and simulation',
} as const;

export function categoryHref(category: CategoryId) {
  return `#/experiments/${category}`;
}
