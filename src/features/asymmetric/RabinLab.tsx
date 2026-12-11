import { useState, type FormEvent, type ReactNode } from 'react';
import { encryptRabin, rabinParameters, recoverRabin } from '../../crypto/rabin';
import { FigureCaption } from '../../components/ui/FigureCaption';
import { LearningNotes } from '../learning/LearningNotes';
import { CalculationSteps } from '../workbench/CalculationSteps';
import { PowerTrace, readNatural } from './AsymmetricTrace';
import '../workbench/workbench.css';

const example = { p: '7', q: '11', m: '20' };
type Inputs = typeof example;
type Trace = ReturnType<typeof rabinParameters> & ReturnType<typeof recoverRabin> & {
  message: bigint;
  ciphertext: bigint;
};

const fields: ReadonlyArray<{ name: keyof Inputs; label: string }> = [
  { name: 'p', label: 'Prime p' },
  { name: 'q', label: 'Prime q' },
  { name: 'm', label: 'Message m' },
];

const notes = {
  Intuition: {
    paragraphs: [
      'Squaring loses the difference between a value and its negative. Modulo a product of two primes, that ambiguity appears independently at each prime, so four values can share a single square.',
      'The recipient can find the candidates using the factors of n. A real design still needs a way to determine which value was intended.',
    ],
  },
  Mathematics: {
    paragraphs: [
      'Choose distinct primes p and q with p ≡ q ≡ 3 mod 4. Encrypt a message coprime to n = pq as c = m² mod n.',
      'One root modulo p is c^((p+1)/4) mod p, and the other is its negative. The same holds modulo q. Combine the four possible sign pairs with the Chinese remainder theorem.',
    ],
  },
  Research: {
    paragraphs: [
      'The classic factoring equivalence concerns finding modular square roots of random squares. It does not make deterministic textbook squaring a secure encryption scheme.',
      'These are deliberately small keys. This exhibit neither adds disambiguation to the message format nor authenticates ciphertext.',
    ],
    references: [{ title: 'Handbook of Applied Cryptography §8.3 · Rabin public-key encryption', href: 'https://cacr.uwaterloo.ca/hac/about/chap8.pdf' }],
  },
};

function RabinResult({ trace }: { trace: Trace }) {
  const [selected, setSelected] = useState(0);
  const { p, q, n, message, ciphertext, rootP, rootQ, candidates } = trace;
  const candidate = candidates[selected];
  const { result, rows, sum } = candidate.combination;
  const steps: ReactNode[] = [
    <>Public modulus n = {String(p)} × {String(q)} = {String(n)}.</>,
    <>Encrypt c = {String(message)}² mod {String(n)} = {String(ciphertext)}.</>,
    <>Roots modulo {String(p)} are {String(rootP.result)} and {String(p - rootP.result)}.</>,
    <>Roots modulo {String(q)} are {String(rootQ.result)} and {String(q - rootQ.result)}.</>,
    <>The highlighted root matches {String(candidate.a)} modulo {String(p)} and {String(candidate.b)} modulo {String(q)}.</>,
    <>Combine the two contributions to get {String(sum)} mod {String(n)} = {String(result)}.</>,
    <>Check {String(result)}² mod {String(n)} = {String(result ** 2n % n)}.</>,
  ];
  return (
    <>
      <dl className="asymmetric-ledger asymmetric-ledger--roots">
        <div><dt>Public modulus</dt><dd>{String(n)}</dd></div>
        <div><dt>Ciphertext</dt><dd><output aria-label="Ciphertext">{String(ciphertext)}</output></dd></div>
        <div><dt>Candidate roots</dt><dd><output aria-label="Candidate roots">{candidates.map((root) => String(root.combination.result)).join(', ')}</output></dd></div>
      </dl>
      <figure className="asymmetric-roots">
        <div className="asymmetric-root-picker" role="group" aria-label="Choose a root to inspect">
          {candidates.map(({ a, b, combination }, index) => <button className="asymmetric-root" type="button"
            key={String(combination.result)} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <strong>{String(combination.result)}</strong>
            <span>{String(a)} mod {String(p)}<br />{String(b)} mod {String(q)}</span>
          </button>)}
        </div>
        <FigureCaption number={1}>Each root is a different combination of one residue modulo p and one modulo q.</FigureCaption>
      </figure>
      <p className="lab-note">The original input was {String(message)}. The ciphertext alone offers no way to prefer it over the other candidates.</p>
      <CalculationSteps key={selected} steps={steps} />
      <PowerTrace name="Find the first root modulo p" trace={rootP} />
      <PowerTrace name="Find the first root modulo q" trace={rootQ} />
      <details className="asymmetric-inspection">
        <summary>Inspect both contributions to root {String(result)}</summary>
        {rows.map(({ normalized, partial, inverse, divisor, contribution }) => <p className="lab-equation" key={String(divisor)}>
          Modulo {String(divisor)}: {String(normalized)} × {String(partial)} × {String(inverse)} = {String(contribution)}
        </p>)}
        <p className="lab-note">Each contribution uses the other prime multiplied by its inverse modulo the prime whose residue is being preserved.</p>
      </details>
    </>
  );
}

export default function RabinLab() {
  const [inputs, setInputs] = useState<Inputs>(example);
  const [trace, setTrace] = useState<Trace>();
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');

  function run(values: Inputs) {
    setTrace(undefined);
    setError('');
    try {
      const parameters = rabinParameters(readNatural(values.p, 'p'), readNatural(values.q, 'q'));
      const message = readNatural(values.m, 'm');
      const ciphertext = encryptRabin(message, parameters);
      setTrace({ ...parameters, ...recoverRabin(ciphertext, parameters), message, ciphertext });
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
        <h1>Rabin cryptosystem</h1>
        <p className="lab-deck">Square a message to seal it. Use the secret factors to recover four plausible inputs, then see exactly how each one matches.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="rabin-title">
        <form className="workbench-controls" aria-label="Rabin inputs" onSubmit={submit}>
          <div className="workbench-fields">
            {fields.map(({ name, label }) => <label className="lab-field" key={name}>
              <span>{label}</span>
              <input inputMode="numeric" value={inputs[name]} onChange={(event) => {
                setInputs({ ...inputs, [name]: event.currentTarget.value });
                setTrace(undefined);
                setError('');
              }} />
            </label>)}
          </div>
          <p className="lab-note">Choose different primes that leave remainder 3 when divided by 4. The message must be smaller than their product and share no factor with it.</p>
          <div className="lab-actions">
            <button className="lab-button" type="submit">Square and recover roots</button>
            <button className="lab-button lab-button--quiet" type="button" onClick={() => {
              setInputs(example);
              run(example);
            }}>Load example</button>
          </div>
          {error && <p className="lab-error" role="alert">{error}</p>}
        </form>
        <div className="workbench-stage">
          <h2 className="lab-section-title" id="rabin-title">One square, four roots</h2>
          <p className="lab-note">The sender uses the public product n. The recipient uses both private primes to find the roots. Select a candidate to inspect how the prime residues were combined.</p>
          {trace ? <RabinResult key={revision} trace={trace} /> : <p className="lab-note">Run the calculation or load a worked example.</p>}
        </div>
      </section>
      <LearningNotes content={notes} />
    </article>
  );
}
