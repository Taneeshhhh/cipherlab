# CipherLab

An interactive atlas of cryptography, digital trust, and computation on encrypted data. CipherLab turns textbook equations into experiments whose inputs, intermediate steps, and outputs you can inspect. Start with the beginner learning path or use the experiment index to explore a specific algorithm.

![CipherLab landing page in dark mode with the interactive modular residue dial](docs/screenshots/cipherlab-landing.png)

## Inside the labs

| AES-128 round explorer | TLS 1.3 simulation | SHA-256 on mobile |
| --- | --- | --- |
| ![AES state matrices and round controls in dark mode](docs/screenshots/aes-round.png) | ![TLS message sequence and inspector on a tablet in light mode](docs/screenshots/tls-sequence.png) | ![SHA-256 comparison grid and Hamming distance on a phone in light mode](docs/screenshots/sha256-mobile.png) |

These screenshots were captured in Edge from the local production build.

## Implemented laboratories

CipherLab ships 23 labs in three formats. **Computation** evaluates an algorithm locally. **Simulation** uses synthetic events or symbolic values to teach a concept. **Mixed** combines calculation and simulation in one lab.

| Area | Published experiments | Format |
| --- | --- | --- |
| Mathematical foundations | Primality, factorisation, Euclidean traces, modular arithmetic, inverses, powers, multiplication circles, totients, CRT, and prime fields | Computation |
| Classical cryptography | Caesar, Affine, Vigenère, Playfair, Hill, and rail-fence transposition | Computation |
| Symmetric cryptography | AES-128 rounds and key expansion, ECB/CBC/CTR/GCM, and image encryption comparisons | Computation |
| Asymmetric cryptography | Textbook RSA, elliptic curve arithmetic, ElGamal, and Rabin | Computation |
| Key exchange | Finite-field Diffie–Hellman and elliptic curve Diffie–Hellman, including an additional Web Crypto P-256 example in ECDH | Mixed |
| Integrity and authenticity | SHA-256 avalanche analysis, HMAC-SHA-256, and RSA-PSS/ECDSA signatures | Computation |
| Identity and trust | Challenge–response, certificate paths and hostname verification, and Kerberos | Simulation |
| Secure communication | Certificate-authenticated TLS 1.3 handshake and key-schedule walkthrough | Simulation |
| Advanced cryptography | Shamir’s secret sharing. Separate conceptual labs cover FHE circuits, post-quantum key establishment, and zero-knowledge proofs. | Computation and simulation in separate labs |
| Privacy-preserving computing | Paillier ciphertext addition and recovery | Computation |

The [experiment registry](src/app/experiments.ts) is the source for routes, availability, learning prerequisites, and cross-links. The [roadmap](PLAN.md) lists future work.

## Learn at three levels

1. **Intuition** opens with the problem the algorithm addresses, a short analogy, basic terminology, and a guided action.
2. **Mathematics** links the workbench results to formulas, worked examples, pseudocode, and prerequisite labs.
3. **Research** records security assumptions, practical limitations, historical context, and primary references.

The beginner path links ten lessons from protecting information to encrypted computation. Study notes use native disclosures and offer knowledge checks. Search in the experiment index or glossary. Theme preference and learning progress are saved locally. Lab inputs and keys stay in browser memory.

## Technology and architecture

React and TypeScript handle the interface, Vite builds the static site, and Tailwind CSS integrates with the project’s hand-authored styles. Motion handles selected transitions. Canvas, SVG, and CSS draw the scientific figures. Web Crypto supplies browser cryptographic operations. Vitest covers the engines and registry, and Playwright exercises the site in Edge.

```mermaid
flowchart LR
    URL["Fragment route"] --> Registry["Experiment registry and lazy loader"]
    Registry --> Lab["React lab workbench"]
    Lab --> Math["Pure mathematical engines"]
    Lab --> Crypto["Web Crypto adapters"]
    Lab --> Sim["Local protocol models"]
    Math --> Trace["Results and typed traces"]
    Crypto --> Trace
    Sim --> Steps["Synthetic sequence steps"]
    Trace --> Figures["Figures, step controls, and result readouts"]
    Steps --> Figures
    Registry --> Notes["Study notes and related experiments"]
```

