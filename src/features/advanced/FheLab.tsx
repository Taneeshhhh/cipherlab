import { useState } from 'react';
import { evaluateCircuit, type Circuit } from '../../crypto/circuitModel';
import { LearningNotes } from '../learning/LearningNotes';
import '../labs.css';
import './advanced.css';

const a: Circuit = { input: 'a' };
const b: Circuit = { input: 'b' };
const product: Circuit = { operation: 'multiply', left: a, right: b };
const circuits = {
  sum: { name: 'A + B', circuit: { operation: 'add', left: a, right: b } },
  product: { name: 'A × B', circuit: product },
  square: { name: '(A × B) × (A × B)', circuit: { operation: 'multiply', left: product, right: product } },
} as const satisfies Record<string, { name: string; circuit: Circuit }>;

function Gates({ gate }: { gate: Circuit }) {
  if ('input' in gate) return <li><span>Sealed input {gate.input.toUpperCase()}</span></li>;
  return <li><strong>{gate.operation === 'multiply' ? 'Multiply' : 'Add'}</strong>
    <ul><Gates gate={gate.left} /><Gates gate={gate.right} /></ul>
  </li>;
}

export default function FheLab() {
  const [choice, setChoice] = useState<keyof typeof circuits>('sum');
  const [inputs, setInputs] = useState({ a: 2, b: 3 });
  const [stage, setStage] = useState(0);
  const { circuit } = circuits[choice];
  const { value, depth } = evaluateCircuit(circuit, inputs);
  return (
    <article className="site-width lab-page advanced-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/advanced">Advanced cryptography</a><h1>Fully homomorphic encryption</h1>
        <p className="lab-deck">Plan a circuit that can add and multiply hidden inputs. Follow the roles, then inspect the expected plaintext answer.</p>
      </header>
      <section className="advanced-workbench" aria-labelledby="fhe-title">
        <div className="advanced-heading"><div><h2 className="lab-section-title" id="fhe-title">Circuit rehearsal</h2>
          <p className="lab-note"><strong>Conceptual model.</strong> The gates show symbolic handles. The reference answer is computed in plaintext.</p></div></div>
        <div className="lab-actions advanced-circuit-controls">
          <label className="lab-field">Circuit<select value={choice} onChange={(event) => {
            setChoice(event.currentTarget.value as keyof typeof circuits); setStage(0);
          }}>{Object.entries(circuits).map(([key, entry]) => <option key={key} value={key}>{entry.name}</option>)}</select></label>
          {(['a', 'b'] as const).map((key) => <label key={key} className="lab-field">Input {key.toUpperCase()}<select value={inputs[key]}
            onChange={(event) => { setInputs({ ...inputs, [key]: Number(event.currentTarget.value) }); setStage(0); }}>
            {[0, 1, 2, 3, 4, 5].map((number) => <option key={number}>{number}</option>)}
          </select></label>)}
        </div>
        <div className="privacy-flow">
          <div className="privacy-station"><h3>Encode and seal</h3><p className="lab-note">{stage ? 'The owner would send encrypted inputs. This model passes symbolic handles.' : 'The owner would encode each input and encrypt it.'}</p>
            <button className="lab-button" type="button" disabled={stage > 0} onClick={() => setStage(1)}>Model encryption</button></div>
          <div className="privacy-station privacy-station--evaluator"><h3>Evaluate gates</h3>
            <ul className="circuit-tree" aria-label="Circuit gate diagram"><Gates gate={circuit} /></ul>
            <p className="lab-equation">Multiplicative depth · {depth}</p>
            <button className="lab-button" type="button" disabled={stage !== 1} onClick={() => setStage(2)}>Model evaluation</button></div>
          <div className="privacy-station"><h3>Open result</h3><p className="lab-note">In a real scheme the owner would decrypt and compare with the reference.</p>
            <button className="lab-button" type="button" disabled={stage !== 2} onClick={() => setStage(3)}>Show plaintext reference</button>
            {stage === 3 && <output aria-label="Plaintext reference" className="privacy-result">{value}</output>}</div>
        </div>
        <button className="lab-button lab-button--quiet advanced-reset" type="button" onClick={() => setStage(0)}>Reset walkthrough</button>
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['A circuit is a recipe of additions and multiplications. A homomorphic scheme lets an evaluator apply the recipe to encrypted inputs without receiving the owner’s decryption key.'] },
        Mathematics: { paragraphs: ['Multiplicative depth counts the most multiplication gates on any input-to-output path. In common lattice-based schemes operations grow noise, with multiplications typically costing more than additions. The model counts depth and leaves numerical noise to a real backend.'] },
        Research: {
          paragraphs: [
            'Partially homomorphic schemes support a restricted family of operations. Somewhat homomorphic schemes can add and multiply within a limited depth. Leveled schemes let you choose parameters for the depth your circuit requires.',
            'Fully homomorphic schemes support circuits of arbitrary depth. Bootstrapping is a common way to refresh a ciphertext so another stage of computation can proceed. This model shows symbolic gates and computes the reference in plaintext.',
          ],
          references: [{ title: 'Microsoft SEAL · Schemes and homomorphic operations', href: 'https://github.com/microsoft/SEAL' }],
        },
      }} />
    </article>
  );
}
