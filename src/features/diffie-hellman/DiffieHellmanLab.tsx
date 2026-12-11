import { useState, type FormEvent } from 'react';
import {
  deriveDhSharedSecret, generateDhPublicValue, validateDhParameters, type ValidatedDhParameters,
} from '../../crypto/diffieHellman';
import type { ModularPowerTrace } from '../../crypto/numberTheory';
import { LearningNotes } from '../learning/LearningNotes';
import type { LearningContent } from '../learning/content';
import './diffie-hellman.css';

const example = { p: '23', g: '5', a: '6', b: '15' };
type Fields = typeof example;
type Stage = 'draft' | 'calculated' | 'exchanged' | 'derived';
type Participant = 'Alice' | 'Bob';
type ParticipantPowers = { alice: ModularPowerTrace; bob: ModularPowerTrace };
type PublicExchange = ParticipantPowers & { parameters: ValidatedDhParameters };

const fieldLabels: Record<keyof Fields, string> = {
  p: 'Prime modulus p',
  g: 'Generator g',
  a: 'Alice private value a',
  b: 'Bob private value b',
};

const learning = {
  Intuition: {
    paragraphs: [
      'Alice and Bob start with the same public rule. Each applies it using a number they keep to themselves. They exchange the results, then apply the rule again using their original private numbers. Both arrive at the same result.',
    ],
    terminology: [
      { term: 'Generator', definition: 'A number whose powers cover every nonzero remainder modulo the prime.' },
      { term: 'Public value', definition: 'A result that either participant can safely show on the classroom channel.' },
    ],
  },
  Mathematics: {
    paragraphs: [
      'The public values are A = gᵃ mod p and B = gᵇ mod p. Alice evaluates Bᵃ mod p and Bob evaluates Aᵇ mod p. Both expressions reduce to gᵃᵇ mod p.',
      'Square-and-multiply reads an exponent from its least significant bit. Each bit advances the squared factor, and a 1 multiplies that factor into the running accumulator. Reducing after every operation keeps values small.',
    ],
    examples: [
      { title: 'Two private choices', prompt: 'Follow the two calculations from the default parameters, then change one private value and repeat the exchange.', inputs: example },
    ],
  },
  Research: {
    paragraphs: [
      'Small groups make the arithmetic readable and the secrets easy to recover by trial. Production protocols use established groups, validate public values, and derive usable keys from the resulting shared secret.',
      'Unauthenticated Diffie–Hellman does not establish identity. An active intermediary can replace the exchanged public values and establish a separate secret with each participant. Authentication binds the exchanged values to the intended peers.',
    ],
    references: [
      { title: 'RFC 7919 · Standard finite-field groups for TLS', href: 'https://www.rfc-editor.org/rfc/rfc7919.html' },
      { title: 'RFC 9846 · Limits of unauthenticated operation', href: 'https://www.rfc-editor.org/rfc/rfc9846.html#appendix-C.5' },
    ],
  },
} satisfies LearningContent;

function parseField(value: string, label: string) {
  const cleaned = value.trim();
  if (!/^[0-9]{1,10}$/.test(cleaned)) throw new Error(label + ' must be a whole decimal number.');
  return BigInt(cleaned);
}

