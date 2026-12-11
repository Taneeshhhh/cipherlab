import { useState, type FormEvent, type ReactNode } from 'react';
import { randomBelow } from '../../crypto/demoRandom';
import { elgamalSubgroup, runElgamal } from '../../crypto/elgamal';
import { LearningNotes } from '../learning/LearningNotes';
import { CalculationSteps } from '../workbench/CalculationSteps';
import { PowerTrace, readNatural } from './AsymmetricTrace';
import '../workbench/workbench.css';

const example = { p: '23', g: '2', x: '6', m: '8', k: '3' };
type Inputs = typeof example;
type Trace = ReturnType<typeof runElgamal>;

const fields: ReadonlyArray<{ name: keyof Inputs; label: string }> = [
  { name: 'p', label: 'Prime modulus p' },
  { name: 'g', label: 'Generator g' },
  { name: 'x', label: 'Private exponent x' },
  { name: 'm', label: 'Message m' },
  { name: 'k', label: 'One-time exponent k' },
];

const notes = {
  Intuition: {
    paragraphs: [
      'The sender covers a group element with a shared multiplier. The receiver independently computes that same multiplier with a private exponent and divides it out.',
      'The first ciphertext component carries the sender’s temporary public value. The second carries the masked message.',
    ],
  },
  Mathematics: {
    paragraphs: [
      'Let p = 2q + 1 with p and q prime. Work in the multiplicative subgroup of order q. Choose g ≠ 1 with gᵠ ≡ 1 mod p and m inside the subgroup. Choose x and k from 1 through q − 1.',
      'Publish y = gˣ mod p. Encrypt m as (gᵏ, m·yᵏ) modulo p. The receiver obtains (gᵏ)ˣ = yᵏ and multiplies the second component by its modular inverse.',
    ],
  },
  Research: {
    paragraphs: [
      'The teaching parameters are intentionally tiny. ElGamal confidentiality relies on an appropriate group and a fresh, secret, uniformly sampled k for every encryption. A known or reused k undermines confidentiality.',
      'Textbook ElGamal provides no ciphertext integrity. It is multiplicatively malleable. Keep this example separate from production authenticated encryption and standardized hybrid constructions.',
    ],
    references: [{ title: 'Handbook of Applied Cryptography §8.4 · Generalized ElGamal', href: 'https://cacr.uwaterloo.ca/hac/about/chap8.pdf' }],
  },
};

function ElgamalResult({ trace }: { trace: Trace }) {
  const { group: { p, order, g }, x, message, k, publicValue, c1, senderMask, c2, receiverMask, inverse, recovered } = trace;
  const steps: ReactNode[] = [
    <>Subgroup order q = ({String(p)} − 1) / 2 = {String(order)}. The generator g = {String(g)} has order q.</>,
    <>Recipient publishes y = {String(g)}<sup>{String(x)}</sup> mod {String(p)} = {String(publicValue.result)}.</>,
    <>Sender sends c₁ = {String(g)}<sup>{String(k)}</sup> mod {String(p)} = {String(c1.result)} and computes the mask s = {String(publicValue.result)}<sup>{String(k)}</sup> mod {String(p)} = {String(senderMask.result)}.</>,
    <>Sender masks m to get c₂ = {String(message)} × {String(senderMask.result)} mod {String(p)} = {String(c2)}.</>,
    <>Recipient computes s = {String(c1.result)}<sup>{String(x)}</sup> mod {String(p)} = {String(receiverMask.result)}, then finds s⁻¹ = {String(inverse.inverse)}.</>,
    <>Recipient recovers m = {String(c2)} × {String(inverse.inverse)} mod {String(p)} = {String(recovered)}.</>,
  ];
  return (
    <>
      <dl className="asymmetric-ledger">
        <div><dt>Public value y</dt><dd>{String(publicValue.result)}</dd></div>
        <div><dt>Ciphertext pair</dt><dd><output aria-label="Ciphertext pair">({String(c1.result)}, {String(c2)})</output></dd></div>
        <div><dt>Recovered message</dt><dd><output aria-label="Recovered message">{String(recovered)}</output></dd></div>
      </dl>
      <CalculationSteps steps={steps} />
      <PowerTrace name="Public key power gˣ" trace={publicValue} />
      <PowerTrace name="Temporary public value gᵏ" trace={c1} />
      <PowerTrace name="Sender’s mask yᵏ" trace={senderMask} />
      <PowerTrace name="Recipient’s mask c₁ˣ" trace={receiverMask} />
      <details className="asymmetric-inspection">
        <summary>Modular inverse by extended Euclid</summary>
        <p className="lab-equation">{String(inverse.euclid.x)} × {String(receiverMask.result)} + ({String(inverse.euclid.y)}) × {String(p)} = 1</p>
        <p className="lab-note">Reduce the first coefficient modulo {String(p)} to obtain the inverse {String(inverse.inverse)}.</p>
      </details>
    </>
  );
}

export default function ElgamalLab() {
  const [inputs, setInputs] = useState<Inputs>({ ...example, k: '' });
  const [trace, setTrace] = useState<Trace>();
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');

  function run(values: Inputs) {
    setTrace(undefined);
    setError('');
    try {
      const group = elgamalSubgroup(readNatural(values.p, 'p'), readNatural(values.g, 'g'));
      const k = values.k.trim() === '' ? BigInt(randomBelow(Number(group.order - 1n))) + 1n : readNatural(values.k, 'k');
      setTrace(runElgamal(group, readNatural(values.x, 'x'), readNatural(values.m, 'm'), k));
      setRevision((value) => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The calculation could not run.');
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(inputs);
  }

  return (
    <article className="site-width lab-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/asymmetric">Asymmetric cryptography</a>
        <h1>ElGamal encryption</h1>
        <p className="lab-deck">Seal a group element with a mask that the recipient can recreate. Trace the two public powers and the inverse that recovers the original value.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="elgamal-title">
        <form className="workbench-controls" aria-label="ElGamal inputs" onSubmit={submit}>
          <div className="workbench-fields">
            {fields.map(({ name, label }) => <label className="lab-field" key={name}>
              <span>{label}</span>
              <input inputMode="numeric" value={inputs[name]} onChange={(event) => {
                setInputs({ ...inputs, [name]: event.currentTarget.value });
                setTrace(undefined);
                setError('');
              }} aria-describedby={name === 'k' ? 'elgamal-freshness' : undefined} />
            </label>)}
          </div>
          <p className="lab-note">Choose a safe prime p where (p − 1) / 2 is also prime. The generator and message must be members of that order-q subgroup. With p = 23 and g = 2, try message 8 or 16.</p>
          <p className="lab-note" id="elgamal-freshness">Leave k blank to sample a fresh exponent for every run. The worked example fixes k = 3 so each step can be reproduced.</p>
          <div className="lab-actions">
            <button className="lab-button" type="submit">Encrypt and decrypt</button>
            <button className="lab-button lab-button--quiet" type="button" onClick={() => {
              setInputs(example);
              run(example);
            }}>Load example</button>
          </div>
          {error && <p className="lab-error" role="alert">{error}</p>}
        </form>
        <div className="workbench-stage">
          <h2 className="lab-section-title" id="elgamal-title">One mask, two routes</h2>
          <p className="lab-note">The sender gets the mask from y and k. The receiver gets it from c₁ and x. The lab exposes the arithmetic to make the equality visible.</p>
          {trace ? <ElgamalResult key={revision} trace={trace} /> : <p className="lab-note">Run the calculation or load a worked example.</p>}
        </div>
      </section>
      <LearningNotes content={notes} />
    </article>
  );
}
