# CipherLab implementation plan

**Status:** The 23-lab release has passed local Vercel deployment preflight. GitHub publication, account linking, and live HTTPS verification await owner approval or a deployment URL.

## Repository and environment

- `main` started clean at `fa34949` with an npm manifest and lockfile, Playwright configuration targeting Microsoft Edge, and a screenshot script fixed at 1440 × 900. Phase 2 added React, Vite, strict TypeScript, Tailwind, Motion, and Vitest. The existing Playwright configuration and screenshot script are intact.
- Verified Node.js `24.19.0`, npm `11.17.0`, Git `2.56.0`, and installed `@playwright/test` `1.65.2`. Edge and Chrome are installed.
- The Phase 1 toolchain check launched Edge `158.0.4370.61` and read a heading from an in-memory page. The Windows process sandbox initially returned `spawn EPERM`, and the approved retry succeeded.

## Phase 2 handoff

- Start locally with `npm ci` and `npm run dev`. The landing page uses local fonts, responsive navigation, and a computed modular residue dial with a keyboard-operable exponent slider, step buttons, and reduced-motion support.
- The three experiment routes show introduction pages with their development status. Add the feature page loaders in Phase 3 when the lab modules exist. The dial uses semantic HTML for its short equation and native controls. Add KaTeX and source shadcn/ui components when a lab needs them.
- A frontend subagent implemented and refined `src/features/landing/`. The main agent owned the shell, number theory, test harness, Playwright runs, screenshot review, and integration.
- `npm run build` and `npm run typecheck` passed. `npm run test:unit -- --pool=threads` passed 3 mathematical tests using threads because the Windows sandbox denied a Vitest process fork. `npm run test:e2e -- --reporter=line` passed 3 tests in Edge with the original Playwright configuration, covering keyboard stepping, the computed result, navigation/focus, and reflow down to 320 px.
- Inspected production-preview screenshots at 1440 × 900, 768 × 1024, and 390 × 844 and a capture after stepping the dial. The refinement pass balanced the desktop headline and moved the mobile controls fully into the initial 390 × 844 viewport. The final production preview reported no browser errors or failed requests in these captures.

## Phase 2.5 creative direction

- The landing page now follows a near-black opening, an oversized editorial headline alongside the live dial, a petrol worked-example section, and an asymmetrical experiment index. [DESIGN.md](DESIGN.md) defines the palette, typography, figure conventions, and how the laboratories should inherit them.
- The Canvas introduction converges into a modular formation over 2.55 seconds of playback. Canvas motion is decorative, can be paused, and suspends offscreen and in hidden tabs. Reduced motion presents still graphics and equations without a scroll transform. The SVG dial and worked equations derive from the same example as before, with the user controls available during the opening.
- One frontend subagent owned the Canvas component. The main agent owned its integration, shared styles, the worked example, regression checks, and the visual refinement.
- Verified the Vite production build, TypeScript checks, 3 Vitest tests with the threads pool, and 4 Playwright tests in Edge. The new Playwright coverage exercises dial input during the opening, the handoff to ambient movement, pause and resume, offscreen suspension, the scroll-linked equation, and reduced motion. Inspected opening, desktop (1440 × 900), mobile (390 × 844), and scrolled production captures. The refinement improved headline spacing and kept mobile controls in the first screen at full contrast. The final production-preview checks reported no browser errors or failed requests.

## Phase 3a engine handoff

- The cryptography subagent owned the engine and Vitest specs in `src/crypto/`. The main agent reviewed the math and traces, checked the public interfaces, and ran independent verification. The engine uses TypeScript and browser Web Crypto with the existing project dependencies.
- The Phase 4A interfaces import [shared number theory](src/crypto/numberTheory.ts), [RSA](src/crypto/rsa.ts), [Diffie–Hellman](src/crypto/diffieHellman.ts), and [hashing](src/crypto/hashing.ts) directly. Typed engine traces supply the displayed calculations.
- `npm run test:unit -- --pool=threads` passed 46 tests across all four suites. `npm run typecheck` and `npm run build` passed. Independent checks replayed modular-power and Bézout steps, exercised every message residue for modulus 15 and 441 exponent pairs for the worked Diffie–Hellman group, and cross-checked six SHA-256 digests. A Playwright smoke run verified SHA-256 and the bit comparison in Edge's secure context and stepped the existing landing dial.

## Architecture

| Area | Responsibility |
| --- | --- |
| `src/app/` | React shell and typed experiment registry. Stable lab slugs derive fragment routes. The catalog uses `#/experiments` and `#/experiments/<category>`. Keep route fragments limited to catalog identifiers. Lazy loaders belong to available entries only. |
| `src/styles/`, `src/components/ui/` | Tailwind theme and shared CSS, accessible native controls, selectively sourced shadcn/ui primitives, and shared equation and feedback styles. Motion animates deliberate state changes and honors reduced motion. |
| `src/crypto/` | Pure BigInt number theory, validated RSA and Diffie–Hellman computations, and pure digest comparison. Keep async browser crypto adapters at the platform boundary. Return typed results and traces. |
| Protocol models | Add pure, lab-local state transitions with synthetic actors, credentials, and messages when Release 3 needs them. Each model exposes events for the visual sequence. Promote a shared contract once more than one protocol demonstrates the need. |
| `src/features/` | Landing, lazily loaded editorial index, and one folder per lab. Feature pages own inputs, current results, and playback. Visualisations consume the trace or event data plus a selected step. Editing inputs invalidates dependent results. Ignore outdated async responses. |
| `src/features/learning/` | Typed, static educational content and a reusable Study notes view. Lab pages can render notes alongside interactive results. Preset values are inputs owned by the lesson. The lab parses them through its normal validation path. |
| `tests/` | Playwright interaction and responsive checks. Keep Vitest specs with the crypto modules. Reuse the existing screenshot script after adding viewport options. |

