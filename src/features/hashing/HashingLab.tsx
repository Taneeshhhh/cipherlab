import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import {
  bytesToBinary, bytesToHex, compareBits, flipBit, inputBitDistance, sha256Bytes, type BitComparisonResult, type Sha256Digest,
} from '../../crypto/hashing';
import { IntegrityGuide } from '../integrity/IntegrityGuide';
import { LearningNotes } from '../learning/LearningNotes';
import type { LearningContent } from '../learning/content';
import './hashing.css';

const example = { a: 'abc', b: 'abb' };
const columns = 16;
const encoder = new TextEncoder();

const notes = {
  Intuition: {
    paragraphs: ['A digest is a fixed-size fingerprint of a message. A small edit can produce a very different fingerprint. The one-bit example changes the last ASCII character from c to b.'],
    terminology: [{ term: 'Avalanche effect', definition: 'A small input change typically changes roughly half of the output bits. The exact count varies across inputs.' }],
  },
  Mathematics: {
    paragraphs: ['UTF-8 converts each message to bytes before Web Crypto computes its SHA-256 digest. The lab compares the resulting bit strings with XOR. A position contributes 1 to the Hamming distance exactly when its two bits differ.'],
  },
  Research: {
    paragraphs: [
      'Encryption uses a key to allow the original message to be recovered. SHA-256 produces a fixed-length digest for comparison. Authentication requires a construction such as HMAC or a digital signature.',
      'Web Crypto runs locally in a secure context and exposes the final digest. The comparison shows its actual output bits.',
      'MD5 and SHA-1 are historical hash functions with practical collisions. A collision lets two distinct messages share a digest, so both algorithms are unsuitable where collision resistance matters, including new digital signatures.',
    ],
    references: [
      { title: 'NIST FIPS 180-4 · Secure Hash Standard', href: 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final' },
      { title: 'RFC 6151 · MD5 security considerations', href: 'https://www.rfc-editor.org/rfc/rfc6151.html' },
      { title: 'NIST · Transition away from SHA-1', href: 'https://csrc.nist.gov/news/2022/nist-transitioning-away-from-sha-1-for-all-apps' },
    ],
  },
} satisfies LearningContent;

type ComparisonRun = {
  inputs: { left: Uint8Array<ArrayBuffer>; right: Uint8Array<ArrayBuffer> };
} & (
  | { status: 'ready'; left: Sha256Digest; right: Sha256Digest; comparison: BitComparisonResult }
  | { status: 'error'; message: string }
);

function MessageColumn({ label, text, bytes, onChange, digest }: {
  label: 'A' | 'B';
  text: string;
  bytes: Uint8Array;
  onChange?: (value: string) => void;
  digest?: Sha256Digest;
}) {
  const fieldId = `hash-message-${label}`;
  const [showBinary, setShowBinary] = useState(false);
  const preview = bytesToHex(bytes.subarray(0, 12)).match(/.{2}/g)?.join(' ');

  return (
    <div className="hash-message">
      {onChange ? <div className="lab-field">
        <label htmlFor={fieldId}>Message {label}</label>
        <textarea id={fieldId} rows={3} value={text} onChange={(event) => onChange(event.target.value)} spellCheck={false} autoComplete="off" />
      </div> : <p className="hash-generated"><strong>Message B</strong><br />A copy of A with one bit inverted.</p>}
      <p className="hash-bytes"><strong>{onChange ? 'UTF-8' : 'Raw bytes'}</strong> {bytes.length} {bytes.length === 1 ? 'byte' : 'bytes'} · <code>{preview || 'empty'}{bytes.length > 12 ? ' …' : ''}</code></p>
      <div className="hash-digest">
        <span>SHA-256 digest {label}</span>
        <output aria-label={`SHA-256 digest ${label}`} aria-live="off">{digest ? (showBinary ? digest.binary.match(/.{8}/g)?.join(' ') : digest.hex) : '—'}</output>
      </div>
      <button className="lab-button lab-button--quiet" type="button" aria-pressed={showBinary} aria-label={`Binary digest ${label}`}
        onClick={() => setShowBinary(!showBinary)}>Binary</button>
    </div>
  );
}

function BitMatrix({ comparison }: { comparison: BitComparisonResult }) {
  const [selected, setSelected] = useState(0);
  const active = comparison.bits[selected];

  function moveSelection(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const start = index - index % columns;
    const end = start + columns - 1;
    let target = index;
    switch (event.key) {
      case 'ArrowUp': target = Math.max(index % columns, index - columns); break;
      case 'ArrowDown': target = Math.min(comparison.totalBits - columns + index % columns, index + columns); break;
      case 'ArrowLeft': target = Math.max(start, index - 1); break;
      case 'ArrowRight': target = Math.min(end, index + 1); break;
      case 'Home': target = event.ctrlKey ? 0 : start; break;
      case 'End': target = event.ctrlKey ? comparison.totalBits - 1 : end; break;
      default: return;
    }
    event.preventDefault();
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-bit-index="${target}"]`)?.focus();
  }

  return (
    <div className="hash-figure">
      <div className="hash-map">
        <p id="hash-map-help" className="lab-note">Select a position to inspect its XOR. Use the arrow keys to move.</p>
        <div className="hash-legend"><span>· Same bit</span><span>× Changed bit</span></div>
        <div className="hash-matrix" role="group" aria-label="256-bit comparison" aria-describedby="hash-map-help">
          {comparison.bits.map(({ index, changed }) => (
            <button
              type="button"
              key={index}
              className={changed ? 'hash-bit hash-bit--changed' : 'hash-bit'}
              data-bit-index={index}
              aria-label={`Bit ${index + 1}, ${changed ? 'changed' : 'same'}`}
              aria-pressed={selected === index}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)}
              onFocus={() => setSelected(index)}
              onKeyDown={(event) => moveSelection(event, index)}
            >
              <span aria-hidden="true">{changed ? '×' : '·'}</span>
            </button>
          ))}
        </div>
        <div className="hash-touch-picker">
          <label htmlFor="hash-bit-picker">Bit position</label>
          <input id="hash-bit-picker" type="range" min={1} max={comparison.totalBits} value={selected + 1}
            onChange={(event) => setSelected(event.target.valueAsNumber - 1)} />
        </div>
      </div>
      <div className="hash-readout">
        <div className="hash-metric" role="status">
          <span className="hash-count">{comparison.hammingDistance}<span> / {comparison.totalBits}</span></span>
          <p>Hamming distance · {comparison.changedBitPercentage.toFixed(2)}% changed</p>
          <meter min={0} max={100} value={comparison.changedBitPercentage} aria-label="Percentage of digest bits changed" />
          <div className="hash-scale" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
        </div>
        <div className="hash-bit-detail">
          <p>Bit {active.index + 1} · byte {active.byteIndex + 1}, position {active.bitInByte + 1} from the left</p>
          <p className="lab-equation" data-testid="hash-xor">
            {active.left} ⊕ {active.right} = {Number(active.changed)} <span>· {active.changed ? 'changed' : 'same'}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HashingLab() {
  const [messages, setMessages] = useState(example);
  const [bit, setBit] = useState<number | null>(null);
  const [run, setRun] = useState<ComparisonRun | null>(null);
  const [exampleRun, setExampleRun] = useState(0);
  const [exampleLoaded, setExampleLoaded] = useState(false);
  const { a, b } = messages;
  const leftBytes = useMemo(() => encoder.encode(a), [a]);
  const selected = bit === null || leftBytes.length === 0 ? null : Math.min(bit, leftBytes.length * 8 - 1);
  const inputs = useMemo(() => ({
    left: leftBytes,
    right: selected === null ? encoder.encode(b) : flipBit(leftBytes, selected),
  }), [leftBytes, b, selected]);
  const distance = useMemo(() => inputBitDistance(inputs.left, inputs.right), [inputs]);
  const current = run?.inputs === inputs ? run : null;
  const result = current?.status === 'ready' ? current : null;

  useEffect(() => {
    let cancelled = false;
    void Promise.all([sha256Bytes(inputs.left), sha256Bytes(inputs.right)]).then(([left, right]) => {
      if (!cancelled) setRun({ inputs, status: 'ready', left, right, comparison: compareBits(left.bytes, right.bytes) });
    }).catch((error: unknown) => {
      if (!cancelled) setRun({ inputs, status: 'error', message: error instanceof Error ? error.message : 'SHA-256 could not finish.' });
    });
    return () => { cancelled = true; };
  }, [inputs]);

  return (
    <div className="site-width lab-page hashing-lab">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/integrity">Integrity and authenticity</a>
        <h1>SHA-256</h1>
        <p className="lab-deck">Change a message by one bit and watch its fingerprint scatter. Both messages are hashed locally as you type.</p>
      </header>
      <section className="hash-inputs" aria-labelledby="hash-inputs-title">
        <div className="hash-section-header">
          <h2 className="lab-section-title" id="hash-inputs-title">Messages and digests</h2>
          <div className="lab-actions">
            <button type="button" className="lab-button lab-button--quiet" onClick={() => {
              setBit(null); setMessages(example);
              setExampleRun((version) => version + 1); setExampleLoaded(true);
            }}>Load one-bit example</button>
            <button type="button" className="lab-button lab-button--quiet" onClick={() => {
              setExampleLoaded(false); setBit(null); setMessages({ a, b: a });
            }}>Match messages</button>
            <button type="button" className="lab-button lab-button--quiet" aria-pressed={bit !== null}
              disabled={bit === null && leftBytes.length === 0} onClick={() => {
                setExampleLoaded(false); setBit(bit === null ? leftBytes.length * 8 - 1 : null);
              }}>Flip an input bit</button>
          </div>
        </div>
        <div className="hash-input-distance" data-flipping={selected !== null}>
          {exampleLoaded && result && <p className="lab-note" role="status">One-bit example loaded. The last bit of the third byte differs.</p>}
          <p className="lab-note">{distance === null ? 'Input bit distance requires equal byte lengths.'
            : `Input distance · ${distance} of ${inputs.left.length * 8} bits changed`}</p>
          {selected !== null && <div className="hash-bit-flip">
            <label htmlFor="hash-input-bit">Input bit to flip</label>
            <input id="hash-input-bit" type="range" min={1} max={leftBytes.length * 8} value={selected + 1}
              aria-valuetext={`Bit ${selected + 1}, byte ${Math.floor(selected / 8) + 1}`}
              onChange={(event) => setBit(event.currentTarget.valueAsNumber - 1)} />
            <p className="lab-equation">Bit {selected + 1} · byte {Math.floor(selected / 8) + 1}<br />
              {bytesToBinary(inputs.left.subarray(selected >> 3, (selected >> 3) + 1))} → {bytesToBinary(inputs.right.subarray(selected >> 3, (selected >> 3) + 1))}
            </p>
          </div>}
          {bit !== null && selected === null && <p className="lab-note">Enter a message in A to select a bit.</p>}
        </div>
        <div className="hash-split">
          <MessageColumn key={`a-${exampleRun}`} label="A" text={a} bytes={inputs.left} digest={result?.left} onChange={(value) => {
            setExampleLoaded(false); setMessages((previous) => ({ ...previous, a: value }));
          }} />
          <MessageColumn key={`b-${exampleRun}`} label="B" text={b} bytes={inputs.right} digest={result?.right}
            onChange={selected === null ? (value) => {
              setExampleLoaded(false); setMessages((previous) => ({ ...previous, b: value }));
            } : undefined} />
        </div>
      </section>
      <IntegrityGuide />
      <section className="hash-avalanche" aria-labelledby="hash-avalanche-title" aria-busy={current === null}>
        <h2 className="lab-section-title" id="hash-avalanche-title">Avalanche map</h2>
        <p className="lab-equation">Distance = Σ (bit A ⊕ bit B)</p>
        {result && <BitMatrix key={exampleRun} comparison={result.comparison} />}
        {current?.status === 'error' && <p className="lab-error" role="alert">{current.message}</p>}
        {current === null && <p className="hash-pending lab-note" role="status">Computing both digests…</p>}
      </section>
      <LearningNotes content={notes} />
    </div>
  );
}
