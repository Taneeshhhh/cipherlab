# CipherLab design direction

The visual reference is a printed mathematics figure opened on a dark laboratory bench. A prominent interactive diagram demonstrates the underlying operation. Quiet navigation, restrained color, and short captions give the math room to hold attention. The intended reader is a computer science student moving from a formula to a concrete example.

## Tokens

| Role | Color | Use |
| --- | --- | --- |
| Graphite | `#14191B` | Page background |
| Slate | `#20282B` | Experiment surfaces and diagram backplates |
| Rule | `#3C494D` | Dividers and technical grid |
| Chalk | `#EDF2EC` | Primary text and values |
| Ash | `#AEBAB7` | Captions and secondary text |
| Jade | `#77D9BB` | Active residues, changed bits, focus, and selected states |

- Use **Instrument Serif** for the main page titles, **Source Sans 3** for controls and reading text, and **IBM Plex Mono** for numbers, digests, and compact data labels. Bundle only the needed font styles locally. KaTeX handles rendered notation.
- Use a 48–96 px landing display scale, 36–60 px lab titles, 16–18 px body copy, and 14–16 px labels and data. Keep explanatory text to about 65 characters per line.
- Use 4, 8, 12, 16, 24, 32, 48, and 64 px spacing steps. Cap the desktop content width around 1280 px. Give controls at least 44 px of target area. Square diagram edges and lightly softened controls establish different surfaces.
- Pair accent states with labels, outlines, or shapes. Reserve the rule color for decorative dividers and use higher contrast outlines for interactive boundaries. Verify WCAG AA text contrast and visible focus in context.

## Landing and navigation

Left-align the editorial introduction and experiment index. Center the mathematical figure inside its own bounds and align its controls with the figure caption. On narrow screens the introduction, figure, and list stack in reading order.

```text
Desktop
┌──────────────────────────────────────────────────────────────┐
│ CipherLab                      RSA  Diffie–Hellman  SHA-256  │
├───────────────────────┬──────────────────────────────────────┤
│ Cryptography,         │           Modular residue dial       │
│ one step at a time.   │           Computed SVG figure        │
│ What you can explore  │     Previous  Exponent  Next         │
│ Explore experiments   │          Current equation            │
├───────────────────────┴──────────────────────────────────────┤
│ Experiments                                                  │
│ RSA                         What happens to a message?       │
│ Diffie–Hellman              How do both parties agree?       │
│ SHA-256                     What does one changed bit do?    │
└──────────────────────────────────────────────────────────────┘

Mobile
┌──────────────────────────┐
│ CipherLab + lab links    │
│ Introduction + action    │
│ Residue dial + controls  │
│ Experiment links         │
└──────────────────────────┘
```

The dial plots the 16 nonzero residues modulo 17 in numerical order. The learner advances or rewinds the exponent of `3^k mod 17`, for `k = 0…16`. Highlight the current residue and draw the last transition, with the equivalent multiply-and-reduce calculation in the caption. The last step returns to 1 and completes the cycle. A link to Diffie–Hellman connects the same operation to a real protocol concept. Use a native slider or stepper controls for keyboard access and give the figure a current-value text equivalent.

## Laboratory layouts

| Lab | Composition | Interaction |
| --- | --- | --- |
| RSA | A worked calculation with inputs above or alongside a three-stage sequence for key setup, encryption, and decryption | Reveal Euclid, inverse, and square-and-multiply steps in place. Keep the result adjacent to the current action. |
| Diffie–Hellman | Two labeled participant areas with a public channel between them, reflowed top-to-bottom on mobile | Progress from public-value generation to exchange to independent derivation. Only public values cross the channel in the diagram. |
| SHA-256 | Two message editors above their digests, followed by a 16×16 bit comparison | Mark differing bits by fill and shape. Show the Hamming distance in text and expose a compact per-byte breakdown for keyboard and screen-reader users. |

Use shared form, error, equation, and navigation styles. Put formulas beside their inputs or outputs. Wrap long digests and confine wide traces to labeled scroll regions when they cannot reflow. Keep SVG diagrams out of the tab order when their controls and text equivalents are ordinary HTML. Announce meaningful calculation results without announcing individual animation frames.

## Motion and design review

Use short transitions when a learner advances the residue dial, exchanges a public value, or updates a comparison. Under reduced motion, show the next state and its text immediately. Keep the landing composition stationary until the user acts. The technical grid belongs inside the residue figure, where it provides a reference for movement.

The first composition used a passive cipher motif and three equal feature panels. The residue dial replaces the motif with a mathematical action the reader can repeat, and a single experiment index gives each lab a distinct one-line question. The lab compositions carry the difference further by following the structure of each algorithm.
