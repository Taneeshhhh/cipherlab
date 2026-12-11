import { useState } from 'react';
import { compareBrowserEcdh } from '../../crypto/browserEcdh';
import { fieldOrbit, multiplyFieldPoint, type Point } from '../../crypto/ellipticCurve';
import { LearningNotes } from '../learning/LearningNotes';
import { CalculationSteps } from '../workbench/CalculationSteps';
import { formatPoint } from './CurvePlots';
import '../labs.css';
import '../workbench/workbench.css';
import './ecc.css';

const curve = { p: 17n, a: 2n, b: 2n };
const generator = { x: 5n, y: 1n };
const order = fieldOrbit(curve, generator).length;

function parsePrivate(value: string) {
  const number = /^\d{1,3}$/.test(value.trim()) ? Number(value) : 0;
  return number >= 1 && number < order ? BigInt(number) : null;
}

function Participant({ name, symbol, value, change, keyPoint, sharedPoint }: {
  name: string;
  symbol: string;
  value: string;
  change: (value: string) => void;
  keyPoint?: Point<bigint>;
  sharedPoint?: Point<bigint>;
}) {
  return (
    <div className="ecdh-participant">
      <h3>{name}</h3>
      <label className="lab-field">Private scalar {symbol}
        <input value={value} inputMode="numeric" maxLength={3} aria-invalid={parsePrivate(value) === null}
          onChange={(event) => change(event.currentTarget.value)} />
      </label>
      <dl>
        <div><dt className="ecc-tag">Public point</dt><dd>{keyPoint === undefined ? '—' : formatPoint(keyPoint)}</dd></div>
        <div><dt className="ecc-tag ecc-tag--private">Private result</dt><dd>{sharedPoint === undefined ? '—' : formatPoint(sharedPoint)}</dd></div>
      </dl>
    </div>
  );
}

function BrowserDemonstration() {
  const [state, setState] = useState<{ busy: boolean; message: string }>({ busy: false, message: '' });
  const supported = Boolean(globalThis.crypto?.subtle);
  async function run() {
    if (!supported) return;
    setState({ busy: true, message: 'Generating fresh keys…' });
    try {
      const comparison = await compareBrowserEcdh(globalThis.crypto.subtle);
      setState({ busy: false, message: comparison.matches
        ? `Both sides independently derived the same ${comparison.bits} bits.`
        : 'The two derivations produced different bytes.' });
    } catch {
      setState({ busy: false, message: 'Browser ECDH could not complete in this context.' });
    }
  }
  return (
    <section className="ecdh-standard" aria-labelledby="browser-ecdh">
      <div>
        <p className="ecc-tag">Web Crypto · P-256</p>
        <h2 id="browser-ecdh" className="lab-section-title">Run a standard exchange</h2>
        <p className="lab-note">Your browser generates fresh P-256 key pairs and compares both derivations locally. It shows the equality check and keeps the private keys and raw secret out of the readout.</p>
        <p className="lab-note">A real protocol authenticates the peers and feeds the raw ECDH output into a suitable key derivation function.</p>
      </div>
      <div>
        <button className="lab-button" type="button" disabled={!supported || state.busy} onClick={run}>Compare browser secrets</button>
        <p className="lab-note" role="status">{supported ? state.message : 'Web Crypto ECDH requires a secure browser context.'}</p>
      </div>
    </section>
  );
}

