# CipherLab implementation plan

**Status:** Phases 1, 2, and 2.5 complete on 10 December 2026. Phase 3 is next.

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

## Architecture

| Area | Responsibility |
| --- | --- |
| `src/app/` | React and TypeScript shell, navigation, focus on route changes, and a typed experiment registry containing route, title, summary, and page loader. Plan for `#/rsa`, `#/diffie-hellman`, and `#/hashing` so direct links work on static hosts without rewrite rules. Calculate in the browser and keep route fragments free of experiment values. |
| `src/styles/`, `src/components/ui/` | Tailwind theme and shared CSS, accessible native controls, selectively sourced shadcn/ui primitives, and shared equation and feedback styles. Motion animates deliberate state changes and honors reduced motion. |
| `src/crypto/` | Pure BigInt number theory, validated RSA and Diffie–Hellman computations, and pure digest comparison. An isolated async Web Crypto adapter produces SHA-256 byte arrays from UTF-8 text. Results expose structured steps for UI rendering. |
| `src/features/` | Landing and one folder per lab. Each owns its field state, validates draft inputs before calculation, and renders domain results through KaTeX, text, and SVG. Editing dependencies invalidates the affected results. Ignore outdated asynchronous hash responses. |
| `tests/` | Playwright interaction and responsive checks. Keep Vitest specs with the crypto modules. Reuse the existing screenshot script after adding viewport options. |

Vite produces a static `dist/` bundle. Serve assets from the same origin, including fonts, and keep experiment state in memory. A future lab can add domain functions, a feature page, and a registry entry. AES, digital signatures, PKI, TLS, and homomorphic encryption remain future work. [Vite static deployment](https://vite.dev/guide/static-deploy)

## Mathematical contracts

Use bounded decimal input for the educational integer labs. Validate field syntax and length before conversion. The proposed prime cap of 10,000 keeps deterministic trial division and small demonstration traces practical. All modular arithmetic uses `BigInt`. Example fixtures supply inputs, and the application computes the outputs.

### RSA

Accept distinct odd primes `p` and `q` in the teaching range. Compute `n = pq` and `φ(n) = (p − 1)(q − 1)`. Require `1 < e < φ(n)` and show `gcd(e, φ(n)) = 1` using the Euclidean algorithm. Show how the extended Euclidean algorithm yields `d = e⁻¹ mod φ(n)` and verify `ed mod φ(n) = 1`. Accept integers `0 ≤ m < n`, including messages sharing a factor with `n`. Encrypt `c = m^e mod n` and recover `m' = c^d mod n`. Show the exponent bits, each squaring, and each conditional multiplication with its modular reduction. Provide a worked example and a reset to the initial experiment state. Explain that raw RSA here uses small primes and deterministic encryption, and that production RSA encryption uses a standardized scheme such as RSA-OAEP. [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017.html)

### Diffie–Hellman

Accept prime `5 ≤ p ≤ 10,000`, a generator `2 ≤ g ≤ p − 2` of the full multiplicative group, and private exponents `1 ≤ a,b ≤ p − 2`. Check that `g^((p−1)/r) mod p ≠ 1` for each distinct prime factor `r` of `p−1`. Compute `A = g^a mod p` and `B = g^b mod p`, then independently compute `B^a mod p` and `A^b mod p`. Explain equality through `g^(ab) mod p`; compare the computed values in the interface. Label `p`, `g`, `A`, and `B` public. Label `a`, `b`, and the shared result private in the simulation. Explain that this exercise uses tiny teaching groups and that unauthenticated Diffie–Hellman cannot establish who is on the other end. [RFC 7919](https://www.rfc-editor.org/rfc/rfc7919.html) and [RFC 8446, unauthenticated operation](https://www.rfc-editor.org/rfc/rfc8446.html#appendix-C.5)

### SHA-256

Use `TextEncoder` and `crypto.subtle.digest('SHA-256', bytes)` in a secure browser context. Accept arbitrary text, including empty strings and Unicode, without trimming or normalizing it. Show the full 32-byte digest as 64 hexadecimal characters. XOR corresponding digest bytes and count set bits for the Hamming distance from 0 to 256. Plot bits in byte order, most significant bit first within each byte. A one-bit ASCII preset gives learners a controlled avalanche experiment, while free editing supports any text comparison. Explain that roughly half the bits changing is an expectation for small input changes across trials and that individual comparisons can vary. Hashing produces a fixed-size digest, while encryption provides a way to recover the message with the appropriate key. [MDN `SubtleCrypto.digest()`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest)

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
| 3 · Laboratories | Add the three lab flows and their educational explanations. Run Vitest against modular arithmetic and its trace, RSA known vectors and edge cases, DH generator validation and both shared-secret calculations, SHA-256 known vectors, and bit order and Hamming counts. |
| 4 · Independent review | QA covers valid and invalid lab flows, keyboard focus, reset and example behavior, reduced motion, and resize/reflow. Check for browser errors and network requests associated with experiment edits. Capture and inspect landing and lab pages at 1440 × 900, 768 × 1024, and 390 × 844. Exercise a narrow 320 px viewport for overflow. Use Playwright interaction captures to inspect the important before/after states. [Playwright configuration](https://playwright.dev/docs/test-configuration) |
| 5 · Refinement and regression | Use the first visual pass to correct layout, typography, and contrast. Use the second for interaction clarity, wrapping, focus, and motion. Recapture and inspect affected views. Rerun production build, TypeScript checks, Vitest, and Playwright against the integrated app. |
| 6 · Documentation and deployment | Write `README.md` with setup, scripts, architecture, mathematical choices, teaching limitations, privacy behavior, and static HTTPS deployment and local preview instructions. Verify the production bundle through normal entry points and record build, type-check, test, console, and screenshot results. |
