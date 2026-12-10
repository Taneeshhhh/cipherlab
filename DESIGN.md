# CipherLab creative direction

CipherLab is an experimental scientific publication built around interactive mathematical figures. The Jacobi reference informs the contrast between oversized display type, small annotations, and offset composition. The teal reference informs the colors. CipherLab's distinctive image is the modular residue orbit, which connects the opening directly to the first calculation.

## Shared design system

| Token | Value | Role |
| --- | --- | --- |
| Ink | `#010001` | Main background and clear space around figures |
| Petrol | `#133336` | Full-width teaching sections and selected surfaces |
| Deep teal | `#285F6B` | Secondary accents and hover surfaces |
| Teal | `#367D8A` | Illustrated geometry and emphasis rules |
| Paper | `#FFFFFF` | Primary reading and display text |
| Muted | `#AEC1C2` | Supporting text and numeric labels |
| Accent | `#9AC2C7` | Active residues, focus, links, and measured results |
| Control | `#608286` | Controls and slider tracks |
| Rule | `#29474B` | Decorative division lines |

- Set the main display line in locally bundled Source Sans 3 at a bold weight. Pair it with Instrument Serif for editorial response lines and story headings. Use Source Sans 3 for body text and IBM Plex Mono for values and technical annotations. Use responsive `clamp()` scales and let content establish line breaks at narrow widths.
- Use the ink background as space. Change the full section surface when the lesson changes. Use alignment, restrained rules, and figure captions to organize content.
- The derived shades provide readable text and visible focus on ink and petrol. Pair semantic states with wording, indicators, or shape. Give controls at least a 44 px target and keep long values legible when reflowed.

## Landing sequence

1. **Opening and live figure.** The heading and modular dial share one composition. The Canvas draws binary digits and mathematical glyphs that settle toward a formation derived from the nonzero powers of 3 modulo 17. The 2.55-second opening yields to sparse ambient movement. The SVG, equation, and HTML controls reflect the actual calculation and are usable throughout.
2. **Worked step.** A full-width petrol section follows the initial dial step from multiplication to reduction. Equations align as the reader scrolls on browsers with native view timelines. The same formulas are readable with static presentation. Native page scrolling and focus remain available.
3. **Experiment index.** A large title anchors a compact list of RSA, Diffie–Hellman, and SHA-256. Each row uses a brief description and mathematical notation to identify the upcoming work.

The scene label identifies the Canvas as an ambient illustration. The dial is labeled “Computed live.” Never use decorative particle positions to report a value. The current SVG residue, textual equation, and accessibility announcement are derived from the same result.

The Canvas uses 48 particles on narrow screens, 64 on detected modest hardware, and up to 112 elsewhere. Cap device pixel ratio and throttle ambient paints. Pause rendering when offscreen or hidden, and allow people to pause or resume it. Reduced motion omits the animated opening and scroll transforms and draws a still background. Avoid persistent decorative motion on lab pages.

## Lab inheritance

| Lab | Composition | Interaction |
| --- | --- | --- |
| RSA | A worked calculation with inputs alongside key setup, encryption, and decryption | Reveal Euclid, inverse, and square-and-multiply steps in place. Keep results alongside each action. |
| Diffie–Hellman | Two participant areas around a public channel, stacked on mobile | Show public-value exchange followed by independent derivation. Send only public values across the visual channel. |
| SHA-256 | Two message editors above their digests and a 16×16 comparison | Encode changed bits with color and shape and provide the Hamming distance and per-byte text breakdown. |

Use the same dark tokens, accessible inputs, monospace values, and responsive editorial headings across the labs. Keep calculated state prominent. Give diagrams equivalent text and keep screen-reader announcements tied to meaningful changes. Let laboratory layouts reflow around their own calculations and preserve keyboard access when simplifying on mobile.