Vite produces a static `dist/` bundle. Serve assets from the same origin, including fonts and any eventual Wasm, and keep experiment state in memory. The registry is the source of truth for category, route, difficulty, release, prerequisites, related experiments, status, computation mode, and limitations. It lists the first release and selected later topics. The full roadmap below controls what enters each release. The catalog and each of the three available labs have their own chunks. Mark a lab available only after its loader and end-to-end checks are in place. [Vite static deployment](https://vite.dev/guide/static-deploy)

Phase 3.5 verification passed the production build, type checking, 48 Vitest tests, and 5 Edge Playwright tests. Browser coverage checks the original animated landing and dial, existing lab URLs, category deep links, planned preview status, related links, and back navigation. Desktop and mobile production index screenshots were inspected. Both captures had no console errors or horizontal overflow.

### Learning architecture

| Level | What the learner sees |
| --- | --- |
| Intuition | A plain-language explanation, a useful analogy or visual, and definitions for unfamiliar terms. |
| Mathematics | Equations, example inputs, and, once the lab is available, intermediate values and execution controls driven by the engine's trace. |
| Research | Assumptions, scope and security limitations, and links to standards or other technical references. |

[LearningContent](src/features/learning/content.ts) defines the three levels, with structured notes, terminology, examples, and references. Prerequisites and related experiments come from the registry. The [RSA notes](src/features/learning/rsaNotes.ts) began as the pilot. All three core labs now use this contract. The active catalog has ten categories. Image encryption comparisons remain planned within symmetric cryptography, and the older multimedia-category URL opens the symmetric collection.

Phase 3.5.2 verification passed the production build, type checking, 48 Vitest tests, and 5 Edge Playwright tests. Browser checks cover the RSA study levels and preset, planned previews, the legacy multimedia link, and the animated landing and keyboard regressions. Desktop and mobile production notes were visually inspected. The mobile skip link is clipped until it receives focus.

### Phase 4A lab delivery

- RSA generates an educational key from editable primes and public exponent. The private exponent is derived by extended Euclid. The numerical encryption and decryption views reuse the engine's bit-by-bit powers, with automatic playback, manual steps, reduced-motion support, and two presets.
- Diffie–Hellman derives public values, exchanges them on a simulated channel, then separately derives each participant's shared value when requested. Generator checks, intermediate powers, and a local authentication explanation support the exercise. Private values stay in the participant lanes.
- SHA-256 hashes both editable messages through browser Web Crypto. A 16 × 16 map displays the XOR difference, selected-bit readout, and Hamming distance. Keyboard navigation and a mobile range input select bits. A one-bit example and a match action demonstrate the difference between small input changes and identical inputs.
- All three labs are lazy routes and use the Intuition, Mathematics, and Research notes. Shared layout and form styles preserve the existing tokens, typography, and landing. The cryptographic engine and dependency list stayed intact. The two implementation subagents owned `src/features/rsa/` and `src/features/diffie-hellman/` separately. The main agent integrated the routes, implemented SHA-256, and ran verification.
- Verified the production build, TypeScript, 48 Vitest tests, and 8 Edge Playwright tests. Inspected the active lab views at 1440 × 900, 768 × 1024, and 390 × 844 and checked reflow down to 320 px. Production interactions showed no browser errors, failed requests, or external requests. Also observed RSA automatic trace playback and the Diffie–Hellman transmission animation with motion enabled.

### Phase 4B workbenches

- The Mathematical foundations workbench at `#/prime-numbers` contains nine exercises. Prime exploration shows trial division and factors for 1–10,000. Euclid and extended Euclid expose remainders and Bézout coefficients. The modular clock and multiplication circle draw computed residue links for moduli up to 32. Inverses and powers use the existing number-theory engine. The totient derives from distinct prime factors, CRT combines two coprime moduli, and the prime-field exercise includes division by a nonzero residue.
- The Classical cryptography workbench at `#/caesar` demonstrates Caesar, Affine, Vigenère, Playfair, 2 × 2 Hill, and rail-fence transposition. One control set supports live encryption and decryption, reversible worked inputs, and per-step inspection. Playfair combines I and J and retains X or Q fillers. Hill retains X padding. All six use the A–Z alphabet and omit spaces, accents, and punctuation. Each lesson labels these operations as historical and unsuitable for modern security.
- The workbenches share the step controls and editor layout while keeping algorithm calculations under `src/crypto/`. The registry preserves both existing fragment URLs and marks the workbenches available. Foundational prerequisites link to RSA, Diffie–Hellman, and the planned ECC lab.
- Verified the production build, TypeScript, 61 Vitest tests, and 10 Edge Playwright tests. Inspected both workbenches on desktop and mobile production captures.

### Phase 4C symmetric cryptography

- The AES-128 lab at `#/aes` uses an educational one-block implementation verified against FIPS 197 Appendix C.1. The explorer displays input bytes, column-major state matrices, initial key addition, every round operation, and eleven round keys with the key schedule steps. The last round skips MixColumns. The teaching implementation exposes intermediate values and key material.
- Block cipher modes at `#/block-modes` uses the educational engine for raw ECB and Web Crypto for CBC, CTR, GCM, and tag verification. The inspector shows actual block inputs and outputs, CBC chaining and PKCS#7 padding, CTR increments over the rightmost 32 bits, and GCM's initial counter and authentication tag. The tag check verifies the original and a one-bit-modified tag. Presets use public example inputs. Fresh IV or nonce generation is available for exploration.
- The bundled grayscale padlock illustrates ECB's repeated-block leakage by rendering actual ciphertext bytes as pixels. CBC's image contains only the ciphertext bytes that fit, so the extra padding block is outside the picture. DES and Triple DES appear as historical notes. [FIPS 197](https://csrc.nist.gov/pubs/fips/197/final), [SP 800-38A](https://csrc.nist.gov/pubs/sp/800/38/a/final), and [SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- Verified the production build, TypeScript, 67 Vitest tests, and 12 Edge Playwright tests. Coverage includes published intermediate states and mode vectors, tag verification and rejection, and the image exhibit. Inspected desktop and mobile production captures. Both routes fit the checked viewports and stayed same-origin during the preview interactions.

### Phase 4D elliptic curves and ECDH

- The ECC lab at `#/ecc` plots short Weierstrass curves. The real-number view draws the secant or tangent, marks its third intersection, and shows the reflection. Numeric controls duplicate plot selection. Inputs use integer coefficients and bounded decimal coordinates, with floating-point arithmetic for intuition.
- The prime-field view uses exact BigInt coordinates and shared modular inverses. It validates prime moduli from 5 to 97 and the nonzero discriminant, represents the identity as `null`, and traces addition, reflection, and double-and-add. The discrete-log exercise searches the selected point's small cyclic subgroup. The lesson connects ECDH key agreement, ECDSA signatures, certificate trust, and TLS 1.3. [RFC 6090](https://www.rfc-editor.org/rfc/rfc6090.html)
- The ECDH lab at `#/ecdh` exchanges only public points in an animated local simulation. Alice and Bob derive their shared point independently. A separate Web Crypto exercise generates fresh P-256 pairs and reports whether the raw 256-bit outputs agree, without displaying the keys or shared bytes. A real protocol needs peer authentication and key derivation. [Web Crypto deriveBits](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits) · [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html)
- The independent small-field reference checks all 361 addition pairs and 741 scalar multiplications on the 19-element worked curve. Known examples cover doubling, order, shared-secret derivation, singular curves, invalid points, the identity, and vertical tangents. ElGamal and Rabin have planned catalog entries.
- Verified the production build, TypeScript, 75 Vitest tests, and 14 Edge Playwright tests. Inspected desktop and mobile production screenshots and refined the real curve's axis crossings and the mobile plot labels. Production interactions fit down to 320 px and showed no browser errors or external requests.

### Phase 4E integrity and authenticity

- The SHA-256 workbench compares exact UTF-8 input bytes, reports distinct input and output distances, and displays hex or binary digests. The bit picker copies and inverts one bit of message A for the second hash. The second input remains raw bytes, including when the inversion produces an invalid UTF-8 sequence.
- HMAC uses a fresh, non-exportable 256-bit key and SHA-256. The signature lab uses non-exportable private keys and implements RSA-PSS with RSA-2048, SHA-256 and a 32-byte salt, plus ECDSA with P-256 and SHA-256. Both experiments let the verifier edit the received message while keeping the original tag or signature, then restore it and verify again. The platform handles key generation, signing and verification locally through Web Crypto. [Web Crypto signing API](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/sign)
- The learning notes compare hashing, encryption, tags, and signatures. They cover trusted key bindings, shared key custody, replay, and the limits of non-repudiation. MD5 and SHA-1 are historical notes with known collision weaknesses. SHA-3 remains planned. Native SHA3-256 was unavailable in the Edge check, and the potential browser library was absent from the offline package cache.
- Tests cover RFC 4231 HMAC vectors, signature interoperability with Node's separate verification API, wrong keys, altered messages and proof bytes, empty messages, Unicode and exact byte flips. [RFC 4231](https://www.rfc-editor.org/rfc/rfc4231.html)
- Verified the production build, TypeScript, 81 Vitest tests, and 17 Edge Playwright tests. Inspected desktop and mobile production screenshots and moved the input-bit selector next to its mode control. Preview interactions fit down to 320 px with no browser errors or external requests.

### Phase 4F identity, trust and secure communication

- Pure models under `src/protocols/` produce typed steps for a shared SVG sequence player. The player supports next, previous, play, pause, reset, and three speeds. Each message opens an inspector with its actors, fields, and local decision. Mobile readers can select a step beside the playback controls. Reduced motion keeps arrows static.
- Challenge-response compares HMAC and signature proofs against pending, different, and consumed nonces. PKI traces issuance and checks a symbolic X.509 path, exact DNS SAN, validity, and simulated revocation. Five fixtures isolate trusted, expired, mismatched, untrusted, and revoked outcomes. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html#replay) · [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280.html#section-6) · [RFC 9525](https://www.rfc-editor.org/rfc/rfc9525.html#section-6)
- Kerberos models the AS, TGS, and application exchanges with separate ticket and session-key recipients. The service checks model ticket lifetime, clock skew, and prior use, then applies its access policy separately. TLS follows a full server-authenticated handshake with fresh P-256 ECDHE, transcript-bound HKDF, CertificateVerify, both Finished messages, and AEAD record protection. An untrusted root stops the simulated handshake before application traffic. [RFC 4120](https://www.rfc-editor.org/rfc/rfc4120.html#section-3) · [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html#section-7.1)
- Verified the production build, TypeScript, 91 Vitest tests, and 20 Edge Playwright tests. Inspected desktop and mobile production captures. All four routes fit down to 320 px and stayed same-origin with no browser errors during preview interactions.

### Phase 4G encrypted computation

- `#/encrypted-computation` generates Paillier example keys from small prime pairs, samples fresh randomizers from the units modulo n, and multiplies two actual ciphertexts modulo n². The owner decrypts and compares the result with (A + B) mod n. The diagram separates the data visible to the owner and evaluator. [Paillier’s original paper](https://www.cs.tau.ac.il/~fiat/crypt07/papers/Pai99pai.pdf)
- `#/secret-sharing` deals five Shamir shares over the field modulo 257 and recovers the secret from any threshold-sized subset using Lagrange interpolation. The FHE circuit model counts multiplicative depth and calculates a plaintext reference. The post-quantum lesson separates a two-dimensional lattice analogy from the ML-KEM message sequence. The zero-knowledge lesson reveals only the selected edge in a symbolic coloring round. [Shamir](https://dspace.mit.edu/entities/publication/91c51bfc-5678-409c-80c5-44ce8fcdbadf) · [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [Watrous](https://cs.uwaterloo.ca/~watrous/Papers/ZeroKnowledgeAgainstQuantum.pdf)
- Verified the production build, TypeScript, 95 Vitest tests, and 22 Edge Playwright tests. A repeated-multiplication reference supplied the Paillier fixture. Tests cover all 77 residues in the worked key, homomorphic wraparound, and all qualifying subsets of the five worked Shamir shares. Inspected desktop and mobile production screenshots, with no browser errors or overflow down to 320 px.

### Phase 5 learning experience

- Each available lab has a beginner guide with definitions and a first interaction. The existing lab notes gain collapsible Intuition, Mathematics, and Research uses, with worked examples, pseudocode, history and applications, limitations, references, prerequisite links, and a short knowledge check. The math notes connect to the live controls and intermediate steps already available in each lab.
- The `#/learn` path starts with information protection and finishes with encrypted computation. Optional progress records only manually marked step numbers in browser storage, with an in-memory fallback. The `#/glossary` page provides searchable definitions with lab links. The experiment index uses category-scoped text matching across titles, summaries, notation, and terminology. The landing bundle continues to lazy-load educational content.
- Verified the production build, TypeScript, 97 Vitest tests, and 25 Edge Playwright tests. Browser tests exercise keyboard navigation, focus movement, native disclosure controls, progress across reloads and both searches. A production smoke check opened all 20 labs and verified the three levels and knowledge checks. Inspected desktop and mobile screenshots and checked reflow down to 320 px.

### Phase 6 cinematic motion and editorial polish

- The landing pairs a theme-aware particle field and computed modular scaffold with the live dial, an SVG text-path seal, a marquee divider, and scroll-aligned worked equations. The canvas, seal, and marquee suspend when offscreen or hidden. Native scrolling, pause controls, and reduced-motion behavior remain available.
- Both themes use the same semantic roles for reading, mathematical state, controls, focus, and errors. A pre-paint preference check follows the system until a manual selection. The choice persists locally. Experiment identifiers, numbered scientific figures, and research references give the article pages a consistent reading structure.
- Edge audits covered the landing, index, and representative ECC, TLS, and Paillier labs in both themes at desktop, tablet, and mobile widths. Reflow was checked down to 320 px. Scroll-aligned equations use native view timelines and remain static where unsupported. Ambient frame rates are intentional targets.
- A theme change cross-fades the palette for 280 ms through a temporary `theme-transition` root class that is removed after the swap. The class is only added when motion is allowed, so reduced-motion readers keep the instant swap and no global transition stays behind. Edge Playwright coverage asserts the fading path, the 280 ms duration, the class cleanup, and the instant reduced-motion path.
- The phase closed with the TypeScript check, 97 Vitest tests, the full Edge Playwright suite, and a production build. Local development and production audit commands are in [README.md](README.md).
- Remaining visual limitations at the Phase 6 checkpoint include partial adoption of numbered figure captions and unmeasured sustained frame timing on physical mobile hardware. Playwright captures were inspected outside the repository.

### Catalog follow-up before Phase 7

- Confirmed Phase 6 had already landed at `1f81b35`, including its cross-fade, design notes, verification record, and local setup instructions. The follow-up is a separate change.
- The header’s searchable catalog remains available through Index. All laboratories opens a grouped dialog, and the landing experiment collection uses the same available entries. Worked examples in RSA and block modes calculate in one action. Live workbenches reset their associated step or inspection when reloading an example, even when the preset inputs are already present.
- ElGamal uses a validated safe-prime subgroup, traces both masks, and recovers its input from a ciphertext pair. Rabin uses distinct primes congruent to 3 modulo 4 and shows the four CRT combinations for coprime inputs. The image lab compares grayscale pixels using independent fresh keys in ECB, CBC, CTR, and GCM, with repeat counts, block bytes, a detached tag, and bounded local image input. All three have beginner guides, worked mathematics, research references, and knowledge checks.
- Scope covers the three entries explicitly listed as planned in the catalog when the audit began. Separate research milestones and non-catalog roadmap items remain in their existing planning sections.
- Verification passed the production build, TypeScript, 106 Vitest tests, and all 30 Edge Playwright tests. The initial regression run identified a timing-sensitive theme assertion and a preset change that made RSA Reset run the example. Both were corrected. Production screenshots of the directory and new labs were inspected at 1440 and 390 px, with an additional 320 px overflow check.

### Phase 6.1 interaction and motion

- The modular dial advances while the hero is visible and yields to manual input for the rest of the visit. Pause motion also pauses the particles, orbit lettering, and category ticker. Decorative motion respects the system preference.
- Signatures and HMAC animate public transfer. Tamper in transit appends one character to the received message and runs the same verification as the manual control. Calculation walkthroughs share keyboard stepping, active markers, and opt-in playback that suspends offscreen.
- The catalog filters immediately and retains the search across category changes. Shared Study Notes reveal on entry. The mathematics and cryptography engines remain on their existing interfaces.
- Verified the production build, TypeScript, 106 Vitest tests, and all 32 Edge Playwright tests. Inspected the dial, signature transfer, catalog, and Euclidean walkthrough at 1440 px in dark mode and 390 px in light mode. The production preview reported no console errors or horizontal overflow in those checks.

### Phase 7 audit and Phase 8 remediation

- The two independent read-only audits identified five medium and five low findings. All ten were confirmed and resolved. No critical or high findings were reported.
- Cryptography and educational accuracy: enforce detached AES-GCM field lengths, make the Caesar round trip match the beginner instructions, cite RFC 9846 in TLS and related key-exchange material, demonstrate an ECC discrete logarithm with no solution for the selected base, and distinguish somewhat, leveled, and fully homomorphic encryption in the conceptual FHE lesson.
- Accessibility and interaction: identify and focus invalid RSA key fields, provide a mobile keyboard shortcut to filtered results, suspend protocol playback offscreen, surface the landing-page motion control at mobile widths, and provide recovery links for unknown routes.
- Verification passed the production build, TypeScript, 107 Vitest tests, 37 Edge Playwright tests, and a one-off ESLint pass over 93 TypeScript files using the cached TypeScript parser. Inspected nine screenshots from the production preview at 1440 px in dark mode and 320 px in light mode. The preview reported no horizontal overflow, console errors, or page errors in the inspected journeys.

### Phase 9 production verification

- `npm.cmd run build`, `npm.cmd run typecheck`, and `npm.cmd run test:unit -- --pool=threads` passed. All 107 Vitest tests and all 40 Edge Playwright tests passed, with `CIPHERLAB_TEST_PRODUCTION=1` directing Playwright to the built files. The first runs exposed test assumptions about CSS minification, disclosure controls, and abbreviated headings. The final suite verifies the browser behavior directly.
- All 23 published labs opened on direct routes, survived refresh, and exposed the three study levels and registered related links. The browser suite exercised published lab interactions, invalid input and reset examples, keyboard navigation, both themes, reduced motion, and image selection. Roadmap-only topics have no functional route. The FHE lesson evaluates a plaintext reference and discloses the simulation. Protocol scenarios use synthetic identities and credentials.
- Separate host calculations reproduced worked examples for RSA, Diffie–Hellman, ElGamal, Rabin, Paillier, Shamir, AES-128, and SHA-256. Production tests reported no page errors, console errors, failed HTTP responses, or external requests. A synthetic hash input remained out of the URL, requests, and persistent browser storage, and a credential-pattern scan found no matches in the inspected tracked text and built files. The production network trace showed that the AES chunk loads on demand while unrelated lab chunks stay unloaded.
- Inspected nine production screenshots at desktop, tablet, and mobile widths. Axe-core reported zero automated violations across 34 initial page-and-theme checks. Verification used headless Edge and local preview. Other engines, physical devices, assistive-technology behavior, and the final deployment environment remain outside this verification.

### Phase 10 publication preparation

- The README documents all 23 labs, the educational levels, architecture, setup, testing, deployment, and FHE research status. It includes four inspected production screenshots and links to primary technical references.
- The project licence follows the ISC designation in the package manifest and uses collective contributor attribution. The static build includes the bundled JS, CSS, and font licence notices. Review the attribution before publishing.
- Checked README local links and screenshot files, reran the build, TypeScript, and 107 unit tests, and verified the deployed-form licence and notice files locally. Phase 9 remains the record for full browser and automated accessibility coverage.

### Phase 11 Vercel deployment preflight

- The [deployment guide](DEPLOYMENT.md) documents GitHub import and Vercel setup. The checked-in Vite preset uses `npm ci`, `npm run build:deploy`, `dist/`, and Node.js 24.x with no environment variables or backend. The build includes the ISC licence and third-party notices.
- Locally passed npm’s offline install dry run, the deployment build, TypeScript, 107 Vitest tests, and all 40 Edge Playwright tests against the production build. A separate static server with no URL fallback served the built files to Edge at 1440 × 900, Chrome at 390 × 844, Firefox at 768 × 1024, and mobile-emulated WebKit at 390 × 844.
- The static-host checks verified fragment deep links and refresh, lab chunks loaded on demand, CSS, fonts, and bundled images, both licence files, browser SHA-256 and P-256 ECDH, example RSA and AES outputs, and viewport reflow. Inspected Chrome and WebKit mobile screenshots and a Firefox tablet screenshot. The build contained no Wasm assets. Actual Vercel build output, HTTPS, and deployed asset handling remain to be checked on the production URL.

### Reuse patterns and extraction points

| Pattern | Start with | Reuse when justified |
| --- | --- | --- |
| Equations, validation, and example presets | RSA renders validated BigInt values, the existing Euclidean and modular-power traces, and one local preset | Reuse equation, field-error, and preset conventions in Diffie–Hellman. Bring in KaTeX when formulas warrant it. |
| Steps and playback | RSA presents one selected trace row alongside its result | Share controls after Diffie–Hellman exercises the same selection, reset, and reduced-motion behavior. Keep mathematical trace types separate. |
| Protocol sequences and data visibility | Release 3 shares the sequence player and message inspector across four typed traces | Keep protocol decisions in the independent models. Extend the player only when another experiment needs a concrete capability. |
| Bytes, bits, and matrices | SHA-256 renders existing per-bit differences. AES introduces its state matrix | Share byte formatting and legends once both exist. Keep matrix transforms tied to their concrete AES or Hill operations. |
| Graphs | ECC adds finite-field point addition and scalar multiplication with keyboard-operable controls and text results | Extract axes, labels, and selection behavior after a second graph uses them. Keep the landing dial independent. |
| Certificate hierarchies | PKI shows a local trust path and per-certificate verification outcomes | Reuse the same certificate fixtures and decisions in TLS. Keep displayed relationships separate from path-validation logic. |

## Proposed releases and complexity

| Release | Scope and recommended order | Complexity |
| --- | --- | --- |
| 1 | RSA, Diffie–Hellman, SHA-256, AES-128, ECC, and ECDH are available. | Delivered. |
| 2 | The foundations, classical, and block-mode workbenches are available, along with HMAC, RSA-PSS, and ECDSA. Standalone Euler and Fermat theorem lessons remain planned. | Medium for interactive theorem lessons. |
| 3 | Challenge-response, PKI, Kerberos, and TLS 1.3 are available as isolated lab models. | Delivered. |
| 4 | Paillier, Shamir sharing, and conceptual FHE, post-quantum key establishment, and zero knowledge are available. | A real browser FHE integration remains a separate research milestone. |

Deliver one usable lab at a time. Qualify historical or deliberately insecure modes in the lesson itself. Use established browser APIs or libraries for production-style operations. PKI, Kerberos, TLS, and network-security lessons use fictional participants, local state, and synthetic credentials. User-entered cryptographic data remains on the device.

### Category coverage and deferred topics

| Category | Scheduled release work | Future topics |
| --- | --- | --- |
| Mathematical foundations | Release 2 workbench covers primes and primality, GCD and extended Euclid, modular arithmetic and inverses, modular exponentiation, modular multiplication circles, Euler’s totient, CRT, and prime fields. Standalone Euler and Fermat theorem lessons are planned. | |
| Classical cryptography | Release 2 workbench covers Caesar, Affine, Vigenère, Playfair, Hill, and rail-fence transposition. | |
| Symmetric cryptography | AES in Release 1. ECB, CBC, CTR, and GCM in Release 2, plus a dedicated image encryption comparison in Release 4. | |
| Asymmetric cryptography | RSA and ECC in Release 1, including finite-field point addition and scalar multiplication. ElGamal and Rabin in Release 4. | |
| Key exchange | Diffie–Hellman and ECDH in Release 1. | Hybrid key establishment. |
| Integrity and authenticity | SHA-256 and avalanche in Release 1. HMAC, RSA-PSS, ECDSA, and historical notes on MD5 and SHA-1 in Release 2. | SHA-3. |
| Identity and trust | Release 3 covers challenge-response, PKI, X.509, trust chains and verification, and Kerberos tickets. | |
| Secure communication | TLS 1.3 handshake in Release 3. | Hybrid encryption, IPsec, and isolated defensive network concepts. |
| Advanced cryptography | Release 4 covers partial homomorphism, Shamir's secret sharing, introductory post-quantum cryptography, and zero-knowledge concepts. | Fully homomorphic computation depends on the browser feasibility check below. |
| Privacy-preserving computing | Paillier encrypted addition in Release 4. | Encrypted vector operations and encrypted ML inference. |

Reserved expansion areas are multimedia security, searchable encryption, firewalls, and IDS/IPS. Future defensive simulations use synthetic events and local state.

### Homomorphic flagship track

1. **Candidate evaluation.** Start with the MIT-licensed node-seal browser bindings and Microsoft SEAL BFV for exact modular integers, ciphertext addition and multiplication, and backend-reported noise budget. BFV in this integration is leveled and does not demonstrate bootstrapping. Confirm the binding’s pinned SEAL version, upstream fixes and browser examples. Zama TFHE-rs has an actively maintained Rust backend, but its documented JavaScript Wasm API centers on client-side primitives. Verify evaluator coverage before choosing it and review the BSD-3-Clause-Clear terms and lack of patent grant. [node-seal](https://github.com/s0l0ist/node-seal) · [Microsoft SEAL](https://github.com/microsoft/SEAL) · [TFHE-rs browser API](https://docs.zama.org/tfhe-rs/integration/js-on-wasm-api) · [TFHE-rs licence](https://github.com/zama-ai/tfhe-rs/blob/main/LICENSE)
2. **Feasibility gate.** The configured npm cache returned ENOTCACHED for both candidates. Wasm transfer size, memory, and timings remain unmeasured. Before adding a dependency, pin a reviewable release and audit Wasm and binding bytes separately, including compressed transfer size. Set an initial budget of 2 MiB compressed and 3 seconds for a warm two-input evaluation on the reference mobile device. Measure cold initialization, key generation, peak memory, and repeated runs separately. Keep vendor bytes out of the landing and catalog bundles.
3. **Prototype contract.** Preserve `circuitModel.ts` as the plaintext oracle. Add a lazy, same-origin worker backend that accepts bounded circuit requests and returns typed progress and backend-specific diagnostics. Keep the private key in the owner context. Pass only public/evaluation material and opaque ciphertext to evaluation. Start with two inputs in 0–5, one multiplication depth, reviewed parameters, and independent known answers for addition and multiplication. Measure noise using library diagnostics where supported, and show failure when the configured depth limit is reached.
4. **Vector and inference extension.** Add explicit shape, slot packing and numeric domain to the worker requests. Test a four-element BFV vector sum before adding rotations and dot products. For a future synthetic inference lesson, add a separately validated fixed-point or CKKS reference with declared scale, error tolerance, supported layers, and measured latency. This phase delivers no encrypted vector or ML runtime.

## Mathematical contracts

The engine accepts typed values. Parse and bound decimal form input before calling the integer APIs. Keep the original `bigint` values in computation and format copies for display.

The teaching prime cap of 10,000 keeps deterministic trial division and small demonstration traces practical. Example fixtures supply inputs, and the application computes the outputs.

### Shared number theory

Use `isPrime(value)` and `gcd(a, b)` for a prime predicate and nonnegative GCD. `extendedGcd(a, b)` returns `{ gcd, x, y, steps }`. Each division row carries its quotient and the dividend, divisor, and remainder with their Bézout coefficients. A row's value is `x·a + y·b` using the original signed inputs. `modInverse(value, modulus)` returns the canonical nonnegative inverse. `modInverseWithTrace` also returns the Bézout calculation.

Use `modPow(base, exponent, modulus)` when only the result is needed. `modPowWithTrace` also returns the normalized base and steps ordered from the least significant exponent bit. Each row contains the accumulator and factor before and after reduction, the raw square, and the raw product for set bits. Exponent zero has no steps and returns `1 mod modulus`. Exponents must be nonnegative and moduli positive.

### RSA

Accept distinct odd primes `p` and `q` in the teaching range. Compute `n = pq` and `φ(n) = (p − 1)(q − 1)`. Require `1 < e < φ(n)` and show `gcd(e, φ(n)) = 1` using the Euclidean algorithm. Show how the extended Euclidean algorithm yields `d = e⁻¹ mod φ(n)` and verify `ed mod φ(n) = 1`. Accept integers `0 ≤ m < n`, including messages sharing a factor with `n`. Encrypt `c = m^e mod n` and recover `m' = c^d mod n`. Show the exponent bits, each squaring, and each conditional multiplication with its modular reduction. Provide a worked example and a reset to the initial experiment state. Explain that raw RSA here uses small primes and deterministic encryption, and that production RSA encryption uses a standardized scheme such as RSA-OAEP. [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017.html)

`eulerTotientForPrimes(p, q)` is the general distinct-prime helper and accepts 2 as one prime. `generateRsaKeys(p, q, e)` requires the teaching range and returns the primes, modulus, totient, public and private key records, and the traced inverse. Pass those key records to `encryptRsa(message, publicKey)` and `decryptRsa(ciphertext, privateKey)`. Both return a modular power trace with `result` as the output. Keep the private exponent and its traces within the local experiment.

### Diffie–Hellman

Accept prime `5 ≤ p ≤ 10,000`, a generator `2 ≤ g ≤ p − 2` of the full multiplicative group, and private exponents `1 ≤ a,b ≤ p − 2`. Check that `g^((p−1)/r) mod p ≠ 1` for each distinct prime factor `r` of `p−1`. Compute `A = g^a mod p` and `B = g^b mod p`, then independently compute `B^a mod p` and `A^b mod p`. Explain equality through `g^(ab) mod p`; compare the computed values in the interface. Label `p`, `g`, `A`, and `B` public. Label `a`, `b`, and the shared result private in the simulation. Explain that this exercise uses tiny teaching groups and that unauthenticated Diffie–Hellman cannot establish who is on the other end. [RFC 7919](https://www.rfc-editor.org/rfc/rfc7919.html) and [RFC 8446, unauthenticated operation](https://www.rfc-editor.org/rfc/rfc8446.html#appendix-C.5)

`inspectDhGenerator(p, g)` returns the group order, an `isGenerator` flag, and a power trace for each distinct prime factor, including checks that fail. `validateDhParameters(p, g)` requires the checks to pass. `generateDhPublicValue({ p, g }, exponent)` and `deriveDhSharedSecret({ p, g }, exponent, peerPublicValue)` return the corresponding power traces. The peer helper accepts nonzero residues `1…p−1` in the full teaching group. Use production protocol group and public-key validation for real key agreement.

`runDhExchange({ p, g }, alicePrivate, bobPrivate)` returns `publicParameters` and `publicValues` for the channel, alongside each participant's `publicValueTrace` and `sharedSecretTrace`. Participant traces contain private exponents and local results. Display the channel from the public properties only.

### SHA-256

Use `TextEncoder` and `crypto.subtle.digest('SHA-256', bytes)` in a secure browser context. Accept arbitrary text, including empty strings and Unicode, without trimming or normalizing it. Show the full 32-byte digest as 64 hexadecimal characters. XOR corresponding digest bytes and count set bits for the Hamming distance from 0 to 256. Plot bits in byte order, most significant bit first within each byte. A one-bit ASCII preset gives learners a controlled avalanche experiment, while free editing supports any text comparison. Explain that roughly half the bits changing is an expectation for small input changes across trials and that individual comparisons can vary. Hashing produces a fixed-size digest, while encryption provides a way to recover the message with the appropriate key. [MDN `SubtleCrypto.digest()`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest)

`await sha256(text)` returns `{ bytes, hex, binary }`. `bytesToHex` and `bytesToBinary` preserve leading zeroes. `compareBits(left, right)` accepts equally long byte arrays and returns the XOR bytes, total bits, Hamming distance, and a percentage in `0…100`. Two empty arrays compare at zero distance and zero percent. Its `bits` rows give the zero-based bit index, byte index, position within the byte, both bit values, and a changed flag. Render these rows in order to align the UI with the digest. A missing Web Crypto provider is reported as an environment error. [NIST SHA-256 reference vector](https://www.nist.gov/itl/ai-standards-and-guidelines-group/nsrl-test-data)

Public engine functions use `TypeError` for incorrectly typed arguments and `RangeError` for invalid mathematical domains. SHA-256 reports failures through its promise. The labs can surface errors next to the relevant controls and keep output tied to the inputs used for the calculation.

## Proposed agent assignments

The main agent owns tooling, package and lock files, the app registry and routing, documentation, and integration. Keep at most two subagents active. Prefer lightweight agents for routine checks when model selection is available. Reports should give changed files, executed checks, and unresolved issues.

| Role | When | Exclusive write ownership |
| --- | --- | --- |
| Design | Phase 2 | `src/styles/`, `src/components/ui/`, and `src/features/landing/`. Use the approved tokens to build the landing page and shared UI. |
| Cryptography | Phases 2–3 | `src/crypto/`, including Vitest specs. Phase 2 covers only the modular arithmetic required by the landing dial. Add lab algorithms and digest comparison in Phase 3. |
| Visualisation | Phase 3 after interface handoff | `src/features/rsa/`, `src/features/diffie-hellman/`, and `src/features/hashing/`. Build the lab UI around the domain interfaces. |
| QA | Phase 4 | `tests/`. Independently verify correctness, responsiveness, keyboard use, and motion. The main agent reviews code and screenshots and coordinates fixes. |

The design and cryptography roles can work in parallel on a small agreed modular-exponentiation interface. The cryptography and visualisation roles agree on lab interfaces before working concurrently. Use disjoint files in the shared workspace for these assignments. Revisit worktrees if integration requires overlapping edits. Phase 1 is planning and repository inspection by the main agent.

## Phases and acceptance checks

| Phase | Work and verification |
| --- | --- |
| 1 · Planning | Complete and approved. Inspected the repository and toolchain and recorded the architecture, design, and ownership proposal. |
| 2 · Shell and landing | Complete. Implemented and verified the static shell, landing dial, navigation, tokens, and responsive layout. |
| 2.5 · Cinematic revision | Complete. Revised the shared palette and landing composition, added the Canvas opening and scroll-linked worked step, and repeated visual and functional verification. |
| 3a · Cryptographic engine | Complete. Implemented and verified the React-independent engines, typed traces, and mathematical tests. |
| 3.5 · Product architecture | Added the registry and editorial index. Review the proposed release sequence before expanding the lab implementation. |
| 3.5.2 · Learning architecture | Complete. Added the reusable learning contract and RSA pilot notes, aligned the catalog with the ten-category scope, and verified the existing lab routes and previews. |
| 4A · Core interactive laboratories | Complete. Shipped and verified RSA, Diffie–Hellman, and SHA-256 using the existing engines and editorial design. |
| 4B · Mathematical foundations and classical cryptography | Two interactive workbenches using shared controls and verified calculation traces. |
| 4C · Symmetric cryptography | AES-128 rounds and key expansion, ECB/CBC/CTR/GCM mode flows, and an actual ECB image comparison. |
| Independent review | Review the interactive labs across browser engines and with assistive technology. Include input validation, keyboard focus, reduced motion, reflow, and request patterns. [Playwright configuration](https://playwright.dev/docs/test-configuration) |
| 5 · Refinement and regression | Use the first visual pass to correct layout, typography, and contrast. Use the second for interaction clarity, wrapping, focus, and motion. Recapture and inspect affected views. Rerun production build, TypeScript checks, Vitest, and Playwright against the integrated app. |
| 6 · Documentation and deployment | Write `README.md` with setup, scripts, architecture, mathematical choices, teaching limitations, privacy behavior, and static HTTPS deployment and local preview instructions. Verify the production bundle through normal entry points and record build, type-check, test, console, and screenshot results. |
