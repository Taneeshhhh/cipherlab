import { useRef, useState } from 'react';
import { decodeHex } from '../../crypto/aes';
import { describeModeBlocks, encryptAesMode, gcmInitialCounter, verifyGcmTag, type AesMode } from '../../crypto/aesModes';
import { bytesToHex } from '../../crypto/hashing';
import { LearningNotes } from '../learning/LearningNotes';
import { HexOutput } from './HexOutput';
import { ImagePattern } from './ImagePattern';
import '../workbench/workbench.css';
import './symmetric.css';

const sampleBlock = '6bc1bee22e409f96e93d7e117393172a';
const samplePlaintext = `${sampleBlock}\n${sampleBlock}`;
const sampleKey = '2b7e151628aed2a6abf7158809cf4f3c';
const sampleParameters = {
  ECB: '', CBC: '000102030405060708090a0b0c0d0e0f',
  CTR: 'f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff', GCM: '000102030405060708090a0b',
};
const modeNotes = {
  ECB: 'Encrypt each block independently. Identical blocks produce identical ciphertext under the same key. This educational operation uses whole blocks.',
  CBC: 'XOR the first plaintext block with the IV. Each later block uses the preceding ciphertext block. Web Crypto adds PKCS#7 padding before encryption.',
  CTR: 'Encrypt a different counter block for each position, then XOR that key stream with plaintext. This exercise increments the rightmost 32 bits.',
  GCM: 'Encrypt with a counter-mode stream and authenticate the ciphertext and associated data with a tag. This exercise uses a 12-byte nonce and a 16-byte tag.',
};
const modeEquations = {
  ECB: 'Cᵢ = AESₖ(Pᵢ)',
  CBC: 'Cᵢ = AESₖ(Pᵢ ⊕ Cᵢ₋₁), with C₀ = IV',
  CTR: 'Cᵢ = Pᵢ ⊕ AESₖ(counterᵢ)',
  GCM: 'Cᵢ = Pᵢ ⊕ AESₖ(inc₃₂ⁱ(J₀))',
};
const parameterLabels = { ECB: '', CBC: 'IV (hex)', CTR: 'Counter block (hex)', GCM: 'Nonce (hex)' };

type ModeResult = Awaited<ReturnType<typeof encryptAesMode>> & {
  blocks: ReturnType<typeof describeModeBlocks>;
  key: Uint8Array;
  parameter: Uint8Array;
  aad: Uint8Array;
};
type ModePhase = { label: string; bytes?: Uint8Array };

function DiagramLine({ phases }: { phases: readonly ModePhase[] }) {
  return (
    <ol className="mode-line">
      {phases.map(({ label, bytes }) => (
        <li key={label}>
          <span>{label}</span>
          {bytes && <code>{bytesToHex(bytes)}</code>}
        </li>
      ))}
    </ol>
  );
}

function BlockDiagram({ mode, result }: { mode: AesMode; result: ModeResult }) {
  const [index, setIndex] = useState(0);
  const row = result.blocks[index];
  if (!row) return <p className="lab-note">{mode === 'GCM' ? 'No message blocks. GCM can still authenticate the associated data.' : 'No message blocks to inspect.'}</p>;

  const counter = mode === 'CTR' || mode === 'GCM';
  const base: ModePhase[] = [
    { label: 'Plaintext block', bytes: row.block },
    { label: counter ? 'XOR with stream' : 'AES encrypts this block', bytes: counter ? undefined : row.aesInput },
    { label: 'Ciphertext block', bytes: row.output },
  ];
  const dependency = mode === 'CBC' ? (index === 0 ? 'IV' : `Previous ciphertext, block ${index}`) : 'Counter for this block';

  return (
    <div className="mode-block-inspector">
      <div className="lab-field mode-block-selector">
        <label htmlFor="mode-block">Inspect block</label>
        <select id="mode-block" value={index} onChange={(event) => setIndex(Number(event.currentTarget.value))}>
          {result.blocks.map((_, position) => <option key={position} value={position}>{position + 1} of {result.blocks.length}</option>)}
        </select>
      </div>
      {row.dependency && (
        <DiagramLine phases={[
          { label: dependency, bytes: row.dependency },
          { label: counter ? 'AES encrypts counter' : 'XOR with plaintext' },
          { label: counter ? 'Key stream used' : 'AES input after XOR', bytes: counter ? row.mask ?? undefined : row.aesInput },
        ]} />
      )}
      <DiagramLine phases={base} />
      {counter && row.dependency && (
        <p className="lab-note">Counter suffix <code>{bytesToHex(row.dependency.subarray(12))}</code> · increments in the rightmost 32 bits.</p>
      )}
    </div>
  );
}