### Mathematical engines

[`src/crypto/`](src/crypto) holds TypeScript routines for number theory, finite fields, elliptic curves, classical ciphers, AES traces, and educational cryptosystems. BigInt keeps modular arithmetic exact. Traces expose the intermediate values needed by the workbench, such as Euclidean quotients and remainders, modular power steps, and AES state matrices. Vitest checks known vectors, invalid inputs, and boundary cases. Browser adapters in the same directory handle operations such as digesting bytes, signing text, and deriving ECDH bits.

### Protocol simulations

[`src/protocols/`](src/protocols) defines actors, scenarios, and structured message steps. Each step contains a sender, receiver, explanation, inspectable fields, and an optional decision. The shared [sequence player](src/features/protocols/SequencePlayer.tsx) renders those steps and controls playback. TLS, Kerberos, certificate, and challenge–response lessons use fictional participants and symbolic credentials. They exchange diagram events inside the browser and show consequences such as an untrusted certificate or a stale response.

### Animation and visualisation

The landing Canvas animates a decorative scaffold derived from the modular orbit. The SVG dial independently renders the computed residue and shares that result with the equation readout. Lab figures use engine results or explicitly labelled simulation steps. CSS and Motion support the opening, figure transitions, and changes in state. Offscreen playback suspends where applicable, and reduced motion keeps the calculations and manual controls available with reduced visual effects. The [design system](DESIGN.md) documents typography, palettes, and interaction conventions.

## Cryptographic scope and limitations

| Implementation | What the lab demonstrates and where its scope ends |
| --- | --- |
| Browser Web Crypto | SHA-256 digests, HMAC-SHA-256, RSA-PSS with SHA-256, P-256 ECDSA and ECDH, and supported AES modes. The labs use exercise-local keys. Real systems also need appropriate key lifecycle, authentication, and protocol choices. |
| Teaching engines | Textbook RSA, small elliptic curves and Diffie–Hellman groups, ElGamal, Rabin, Shamir, and Paillier reveal their arithmetic and use small parameters. The Diffie–Hellman walkthrough illustrates agreement on a shared secret without establishing peer identity. AES rounds expose internal state, and ECB reveals repeated-block patterns. Classical ciphers are historical exercises. |
| Protocol and concept models | Identity and transport scenarios use synthetic credentials. Key encapsulation, proof steps, and protocol traffic are represented by symbolic events. |

Opening a lab runs a local exercise in a browser. Use synthetic examples for teaching and keep production keys and sensitive data out of the workbenches. Standard browser cryptography requires HTTPS or a trustworthy localhost origin.

### Homomorphic encryption status

The **Paillier** workbench performs real addition on ciphertexts under small educational keys and compares the decrypted sum with the plaintext result modulo the teaching modulus. This is partial homomorphism.

The **FHE** workbench is a conceptual rehearsal. It models addition and multiplication gates, counts multiplicative depth, and evaluates the reference answer in plaintext. Library-backed FHE, Wasm integration, ciphertext evaluation, and bootstrapping remain research work. See the [integration research plan](PLAN.md) for proposed library evaluation and feasibility checks.

## Local setup

Use Node.js 24.x. The release was verified with Node.js 24.19 and npm 11.17. Use Microsoft Edge for the existing Playwright configuration.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). In Windows PowerShell, use `npm.cmd` if the shell blocks the npm script shim.

## Testing

```sh
npm run typecheck
npm run test:unit -- --pool=threads
npm run test:e2e
```

The browser suite starts its own local server. For release verification in PowerShell, run the same suite against the built files.

```powershell
npm.cmd run build
$env:CIPHERLAB_TEST_PRODUCTION = '1'
npm.cmd run test:e2e
Remove-Item Env:CIPHERLAB_TEST_PRODUCTION
```

