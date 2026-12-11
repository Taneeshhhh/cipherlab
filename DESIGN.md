# CipherLab creative direction

CipherLab is an experimental scientific publication built around interactive mathematical figures. The Jacobi reference informs the contrast between oversized display type, small annotations, and offset composition. The teal reference informs the colors. CipherLab's distinctive image is the modular residue orbit, which connects the opening directly to the first calculation.

## Shared design system

| Role | Dark | Light |
| --- | --- | --- |
| Ground | `#010001` | `#F4F8FA` |
| Teaching surface | `#133336` | `#E0EBEF` |
| Hover surface | `#285F6B` | `#C9DFE5` |
| Scientific geometry | `#367D8A` | `#367D8A` |
| Primary text | `#FFFFFF` | `#133336` |
| Supporting text | `#AEC1C2` | `#405D63` |
| Links, focus and active marks | `#9AC2C7` | `#215B68` |
| Controls and slider tracks | `#608286` | `#64868E` |
| Editorial rules | `#29474B` | `#B8D4DB` |

- Set the main display line in locally bundled Source Sans 3 at a bold weight. Pair it with Instrument Serif for editorial response lines and story headings. Use Source Sans 3 for body text and IBM Plex Mono for values and technical annotations. Use responsive `clamp()` scales and let content establish line breaks at narrow widths.
- Use ground as open space. Change the full section surface when the lesson changes. Use alignment, restrained rules, and numbered figure captions to organize content. Light mode uses stronger petrol reading ink and pale rules on cool paper. Canvas pigments and opacity are chosen separately.
- The derived shades provide readable text and visible focus on ink and petrol. Pair semantic states with wording, indicators, or shape. Give controls at least a 44 px target and keep long values legible when reflowed.
- A theme change cross-fades the palette for 280 ms through a temporary root class, then restores the page's normal transitions. Readers who prefer reduced motion get the instant swap, and the toggle stays a 44 px control with its own label and system or stored preference behind it.

## Landing sequence

1. **Opening and live figure.** Stacked Source Sans lines lead into an italic Instrument Serif line. The typographic composition sits asymmetrically beside the live SVG. The canvas draws binary digits and mathematical glyphs that settle toward a scaffold derived from powers of 3 modulo 17. The 2.55-second opening yields to sparse ambient movement. Text, SVG and controls keep stable positions and are usable throughout.
2. **Worked step.** A full-width petrol section follows the initial dial step from multiplication to reduction. Equations align as the reader scrolls on browsers with native view timelines. The same formulas are readable with static presentation. Native page scrolling and focus remain available.
3. **Experiment directory.** A large title anchors the full set of available labs, grouped by category. Each row pairs the experiment with a short description and any notation supplied by the registry. The header opens the same groups in a keyboard-accessible dialog. Learn and Index stay visible in the header.

The circular SVG seal marks the experiment action. A typographic marquee separates the live instrument and the worked example. The folio numbers identify the two sections in that reading order. Both loops stop when they leave the viewport, when the tab is hidden, or when the reader pauses motion. Reduced motion displays both marks statically.

The scene label identifies the Canvas as an ambient illustration. The dial is labeled “Computed live.” Never use decorative particle positions to report a value. The current SVG residue, textual equation, and accessibility announcement are derived from the same result.

The canvas uses 44 particles on narrow screens, 64 on detected modest hardware, and up to 112 elsewhere. Device pixel ratio is capped. Ambient drawing targets 18 frames per second on narrow or low-concurrency devices and 24 elsewhere. Pointer parallax is available for a fine mouse pointer on the larger layout. Reduced motion draws a still background and omits scroll transforms.

## Lab inheritance

| Lab | Composition | Interaction |
| --- | --- | --- |
| RSA | A worked calculation with inputs alongside key setup, encryption, and decryption | Reveal Euclid, inverse, and square-and-multiply steps in place. Keep results alongside each action. |
| Diffie–Hellman | Two participant areas around a public channel, stacked on mobile | Show public-value exchange followed by independent derivation. Send only public values across the visual channel. |
| SHA-256 | Two message editors above their digests and a 16×16 comparison | Encode changed bits with color and shape and provide the Hamming distance and per-byte text breakdown. |

Use both semantic palettes across the labs. The beginner strip doubles as an article byline carrying the stable experiment identifier and execution mode. Give numbered figures explanatory captions, and use the research references as numbered technical notes. Keep calculated state prominent. ECC briefly marks the actual result coordinate on change. The text result updates immediately and reduced motion omits the animation.

## Growing collection

The full index uses a large editorial title, a category rail on desktop, and a two-column category list on narrow screens. Ruled rows expose each experiment's title, difficulty, release, and implementation status. A selected category has its own route and an explicit current state. Each preview links to its category and selected related experiments, with prerequisites and limitations in the reading order.

The header directory presents navigation only. It restores focus to its trigger on Escape and moves focus to the main content after route navigation. The landing directory keeps the editorial dividers and uses the same registry groups. Worked-example buttons run the preset when they sit next to a manual calculation, and reset the walkthrough when the calculation updates live.

Use **Planned**, **In development**, and **Available** consistently. Category links and previews are navigational surfaces. Available experiments open the actual lab. Keep execution mode distinct from release status. In a mixed experiment, identify computed outputs and simulated events at their point of use. Reserve animated public channels, trust paths, and mathematical traces for information they help the learner follow.

## Learning levels

Present **Intuition**, **Mathematics**, and **Research** as a sequence of native disclosures under Study notes. Keep intuition open on first view. Keep examples, formulas, and technical references one deliberate interaction away. Display the lab controls ahead of study notes while keeping the optional first exercise in the beginner strip.