function PowerTrace({ heading, trace }: { heading: string; trace: ModularPowerTrace }) {
  const modulus = trace.modulus.toString();

  return (
    <details className="dh-trace">
      <summary>{heading}</summary>
      <p className="lab-equation">
        {trace.base.toString()}<sup>{trace.exponent.toString()}</sup> mod {modulus} = {trace.result.toString()}
      </p>
      <ol className="dh-bit-steps">
        {trace.steps.map((step, index) => (
          <li key={index}>
            <strong>Bit {index} = {step.bit}</strong>
            <span>
              {step.product === undefined
                ? 'Keep the accumulator at ' + step.accumulatorAfter.toString()
                : step.accumulatorBefore.toString() + ' × ' + step.factorBefore.toString() + ' mod ' + modulus + ' = ' + step.accumulatorAfter.toString()}
            </span>
            <span>Next factor: {step.factorBefore.toString()}² mod {modulus} = {step.factorAfter.toString()}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}

function ParticipantResults({ name, publicTrace, sharedTrace }: {
  name: Participant;
  publicTrace?: ModularPowerTrace;
  sharedTrace?: ModularPowerTrace;
}) {
  const publicSymbol = name === 'Alice' ? 'A' : 'B';
  const sharedFormula = name === 'Alice' ? 'Bᵃ mod p' : 'Aᵇ mod p';

  return (
    <div className="dh-participant-results">
      <div className="dh-value">
        <span className="dh-visibility dh-visibility--public">Public</span>
        <p>{publicSymbol} = {name === 'Alice' ? 'gᵃ' : 'gᵇ'} mod p</p>
        {publicTrace && <output aria-label={name + ' public value'}>{publicTrace.result.toString()}</output>}
      </div>
      {sharedTrace && (
        <div className="dh-value dh-value--secret">
          <span className="dh-visibility">Shared privately</span>
          <p>{sharedFormula}</p>
          <output aria-label={name + ' shared secret'}>{sharedTrace.result.toString()}</output>
        </div>
      )}
    </div>
  );
}

export default function DiffieHellmanLab() {
  const [fields, setFields] = useState<Fields>(example);
  const [stage, setStage] = useState<Stage>('draft');
  const [exchange, setExchange] = useState<PublicExchange>();
  const [shared, setShared] = useState<ParticipantPowers>();
  const [error, setError] = useState('');

  function clearResults() {
    setStage('draft');
    setExchange(undefined);
    setShared(undefined);
    setError('');
  }

  function updateField(field: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    clearResults();
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearResults();
    try {
      const p = parseField(fields.p, fieldLabels.p);
      const g = parseField(fields.g, fieldLabels.g);
      const a = parseField(fields.a, fieldLabels.a);
      const b = parseField(fields.b, fieldLabels.b);
      const parameters = validateDhParameters(p, g);
      setExchange({
        parameters,
        alice: generateDhPublicValue(parameters, a),
        bob: generateDhPublicValue(parameters, b),
      });
      setStage('calculated');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The exchange could not be calculated.');
    }
  }

  function deriveSecrets() {
    if (!exchange || stage !== 'exchanged') return;

    const { parameters, alice, bob } = exchange;
    setError('');
    try {
      setShared({
        alice: deriveDhSharedSecret(parameters, alice.exponent, bob.result),
        bob: deriveDhSharedSecret(parameters, bob.exponent, alice.result),
      });
      setStage('derived');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The shared secrets could not be derived.');
    }
  }

  function field(name: keyof Fields) {
    return (
      <label className="lab-field">
        <span>{fieldLabels[name]}</span>
        <input type="text" inputMode="numeric" spellCheck={false} autoComplete="off"
          value={fields[name]} onChange={(event) => updateField(name, event.target.value)} />
      </label>
    );
  }

  const sent = stage === 'exchanged' || stage === 'derived';
  const match = shared && shared.alice.result === shared.bob.result;

  return (
    <article className="site-width lab-page dh-lab">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/key-exchange">Key exchange index</a>
        <h1>Diffie–Hellman</h1>
        <p className="lab-deck">Alice and Bob exchange two public numbers. See how each works independently to reach one shared secret.</p>
      </header>

      <form className="dh-workbench" onSubmit={calculate} noValidate>
        <fieldset className="dh-parameters">
          <legend>Public parameters</legend>
          <div className="dh-parameter-inputs">{field('p')}{field('g')}</div>
          <p className="dh-hint">Use a prime from 5 to 10,000 and a generator of its nonzero remainders.</p>
        </fieldset>

        <div className="dh-exchange">
          <section className="dh-participant" aria-labelledby="dh-alice">
            <h2 id="dh-alice">Alice</h2>
            <span className="dh-visibility">Private</span>
            {field('a')}
            <ParticipantResults name="Alice" publicTrace={exchange?.alice} sharedTrace={shared?.alice} />
          </section>

          <section className="dh-channel" data-exchange-stage={stage} aria-labelledby="dh-channel-title">
            <h2 id="dh-channel-title">Public channel</h2>
            <div className="dh-route">
              <span>Alice to Bob</span>
              <div className="dh-track">
                {sent && exchange && <span className="dh-packet">A = {exchange.alice.result.toString()}</span>}
              </div>
            </div>
            <div className="dh-route dh-route--reverse">
              <span>Bob to Alice</span>
              <div className="dh-track">
                {sent && exchange && <span className="dh-packet">B = {exchange.bob.result.toString()}</span>}
              </div>
            </div>
            <p className="dh-hint">Only the public results A and B travel on this simulated channel.</p>
          </section>

          <section className="dh-participant" aria-labelledby="dh-bob">
            <h2 id="dh-bob">Bob</h2>
            <span className="dh-visibility">Private</span>
            {field('b')}
            <ParticipantResults name="Bob" publicTrace={exchange?.bob} sharedTrace={shared?.bob} />
          </section>
        </div>

        <div className="lab-actions dh-actions">
          <button className={stage === 'draft' ? 'lab-button' : 'lab-button lab-button--quiet'} type="submit">Calculate public values</button>
          <button className={stage === 'calculated' ? 'lab-button' : 'lab-button lab-button--quiet'} type="button"
            onClick={() => setStage('exchanged')} disabled={stage !== 'calculated'}>Exchange public values</button>
          <button className={stage === 'exchanged' ? 'lab-button' : 'lab-button lab-button--quiet'} type="button"
            onClick={deriveSecrets} disabled={stage !== 'exchanged'}>Derive shared secrets</button>
          <button className="lab-button lab-button--quiet" type="button"
            onClick={() => { setFields(example); clearResults(); }}>Reset exchange</button>
        </div>
        {error && <p className="lab-error" role="alert">{error}</p>}
        <p className="dh-stage-feedback" role="status">
          {stage === 'calculated' && 'Public values ready to exchange.'}
          {stage === 'exchanged' && 'Both public values exchanged. Each participant can now derive the secret.'}
          {stage === 'derived' && (match ? 'Alice and Bob independently derived the same secret.' : 'The derived values differ.')}
        </p>
      </form>

      {exchange && (
        <section className="dh-calculations" aria-labelledby="dh-calculations-title">
          <h2 id="dh-calculations-title" className="lab-section-title">Follow the calculations</h2>
          <details className="dh-trace">
            <summary>Why the generator works</summary>
            <p className="dh-hint">For every prime factor r of p − 1, the power g<sup>(p−1)/r</sup> must give a remainder other than 1.</p>
            <ul className="dh-generator-checks">
              {exchange.parameters.generatorChecks.map(({ primeFactor, power }) => (
                <li className="lab-equation" key={primeFactor.toString()}>
                  r = {primeFactor.toString()}: {power.base.toString()}<sup>{power.exponent.toString()}</sup>
                  {' mod '}{power.modulus.toString()} = {power.result.toString()} ≠ 1
                </li>
              ))}
            </ul>
          </details>
          <PowerTrace heading="Alice calculates A" trace={exchange.alice} />
          <PowerTrace heading="Bob calculates B" trace={exchange.bob} />
          {shared && (
            <>
              <PowerTrace heading="Alice derives the private shared secret" trace={shared.alice} />
              <PowerTrace heading="Bob derives the private shared secret" trace={shared.bob} />
            </>
          )}
        </section>
      )}

      <aside className="lab-note dh-authentication">
        <h2>Why authentication matters</h2>
        <p>
          Matching secrets prove the calculations agree. They give Alice and Bob no assurance about who supplied
          the public values. A protocol such as TLS authenticates the exchange to bind it to the intended peer.
          This local simulation uses small groups for teaching.
        </p>
      </aside>
      <LearningNotes content={learning} />
    </article>
  );
}