In a POSIX shell, use `CIPHERLAB_TEST_PRODUCTION=1 npm run test:e2e` after building. The Phase 9 release record reports 107 unit tests and 40 production Playwright tests passing. See [PLAN.md](PLAN.md#phase-9-production-verification) for the tested coverage and remaining limits.

## Deployment

1. Run `npm ci` and `npm run build:deploy`. The deployment build includes the [project licence](LICENSE) and the [third-party notices](public/third-party-notices.txt).
2. Publish the contents of `dist/` to a static HTTPS host. Serve assets, fonts, and notices alongside `index.html`. Route identifiers use fragments, so the host serves the same page for every experiment link.
3. On the deployed host, open and refresh `/#/rsa`, run a SHA-256 example to confirm Web Crypto is available, and open `/third-party-notices.txt`. [Vite static deployment guide](https://vite.dev/guide/static-deploy.html)

For the GitHub import and Vercel settings, see the [Vercel deployment guide](DEPLOYMENT.md).

To preview the build locally, run `npm run preview -- --host 127.0.0.1 --port 4173` and open [http://127.0.0.1:4173](http://127.0.0.1:4173).

## Future research

- Evaluate browser-compatible FHE libraries for correctness, licence terms, bundle size, memory use, and runtime on a reference device. Start with a bounded integer workload before exploring encrypted vector operations or private inference.
- Explore hybrid key establishment, secure computation, and privacy-preserving machine learning as separate teaching experiments.
- Expand mathematical foundations and protocol lessons where a new interactive exercise adds educational value. See the [release roadmap](PLAN.md).

## Technical references

Each lab includes references under **Study notes → Research**. The following are starting points for the exercises and protocol models.

- AES and authenticated modes. [NIST FIPS 197](https://csrc.nist.gov/pubs/fips/197/final) · [SP 800-38A](https://csrc.nist.gov/pubs/sp/800/38/a/final) · [SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- SHA-256, signatures, and browser primitives. [NIST FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final) · [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017.html) · [W3C Web Cryptography](https://www.w3.org/TR/webcrypto-2/)
- TLS, certificate paths, service identity, and Kerberos. [RFC 9846](https://www.rfc-editor.org/rfc/rfc9846.html) · [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280.html) · [RFC 9525](https://www.rfc-editor.org/rfc/rfc9525.html) · [RFC 4120](https://www.rfc-editor.org/rfc/rfc4120.html)
- Secret sharing, partially homomorphic encryption, and post-quantum key encapsulation. [Shamir, *How to Share a Secret*](https://dspace.mit.edu/entities/publication/91c51bfc-5678-409c-80c5-44ce8fcdbadf) · [Paillier, *Public-Key Cryptosystems Based on Composite Degree Residuosity Classes*](https://www.cs.tau.ac.il/~fiat/crypt07/papers/Pai99pai.pdf) · [NIST FIPS 203](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.203.pdf)

## Licence and attribution

CipherLab uses the [ISC licence](LICENSE). The runtime, fonts, and build and test tools retain their own licence terms.

| Components | Licence |
| --- | --- |
| React, React DOM, Scheduler, Motion and its runtime packages, Tailwind CSS | MIT |
| Source Sans 3, IBM Plex Mono, Instrument Serif via Fontsource | SIL Open Font License 1.1 |
| Vite, its React plugin, the Tailwind Vite plugin, Vitest, and the TypeScript declaration packages | MIT |
| TypeScript and Playwright Test | Apache-2.0 |

Full runtime and font notices are in [`third-party-notices.txt`](public/third-party-notices.txt). See [`package-lock.json`](package-lock.json) for pinned versions and available licence metadata for build and test dependencies. When changing a bundled dependency or font, refresh the notice from the installed package licence.

[Contributor guide](AGENTS.md) · [Design system](DESIGN.md) · [Project and verification history](PLAN.md)
