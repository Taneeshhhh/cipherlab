import { useState } from 'react';
import { randomBelow } from '../../crypto/demoRandom';
import { LearningNotes } from '../learning/LearningNotes';
import '../labs.css';
import './advanced.css';

const vertices = [[70, 55], [250, 55], [160, 155], [160, 245]] as const;
const names = ['A', 'B', 'C', 'D'];
const edges = [[0, 1], [1, 2], [2, 0], [2, 3]] as const;
const labels = ['Amber', 'Teal', 'Slate'];

function shuffledLabels() {
  const permutation = [...labels];
  for (let index = permutation.length - 1; index > 0; index--) {
    const other = randomBelow(index + 1);
    [permutation[index], permutation[other]] = [permutation[other], permutation[index]];
  }
  return permutation;
}

export default function ZkLab() {
  const [invalid, setInvalid] = useState(false);
  const [permutation, setPermutation] = useState<string[]>();
  const [edge, setEdge] = useState<number>();
  const revealed = edge === undefined ? [] : edges[edge];
  const color = (vertex: number) => permutation?.[[0, 1, 2, invalid ? 2 : 1][vertex]];
  const verdict = revealed.length ? color(revealed[0]) !== color(revealed[1]) : undefined;
  return (
    <article className="site-width lab-page advanced-page">
      <header className="lab-hero"><a className="lab-link" href="#/experiments/advanced">Advanced cryptography</a>
        <h1>Zero-knowledge proofs</h1><p className="lab-deck">Check whether a graph can be colored with three labels by looking at just one edge per round.</p></header>
      <section className="lattice-exhibit" aria-labelledby="zk-title">
        <div><h2 className="lab-section-title" id="zk-title">Open one edge</h2>
          <p className="lab-note"><strong>Conceptual model.</strong> A real commitment hides a label and binds the prover to it. Here a sealed node means its label is hidden in the diagram.</p>
          <label className="lab-field">Prover’s example<select value={invalid ? 'invalid' : 'valid'} onChange={(event) => {
            setInvalid(event.currentTarget.value === 'invalid'); setPermutation(undefined); setEdge(undefined);
          }}><option value="valid">Valid coloring</option><option value="invalid">One conflicting edge</option></select></label>
          <div className="lab-actions advanced-reset"><button className="lab-button" type="button" onClick={() => {
            setPermutation(shuffledLabels()); setEdge(undefined);
          }}>Commit new round</button></div>
          {permutation && <div className="lab-actions advanced-reset">{edges.map(([left, right], index) => <button key={index}
            className="lab-button lab-button--quiet" type="button" disabled={edge !== undefined} onClick={() => setEdge(index)}>
            Open {names[left]}–{names[right]}</button>)}</div>}
          <p role="status" className="lab-note advanced-reset">{verdict === undefined ? (permutation ? 'Pick one edge to challenge.' : 'Commit a round to begin.')
            : `${names[revealed[0]]} is ${color(revealed[0])}, ${names[revealed[1]]} is ${color(revealed[1])}. ${verdict ? 'This edge passes.' : 'This edge fails.'}`}</p>
        </div>
        <figure><svg viewBox="0 0 320 295" role="img" aria-label="Four-vertex graph with a single pair of labels revealed per round">
          {edges.map(([left, right], index) => <line key={index} x1={vertices[left][0]} y1={vertices[left][1]}
            x2={vertices[right][0]} y2={vertices[right][1]} className={edge === index ? 'zk-edge zk-edge--active' : 'zk-edge'} />)}
          {vertices.map(([x, y], index) => <g className="zk-node" key={index} data-revealed={(revealed as readonly number[]).includes(index)}>
            <circle cx={x} cy={y} r={25} /><text x={x} y={y + 5} textAnchor="middle">{names[index]}</text>
            {(revealed as readonly number[]).includes(index) && <text className="zk-label" x={x} y={y + 45} textAnchor="middle">{color(index)}</text>}
          </g>)}
        </svg><figcaption>Adjacent vertices must carry different labels. Unopened vertices remain covered.</figcaption></figure>
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['A prover wants to show a verifier that a valid coloring exists while keeping the full coloring private. The verifier checks that two connected vertices differ.'] },
        Mathematics: { paragraphs: ['Each round permutes the three labels before committing. If a fixed coloring has one bad edge among four and the verifier picks uniformly, a single round detects it with probability 1/4. Independent rounds reduce the chance of overlooking a bad edge. One passing check establishes only that the selected edge passes.'] },
        Research: {
          paragraphs: ['Completeness, soundness and zero knowledge are distinct properties. The real protocol uses cryptographic commitments and independent challenge choices. This visualisation enforces one edge per round in the interface, with no cryptographic hiding or binding.'],
          references: [{ title: 'Watrous · Zero-Knowledge against Quantum Attacks, §6.2', href: 'https://cs.uwaterloo.ca/~watrous/Papers/ZeroKnowledgeAgainstQuantum.pdf' }],
        },
      }} />
    </article>
  );
}
