import { useState } from 'react';
import type { SequenceStep } from '../../protocols/sequence';
import { SequencePlayer } from '../protocols/SequencePlayer';
import { LearningNotes } from '../learning/LearningNotes';
import '../protocols/protocols.css';
import '../labs.css';
import './advanced.css';

const steps: SequenceStep[] = [
  { title: 'Key generation', from: 0, to: 0, summary: 'The recipient creates an encapsulation key and a decapsulation key.',
    fields: [['Public', 'Encapsulation key'], ['Recipient only', 'Decapsulation key']] },
  { title: 'Share encapsulation key', from: 0, to: 1, summary: 'The sender obtains the recipient’s encapsulation key. A protocol must authenticate the key where peer identity matters.',
    fields: [['Transferred', 'Public encapsulation key']] },
  { title: 'Encapsulate', from: 1, to: 1, summary: 'The sender runs the encapsulation algorithm with fresh randomness.',
    fields: [['Outputs', 'A ciphertext and a fresh shared secret'], ['Stays with sender', 'Copy of shared secret']] },
  { title: 'Send ciphertext', from: 1, to: 0, summary: 'The ciphertext carries the encapsulation result to the recipient.',
    fields: [['Transferred', 'Ciphertext only'], ['Stays secret', 'Both copies of the shared secret']] },
  { title: 'Decapsulate', from: 0, to: 0, summary: 'The recipient uses the decapsulation key and ciphertext to derive its copy of the shared secret.',
    fields: [['Inputs', 'Ciphertext and private decapsulation key'], ['Next in a real protocol', 'Derive symmetric keys using the protocol’s key schedule']] },
];
const actors = [{ name: 'Recipient', short: 'Recipient' }, { name: 'Sender', short: 'Sender' }];
const points = Array.from({ length: 49 }, (_, index) => {
  const i = index % 7 - 3, j = Math.floor(index / 7) - 3;
  return { x: 2 * i + j, y: i + 3 * j };
}).filter(({ x, y }) => Math.abs(x) <= 6 && Math.abs(y) <= 5);

export default function PqLab() {
  const [offset, setOffset] = useState(1);
  const grid = { x: 2, y: 1 };
  const observation = { x: grid.x + offset, y: grid.y };
  return (
    <article className="site-width lab-page advanced-page">
      <header className="lab-hero"><a className="lab-link" href="#/experiments/advanced">Advanced cryptography</a>
        <h1>Post-quantum key establishment</h1>
        <p className="lab-deck">Explore a repeating lattice, perturb a single observation, then follow how a key encapsulation mechanism establishes a fresh secret.</p></header>
      <section className="lattice-exhibit" aria-labelledby="lattice-title">
        <div><h2 className="lab-section-title" id="lattice-title">A point out of pattern</h2>
          <p className="lab-note"><strong>Conceptual model.</strong> A lattice repeats in every direction. Move the observed point away from its original position. The small grid is a visual analogy for errors in structured data.</p>
          <label className="lab-field">Horizontal offset <input type="range" min={0} max={3} value={offset}
            onChange={(event) => setOffset(event.currentTarget.valueAsNumber)} /></label>
          <p className="lab-equation">({grid.x}, {grid.y}) + ({offset}, 0) = ({observation.x}, {observation.y})</p>
        </div>
        <figure><svg viewBox="0 0 360 300" role="img" aria-label="Two-dimensional lattice with an adjustable horizontal perturbation">
          {points.map(({ x, y }) => <circle key={`${x},${y}`} cx={180 + x * 24} cy={150 - y * 24} r={3} className="lattice-dot" />)}
          <path d="M180 150L228 126M180 150L204 78" className="lattice-basis" />
          <line x1={228} x2={180 + observation.x * 24} y1={126} y2={126} className="lattice-error" />
          <circle cx={228} cy={126} r={6} className="lattice-original" />
          <circle cx={180 + observation.x * 24} cy={126} r={8} className="lattice-observation" />
        </svg><figcaption>Basis vectors (2, 1) and (1, 3) · outlined circle marks the observation.</figcaption></figure>
      </section>
      <SequencePlayer actors={actors} steps={steps} />
      <LearningNotes content={{
        Intuition: { paragraphs: ['Post-quantum cryptography is designed to resist attacks from classical and quantum computers. A key encapsulation mechanism (KEM) establishes a fresh shared secret with a recipient.'] },
        Mathematics: { paragraphs: ['The diagram plots integer combinations of two basis vectors and adds a simple offset. ML-KEM’s underlying Module Learning With Errors problem involves noisy modular linear relations in high-dimensional algebraic structures. The two-dimensional picture neither models those parameters nor calculates an ML-KEM result.'] },
        Research: {
          paragraphs: ['Large fault-tolerant quantum computers would threaten widely used factoring and discrete-log systems. ML-KEM is a standard based on a different hardness assumption. Its ciphertext establishes key material for symmetric encryption in a larger protocol. This walkthrough generates no keys or cryptographic ciphertext.'],
          references: [{ title: 'NIST FIPS 203 · Module-Lattice-Based Key-Encapsulation Mechanism Standard', href: 'https://csrc.nist.gov/pubs/fips/203/final' }],
        },
      }} />
    </article>
  );
}
