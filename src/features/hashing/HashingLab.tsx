import { useEffect, useState, type KeyboardEvent } from 'react';
import { bytesToHex, compareBits, sha256, type BitComparisonResult, type Sha256Digest } from '../../crypto/hashing';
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
    ],
    references: [{ title: 'NIST FIPS 180-4 · Secure Hash Standard', href: 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final' }],
  },
} satisfies LearningContent;

type ComparisonRun = {
  a: string;
  b: string;
} & (
  | { status: 'ready'; left: Sha256Digest; right: Sha256Digest; comparison: BitComparisonResult }
  | { status: 'error'; message: string }
);

function MessageColumn({ label, text, onChange, digest }: {
  label: 'A' | 'B';
  text: string;
  onChange: (value: string) => void;
  digest?: Sha256Digest;
}) {
  const fieldId = `hash-message-${label}`;
  const bytes = encoder.encode(text);
  const preview = bytesToHex(bytes.subarray(0, 12)).match(/.{2}/g)?.join(' ');

  return (
    <div className="hash-message">
      <div className="lab-field">
        <label htmlFor={fieldId}>Message {label}</label>
        <textarea id={fieldId} rows={3} value={text} onChange={(event) => onChange(event.target.value)} spellCheck={false} autoComplete="off" />
      </div>
      <p className="hash-bytes"><strong>UTF-8</strong> {bytes.length} {bytes.length === 1 ? 'byte' : 'bytes'} · <code>{preview || 'empty'}{bytes.length > 12 ? ' …' : ''}</code></p>
      <div className="hash-digest">
        <span>SHA-256 digest {label}</span>
        <output aria-label={`SHA-256 digest ${label}`} aria-live="off">{digest?.hex ?? '—'}</output>
      </div>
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
  const [run, setRun] = useState<ComparisonRun | null>(null);
  const { a, b } = messages;
  const current = run?.a === a && run.b === b ? run : null;
  const result = current?.status === 'ready' ? current : null;

  useEffect(() => {
    let cancelled = false;
    void Promise.all([sha256(a), sha256(b)]).then(([left, right]) => {
      if (!cancelled) setRun({ a, b, status: 'ready', left, right, comparison: compareBits(left.bytes, right.bytes) });
    }).catch((error: unknown) => {
      if (!cancelled) setRun({ a, b, status: 'error', message: error instanceof Error ? error.message : 'SHA-256 could not finish.' });
    });
    return () => { cancelled = true; };
  }, [a, b]);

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
            <button type="button" className="lab-button lab-button--quiet" onClick={() => setMessages(example)}>Load one-bit example</button>
            <button type="button" className="lab-button lab-button--quiet" onClick={() => setMessages(({ a: message }) => ({ a: message, b: message }))}>Match messages</button>
          </div>
        </div>
        <div className="hash-split">
          <MessageColumn label="A" text={a} digest={result?.left} onChange={(value) => setMessages((previous) => ({ ...previous, a: value }))} />
          <MessageColumn label="B" text={b} digest={result?.right} onChange={(value) => setMessages((previous) => ({ ...previous, b: value }))} />
        </div>
      </section>
      <section className="hash-avalanche" aria-labelledby="hash-avalanche-title" aria-busy={current === null}>
        <h2 className="lab-section-title" id="hash-avalanche-title">Avalanche map</h2>
        <p className="lab-equation">Distance = Σ (bit A ⊕ bit B)</p>
        {result && <BitMatrix comparison={result.comparison} />}
        {current?.status === 'error' && <p className="lab-error" role="alert">{current.message}</p>}
        {current === null && <p className="hash-pending lab-note" role="status">Computing both digests…</p>}
      </section>
      <LearningNotes content={notes} />
    </div>
  );
}
