import { useState } from 'react';
import { randomBelow } from '../../crypto/demoRandom';
import { recoverSecret, shareCount, sharingPrime, splitSecret, type Share } from '../../crypto/shamir';
import { LearningNotes } from '../learning/LearningNotes';
import '../labs.css';
import '../workbench/workbench.css';
import './advanced.css';

export default function ShamirLab() {
  const [secret, setSecret] = useState('42');
  const [threshold, setThreshold] = useState(3);
  const [shares, setShares] = useState<Share[]>([]);
  const [selected, setSelected] = useState<bigint[]>([]);
  const [result, setResult] = useState<ReturnType<typeof recoverSecret>>();
  const [error, setError] = useState('');
  function clear() { setShares([]); setSelected([]); setResult(undefined); setError(''); }
  function deal() {
    clear();
    try {
      if (!/^\d{1,3}$/.test(secret)) throw new RangeError('Choose a whole number from 0 to 256.');
      const coefficients = Array.from({ length: threshold - 1 }, () => BigInt(randomBelow(Number(sharingPrime))));
      setShares(splitSecret(BigInt(secret), threshold, coefficients));
    } catch (problem) { setError((problem as Error).message); }
  }
  return (
    <article className="site-width lab-page advanced-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/advanced">Advanced cryptography</a><h1>Shamir’s secret sharing</h1>
        <p className="lab-deck">Give each custodian a share. Choose how many must work together to recover the original value.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="shamir-title">
        <div className="workbench-controls">
          <label className="lab-field">Secret (0–256)<input inputMode="numeric" maxLength={3} value={secret}
            onChange={(event) => { setSecret(event.currentTarget.value); clear(); }} /></label>
          <label className="lab-field">Threshold<select value={threshold}
            onChange={(event) => { setThreshold(Number(event.currentTarget.value)); clear(); }}>
            {[2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} of {shareCount}</option>)}
          </select></label>
          <div className="lab-actions"><button type="button" className="lab-button" onClick={deal}>Split secret</button></div>
        </div>
        <div className="workbench-stage">
          <h2 className="lab-section-title" id="shamir-title">The custodian’s table</h2>
          <p className="lab-note">Each share is a point on an unseen polynomial over the prime field modulo {String(sharingPrime)}. Select enough genuine shares to recover the value at x = 0.</p>
          {error && <p className="lab-error" role="alert">{error}</p>}
          {shares.length > 0 && <>
            <fieldset className="share-table">
              <legend>Shares for reconstruction</legend>
              {shares.map(({ x, y }) => <label key={String(x)}>
                <input type="checkbox" checked={selected.includes(x)} onChange={(event) => {
                  setSelected(event.currentTarget.checked ? [...selected, x] : selected.filter((value) => value !== x));
                  setResult(undefined);
                }} />
                <span>Share {String(x)}</span><code>({String(x)}, {String(y)})</code>
              </label>)}
            </fieldset>
            <p className="lab-note" role="status">{selected.length} selected · {threshold} needed</p>
            <button type="button" className="lab-button" disabled={selected.length < threshold}
              onClick={() => setResult(recoverSecret(shares.filter(({ x }) => selected.includes(x)), threshold))}>Recover secret</button>
          </>}
          {result && <>
            <output className="workbench-result" aria-label="Recovered secret">{String(result.secret)}</output>
            <details className="advanced-keys"><summary>Inspect Lagrange contributions</summary>
              {result.terms.map(({ x, y, weight, contribution }) =>
                <p className="lab-equation" key={String(x)}>Share {String(x)} · {String(y)} × {String(weight)} ≡ {String(contribution)} mod 257</p>)}
            </details>
          </>}
        </div>
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['Think of custodians holding pieces of authority. A single piece may be worthless on its own, while enough people working together can recover the whole secret.'] },
        Mathematics: { paragraphs: ['Choose t − 1 uniformly random coefficients and make the secret the constant term of a polynomial of degree at most t − 1. Evaluate it at five distinct nonzero field points. Reconstruction uses f(0) = Σ yᵢ ∏ⱼ≠ᵢ (−xⱼ)/(xᵢ − xⱼ), with division performed by modular inverses.'] },
        Research: {
          paragraphs: ['With fresh independent coefficients, fewer than t shares are compatible with every secret in the field. Plain Shamir sharing assumes genuine shares and provides no guarantee that a submitted share is authentic. This local exercise displays all shares with a small field for a single number.'],
          references: [{ title: 'Adi Shamir · How to Share a Secret', href: 'https://dspace.mit.edu/entities/publication/91c51bfc-5678-409c-80c5-44ce8fcdbadf' }],
        },
      }} />
    </article>
  );
}
