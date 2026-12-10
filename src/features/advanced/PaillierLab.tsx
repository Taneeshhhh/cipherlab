import { useState } from 'react';
import { gcd } from '../../crypto/numberTheory';
import { randomBelow } from '../../crypto/demoRandom';
import { addPaillier, decryptPaillier, encryptPaillier, generatePaillierKeys } from '../../crypto/paillier';
import { LearningNotes } from '../learning/LearningNotes';
import '../labs.css';
import './advanced.css';

export default function PaillierLab() {
  const [primePair, setPrimePair] = useState('7,11');
  const [left, setLeft] = useState('12');
  const [right, setRight] = useState('19');
  const [keys, setKeys] = useState<ReturnType<typeof generatePaillierKeys>>();
  const [encrypted, setEncrypted] = useState<ReturnType<typeof encryptPaillier>[]>();
  const [sum, setSum] = useState<bigint>();
  const [opened, setOpened] = useState<ReturnType<typeof decryptPaillier>>();
  const [error, setError] = useState('');
  const n = keys?.publicKey.n;
  function clear() { setEncrypted(undefined); setSum(undefined); setOpened(undefined); setError(''); }
  function generate() {
    const [p, q] = primePair.split(',').map(BigInt);
    clear();
    setKeys(generatePaillierKeys(p, q));
  }
  function encrypt() {
    if (!keys) return;
    clear();
    try {
      const { n } = keys.publicKey;
      setEncrypted([left, right].map((value) => {
        if (!/^\d{1,4}$/.test(value)) throw new RangeError(`Use whole numbers from 0 to ${n - 1n}.`);
        let r: bigint;
        do r = BigInt(randomBelow(Number(n - 1n))) + 1n; while (gcd(r, n) !== 1n);
        return encryptPaillier(keys.publicKey, BigInt(value), r);
      }));
    } catch (problem) { setError((problem as Error).message); }
  }
  const expected = opened && n !== undefined ? (BigInt(left) + BigInt(right)) % n : undefined;
  return (
    <article className="site-width lab-page advanced-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/privacy">Privacy-preserving computing</a>
        <h1>Computation on encrypted data</h1>
        <p className="lab-deck">An evaluator can total two sealed values. Follow the ciphertext across the boundary and check the answer with the owner’s key.</p>
      </header>
      <section className="advanced-workbench" aria-labelledby="paillier-title">
        <div className="advanced-heading">
          <div><h2 className="lab-section-title" id="paillier-title">Paillier addition</h2>
            <p className="lab-note">Actual educational ciphertext · small keys make the arithmetic inspectable.</p></div>
          <div className="lab-actions">
            <label className="lab-field">Example primes<select value={primePair} onChange={(event) => {
              setPrimePair(event.currentTarget.value); setKeys(undefined); clear();
            }}><option value="7,11">7 and 11</option><option value="11,13">11 and 13</option><option value="13,17">13 and 17</option></select></label>
            <button className="lab-button" type="button" onClick={generate}>Generate example keys</button>
          </div>
        </div>
        {keys && <details className="advanced-keys"><summary>Inspect public and private parameters</summary>
          <p className="lab-equation">Public · n = {String(n)} · g = {String(keys.publicKey.g)}</p>
          <p className="lab-equation">Owner only · λ = {String(keys.privateKey.lambda)} · μ = {String(keys.privateKey.mu)}</p>
        </details>}
        <div className="privacy-flow">
          <div className="privacy-station">
            <h3>Owner seals</h3>
            <div className="privacy-fields">
              <label className="lab-field">Plaintext A<input inputMode="numeric" value={left} maxLength={4} onChange={(e) => { setLeft(e.target.value); clear(); }} /></label>
              <label className="lab-field">Plaintext B<input inputMode="numeric" value={right} maxLength={4} onChange={(e) => { setRight(e.target.value); clear(); }} /></label>
            </div>
            <p className="lab-note">{n ? `Use 0 to ${n - 1n}. Each encryption samples a fresh randomizer.` : 'Generate example keys to set the plaintext range.'}</p>
            <button type="button" className="lab-button" disabled={!keys} onClick={encrypt}>Encrypt values</button>
          </div>
          <div className="privacy-station privacy-station--evaluator">
            <h3>Evaluator adds</h3>
            <p className="lab-note">Ciphertext and public parameters only.</p>
            <dl className="advanced-values">
              <div><dt>Ciphertext A</dt><dd><output aria-label="Ciphertext A">{encrypted ? String(encrypted[0].ciphertext) : '—'}</output></dd></div>
              <div><dt>Ciphertext B</dt><dd><output aria-label="Ciphertext B">{encrypted ? String(encrypted[1].ciphertext) : '—'}</output></dd></div>
              <div><dt>Combined ciphertext</dt><dd><output aria-label="Combined ciphertext">{sum === undefined ? '—' : String(sum)}</output></dd></div>
            </dl>
            <button type="button" className="lab-button" disabled={!encrypted || !keys} onClick={() => {
              if (keys && encrypted) { setSum(addPaillier(keys.publicKey, encrypted[0].ciphertext, encrypted[1].ciphertext)); setOpened(undefined); }
            }}>Add encrypted values</button>
          </div>
          <div className="privacy-station">
            <h3>Owner opens</h3>
            <p className="lab-note">The private key recovers the total in the plaintext range.</p>
            <output className="privacy-result" aria-label="Decrypted sum">{opened ? String(opened.plaintext) : '—'}</output>
            <button type="button" className="lab-button" disabled={sum === undefined} onClick={() => {
              if (keys && sum !== undefined) setOpened(decryptPaillier(keys.privateKey, sum));
            }}>Decrypt total</button>
            {opened && <p className="lab-note" role="status">
              {opened.plaintext === expected ? 'Matches expected' : 'Differs from expected'} ({left} + {right}) mod {String(n)} = {String(expected)}.
            </p>}
          </div>
        </div>
        {error && <p className="lab-error" role="alert">{error}</p>}
        {encrypted && <details className="advanced-keys"><summary>Inspect the modular arithmetic</summary>
          {encrypted.map((item, index) => <p className="lab-equation" key={index}>c{index + 1} = {String(item.encoded)} × {String(item.randomized)} mod {String(n! ** 2n)} = {String(item.ciphertext)}</p>)}
          {sum !== undefined && <p className="lab-equation">c₁ × c₂ mod {String(n! ** 2n)} = {String(sum)}</p>}
          {opened && <p className="lab-equation">c^λ mod n² = {String(opened.power)} · L(u) = {String(opened.lValue)} · L(u)μ mod n = {String(opened.plaintext)}</p>}
        </details>}
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['Imagine a clerk who can combine two sealed contributions without reading them. The holder of the private key opens only the combined result. Here ciphertext means the number produced by encryption.'] },
        Mathematics: { paragraphs: ['Set n = pq, g = n + 1, λ = lcm(p − 1, q − 1) and μ = λ⁻¹ mod n. Encryption computes c = gᵐ rⁿ mod n² for a fresh uniform unit r modulo n. Multiplying ciphertexts adds the underlying messages modulo n. Decryption applies L(u) = (u − 1)/n to c^λ mod n² and multiplies by μ modulo n.'] },
        Research: {
          paragraphs: ['Paillier supports private addition and multiplication by a known scalar. It lacks a general operation for multiplying two hidden messages, which makes it partially homomorphic. Its security rests on composite residuosity assumptions with suitable parameters. The deliberately tiny keys and inspectable data provide no confidentiality. Homomorphic evaluation is malleable by design.'],
          references: [{ title: 'Paillier (1999) · Public-Key Cryptosystems Based on Composite Degree Residuosity Classes', href: 'https://www.cs.tau.ac.il/~fiat/crypt07/papers/Pai99pai.pdf' }],
        },
      }} />
    </article>
  );
}