export default function EcdhLab() {
  const [a, setA] = useState('5');
  const [b, setB] = useState('7');
  const [stage, setStage] = useState(0);
  const alice = parsePrivate(a);
  const bob = parsePrivate(b);
  const valid = alice !== null && bob !== null;
  const aliceKey = stage >= 1 && valid ? multiplyFieldPoint(curve, generator, alice) : undefined;
  const bobKey = stage >= 1 && valid ? multiplyFieldPoint(curve, generator, bob) : undefined;
  const aliceSecret = stage === 3 && valid && bobKey ? multiplyFieldPoint(curve, bobKey.result, alice) : undefined;
  const bobSecret = stage === 3 && valid && aliceKey ? multiplyFieldPoint(curve, aliceKey.result, bob) : undefined;
  const match = aliceSecret && bobSecret
    && aliceSecret.result?.x === bobSecret.result?.x && aliceSecret.result?.y === bobSecret.result?.y;
  const trace = (actor: string, expression: string, report: NonNullable<typeof aliceKey>) => report.steps.map((step) =>
    `${actor} · ${expression} · bit ${step.bit} = ${Number(step.take)}. ${step.take ? 'Add' : 'Skip'} ${formatPoint(step.addend)}. Accumulator ${formatPoint(step.result)}.`);
  return (
    <article className="site-width lab-page ecc-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/key-exchange">Key exchange index</a>
        <h1>Elliptic curve Diffie–Hellman</h1>
        <p className="lab-deck">Alice and Bob exchange points in public. Each uses a private scalar to arrive at the same point independently.</p>
      </header>
      <section className="ecdh-exercise" aria-labelledby="toy-ecdh">
        <h2 className="lab-section-title" id="toy-ecdh">Two paths to one point</h2>
        <p className="lab-note">This local simulation uses an educational curve. Each participant chooses a private scalar from 1 to {order - 1}.</p>
        <p className="lab-equation"><span className="ecc-tag">Public parameters</span> y² ≡ x³ + 2x + 2 mod 17 · G = {formatPoint(generator)} · order {order}</p>
        <div className="ecdh-diagram">
          <Participant name="Alice" symbol="a" value={a} change={(value) => { setA(value); setStage(0); }}
            keyPoint={aliceKey?.result} sharedPoint={aliceSecret?.result} />
          <figure className="ecdh-channel" data-transmitted={stage >= 2}>
            <figcaption className="ecc-tag">Public channel</figcaption>
            <div aria-hidden="true" className="ecdh-rail"><span>{stage >= 2 ? 'A →' : '→'}</span></div>
            <div aria-hidden="true" className="ecdh-rail ecdh-rail--reverse"><span>{stage >= 2 ? '← B' : '←'}</span></div>
            <p role="status" className="lab-note">{stage >= 2 && aliceKey && bobKey
              ? `Bob received A = ${formatPoint(aliceKey.result)}. Alice received B = ${formatPoint(bobKey.result)}.`
              : 'Only public points travel.'}</p>
          </figure>
          <Participant name="Bob" symbol="b" value={b} change={(value) => { setB(value); setStage(0); }}
            keyPoint={bobKey?.result} sharedPoint={bobSecret?.result} />
        </div>
        {!valid && <p className="lab-error" role="alert">Enter a whole number from 1 to {order - 1} for each private scalar.</p>}
        <div className="lab-actions">
          <button className="lab-button" type="button" disabled={!valid || stage === 3}
            onClick={() => setStage(stage + 1)}>{['Generate public points', 'Exchange public points', 'Derive shared point', 'Shared point derived'][stage]}</button>
          <button className="lab-button lab-button--quiet" type="button" onClick={() => { setA('5'); setB('7'); setStage(0); }}>Reset example</button>
        </div>
        {aliceSecret && bobSecret && <output className="workbench-result" aria-label="ECDH result">
          {match ? `Shared point ${formatPoint(aliceSecret.result)}` : 'The derived points differ.'}
        </output>}
        {aliceKey && bobKey && <>
          <p className="lab-equation">{stage === 3 ? 'Alice computes aB. Bob computes bA. Both equal (ab)G.' : 'Alice computes A = aG. Bob computes B = bG.'}</p>
          <CalculationSteps key={stage === 3 ? 'secret' : 'public'} steps={
            aliceSecret && bobSecret ? [...trace('Alice', `${a}B`, aliceSecret), ...trace('Bob', `${b}A`, bobSecret)]
              : [...trace('Alice', `${a}G`, aliceKey), ...trace('Bob', `${b}G`, bobKey)]
          } />
        </>}
      </section>
      <BrowserDemonstration />
      <LearningNotes content={{
        Intuition: { paragraphs: ['Both people start with the same generator. Each applies their private multiplier, then applies it again to the point received from the other person.'] },
        Mathematics: { paragraphs: ['A = aG and B = bG. Alice computes aB = (ab)G. Bob computes bA = (ba)G. Because multiplication of the integers a and b commutes, the two results agree.'] },
        Research: {
          paragraphs: ['An attacker can replace unauthenticated public points in transit and establish a separate secret with each peer. TLS 1.3 can authenticate the handshake with signatures and a certificate chain. The educational field is small enough to exhaustively search.'],
          references: [
            { title: 'MDN · SubtleCrypto.deriveBits()', href: 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits' },
            { title: 'RFC 9846 · Elliptic Curve Diffie–Hellman in TLS 1.3', href: 'https://www.rfc-editor.org/rfc/rfc9846.html#section-7.4.2' },
          ],
        },
      }} />
    </article>
  );
}