export default function ModeLab() {
  const [mode, setMode] = useState<AesMode>('ECB');
  const [key, setKey] = useState(sampleKey);
  const [plaintext, setPlaintext] = useState(samplePlaintext);
  const [parameter, setParameter] = useState('');
  const [aad, setAad] = useState('');
  const [result, setResult] = useState<ModeResult | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [verification, setVerification] = useState('');
  const revision = useRef(0);
  const verificationAttempt = useRef(0);

  function clear() {
    revision.current++;
    setResult(null);
    setPending(false);
    setMessage('');
    setVerification('');
  }

  function freshParameter() {
    clear();
    try {
      const random = globalThis.crypto.getRandomValues(new Uint8Array(mode === 'CBC' ? 16 : 12));
      const bytes = mode === 'CTR' ? new Uint8Array(16) : random;
      if (mode === 'CTR') bytes.set(random);
      setParameter(bytesToHex(bytes));
    } catch {
      setMessage('Random values are unavailable in this browser context.');
    }
  }

  async function run(values = { key, plaintext, parameter, aad }) {
    clear();
    const version = revision.current;
    setPending(true);
    try {
      const input = {
        key: decodeHex(values.key, 'AES-128 key', 16),
        plaintext: decodeHex(values.plaintext, 'Plaintext'),
        parameter: mode === 'ECB' ? new Uint8Array() : decodeHex(values.parameter, parameterLabels[mode], mode === 'GCM' ? 12 : 16),
        aad: mode === 'GCM' ? decodeHex(values.aad, 'Associated data') : new Uint8Array(),
      };
      if (input.plaintext.length > 256 || input.aad.length > 256) throw new RangeError('Keep plaintext and associated data at 256 bytes or less for the block diagram.');
      const encrypted = await encryptAesMode(mode, input);
      if (revision.current === version) {
        setResult({ ...input, ...encrypted, blocks: describeModeBlocks(mode, input.plaintext, encrypted.ciphertext, input.parameter) });
      }
    } catch (cause) {
      if (revision.current === version) setMessage(cause instanceof Error ? cause.message : 'Encryption could not finish.');
    } finally {
      if (revision.current === version) setPending(false);
    }
  }

  async function checkTag(modify: boolean) {
    if (!result?.tag) return;
    const version = revision.current;
    const attempt = ++verificationAttempt.current;
    const tag = result.tag.slice();
    if (modify) tag[0] ^= 1;
    try {
      const accepted = await verifyGcmTag(result.key, result.parameter, result.aad, result.ciphertext, tag);
      if (revision.current === version && verificationAttempt.current === attempt) {
        setVerification(`${modify ? 'Modified' : 'Original'} tag ${accepted ? 'accepted' : 'rejected'} by Web Crypto.`);
      }
    } catch (cause) {
      if (revision.current === version && verificationAttempt.current === attempt) {
        setVerification(cause instanceof Error ? cause.message : 'Tag verification could not finish.');
      }
    }
  }

  return (
    <article className="site-width lab-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/symmetric">Symmetric cryptography index</a>
        <h1>Block cipher modes</h1>
        <p className="lab-deck">Trace what each AES block depends on. Compare independent blocks, chaining, and counters, then check how a GCM tag authenticates the result.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="mode-inspector-title">
        <form className="workbench-controls" onSubmit={(event) => { event.preventDefault(); void run(); }} autoComplete="off">
          <div className="lab-field">
            <label htmlFor="mode-select">Mode</label>
            <select id="mode-select" value={mode} onChange={(event) => {
              const next = event.currentTarget.value as AesMode;
              setMode(next); setParameter(sampleParameters[next]); clear();
            }}>
              {(Object.keys(modeNotes) as AesMode[]).map((entry) => <option key={entry}>{entry}</option>)}
            </select>
          </div>
          <div className="lab-field">
            <label htmlFor="mode-message">Plaintext (hex)</label>
            <textarea id="mode-message" rows={3} spellCheck={false} value={plaintext} onChange={(event) => { setPlaintext(event.currentTarget.value); clear(); }} />
          </div>
          <div className="lab-field">
            <label htmlFor="mode-key">AES-128 key (hex)</label>
            <input id="mode-key" spellCheck={false} value={key} onChange={(event) => { setKey(event.currentTarget.value); clear(); }} />
          </div>
          {mode !== 'ECB' && (
            <>
              <div className="lab-field">
                <label htmlFor="mode-parameter">{parameterLabels[mode]}</label>
                <input id="mode-parameter" spellCheck={false} value={parameter} onChange={(event) => { setParameter(event.currentTarget.value); clear(); }} />
              </div>
              <div className="lab-actions">
                <button type="button" className="lab-button lab-button--quiet" onClick={freshParameter}>Generate fresh {mode === 'CBC' ? 'IV' : 'nonce'}</button>
              </div>
            </>
          )}
          {mode === 'GCM' && (
            <div className="lab-field">
              <label htmlFor="mode-aad">Associated data (optional hex)</label>
              <input id="mode-aad" spellCheck={false} value={aad} onChange={(event) => { setAad(event.currentTarget.value); clear(); }} />
            </div>
          )}
          <p className="lab-note">Use synthetic inputs. Preset IVs and nonces are fixed for comparison. Real CBC requires an unpredictable IV. CTR counter blocks and GCM nonces must stay unique under each key.</p>
          <div className="lab-actions">
            <button className="lab-button" type="submit" disabled={pending}>{pending ? 'Encrypting…' : 'Encrypt blocks'}</button>
            <button type="button" className="lab-button lab-button--quiet" onClick={() => {
              const sample = { plaintext: samplePlaintext, key: sampleKey, parameter: sampleParameters[mode], aad: '' };
              setPlaintext(sample.plaintext); setKey(sample.key); setParameter(sample.parameter); setAad(sample.aad);
              void run(sample);
            }}>Load example</button>
          </div>
          {message && <p className="lab-error" role="alert">{message}</p>}
        </form>
        <div className="workbench-stage" aria-busy={pending}>
          <h2 id="mode-inspector-title" className="lab-section-title">{mode} block dependencies</h2>
          <p className="lab-note">{modeNotes[mode]}</p>
          <p className="lab-equation">{modeEquations[mode]}</p>
          {result && (
            <>
              <div>
                <p className="lab-note">Ciphertext (hex)</p>
                <HexOutput label="Mode ciphertext" bytes={result.ciphertext} fallback="Empty ciphertext" />
              </div>
              {mode === 'CTR' && <p className="lab-note">Nonce prefix <code>{bytesToHex(result.parameter.subarray(0, 12))}</code></p>}
              {mode === 'GCM' && <p className="lab-note">Initial block J₀ = nonce ∥ 00000001 = <code>{bytesToHex(gcmInitialCounter(result.parameter))}</code>. Payload starts at J₀ + 1.</p>}
              <BlockDiagram key={revision.current} mode={mode} result={result} />
              {result.tag && (
                <div className="mode-tag">
                  <h3>Authentication tag</h3>
                  <output className="lab-equation" aria-label="GCM authentication tag">{bytesToHex(result.tag)}</output>
                  <p className="lab-equation">Tag = AESₖ(J₀) ⊕ GHASHₕ(AAD, C), with H = AESₖ(0¹²⁸)</p>
                  <p className="lab-note">Web Crypto authenticates the ciphertext and associated data. Try changing one bit of the tag before verification.</p>
                  <div className="lab-actions">
                    <button type="button" className="lab-button lab-button--quiet" onClick={() => void checkTag(false)}>Verify original tag</button>
                    <button type="button" className="lab-button lab-button--quiet" onClick={() => void checkTag(true)}>Verify modified tag</button>
                  </div>
                  <p role="status">{verification}</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>
      <ImagePattern />
      <LearningNotes content={{
        Intuition: { paragraphs: ['A mode decides how to use the same block operation on a longer message. Think of CBC passing a result to the next block, or CTR giving every block its own numbered input.'] },
        Mathematics: { paragraphs: ['ECB applies AES directly. CBC applies AES after XOR with the IV or previous ciphertext. CTR and GCM encrypt counters and use the output as an XOR stream. GCM combines that confidentiality with a tag derived from the associated data and ciphertext.'] },
        Research: {
          paragraphs: [
            'Confidentiality limits who can read the message. Authenticated encryption also allows a receiver to detect modifications. Use an established authenticated mode for new applications.',
            'DES became a US standard in 1977 and used a 56-bit effective key. Triple DES applied the DES operation three times as a transitional replacement. NIST withdrew DES in 2005 and its Triple DES recommendation in 2024.',
          ],
          references: [
            { title: 'NIST SP 800-38A · ECB, CBC, and CTR', href: 'https://csrc.nist.gov/pubs/sp/800/38/a/final' },
            { title: 'NIST SP 800-38D · Galois/Counter Mode', href: 'https://csrc.nist.gov/pubs/sp/800/38/d/final' },
            { title: 'NIST · Withdrawal of the Triple DES recommendation', href: 'https://csrc.nist.gov/news/2023/nist-to-withdraw-sp-800-67-rev-2' },
          ],
        },
      }} />
    </article>
  );
}
