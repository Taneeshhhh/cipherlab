import { useState } from 'react';
import { authenticateText, generateHmacKey, generateSignatureKeys, verifyText, type SignatureScheme } from '../../crypto/authentication';
import { bytesToHex } from '../../crypto/hashing';
import '../labs.css';
import '../workbench/workbench.css';
import './integrity.css';

type Method = SignatureScheme | 'HMAC';
type Keys = { sender: CryptoKey; receiver: CryptoKey; fingerprint?: string };
type Proof = { bytes: Uint8Array<ArrayBuffer>; message: string };
const example = 'The archive opens at 09:00.';

export function AuthenticationWorkbench({ method }: { method: Method }) {
  const [keys, setKeys] = useState<Keys>();
  const [proof, setProof] = useState<Proof>();
  const [message, setMessage] = useState(example);
  const [received, setReceived] = useState(example);
  const [verdict, setVerdict] = useState<boolean>();
  const [transfer, setTransfer] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const subtle = globalThis.crypto?.subtle;
  const shared = method === 'HMAC';
  const evidence = shared ? 'tag' : 'signature';
  const locked = busy !== '';
  const parameterLine = {
    'HMAC': 'HMAC-SHA-256 · 256-bit shared key',
    'RSA-PSS': 'RSA-PSS · RSA-2048 · SHA-256 · 32-byte salt',
    'ECDSA': 'ECDSA · P-256 · SHA-256',
  }[method];

  async function generate() {
    if (!subtle) return;
    setKeys(undefined);
    setProof(undefined);
    setVerdict(undefined);
    setError('');
    setBusy(shared ? 'Generating a shared key…' : 'Generating an example key pair…');
    try {
      if (method === 'HMAC') {
        const key = await generateHmacKey(subtle);
        setKeys({ sender: key, receiver: key });
      } else {
        const pair = await generateSignatureKeys(subtle, method);
        const encoded = await subtle.exportKey('spki', pair.publicKey);
        const fingerprint = bytesToHex(new Uint8Array(await subtle.digest('SHA-256', encoded)));
        setKeys({ sender: pair.privateKey, receiver: pair.publicKey, fingerprint });
      }
    } catch {
      setError('Web Crypto could not generate keys for this algorithm.');
    } finally {
      setBusy('');
    }
  }

  async function sign() {
    if (!subtle || !keys) return;
    setError('');
    setVerdict(undefined);
    setBusy(shared ? 'Computing the tag…' : 'Signing the message…');
    try {
      const bytes = await authenticateText(subtle, keys.sender, message);
      setProof({ bytes, message });
      setReceived(message);
      setTransfer((previous) => previous + 1);
    } catch {
      setError(`Web Crypto could not produce the ${evidence}.`);
    } finally {
      setBusy('');
    }
  }

  async function verify(value = received) {
    if (!subtle || !keys || !proof) return;
    setError('');
    setVerdict(undefined);
    setBusy(`Verifying the ${evidence}…`);
    setTransfer((previous) => previous + 1);
    try {
      setVerdict(await verifyText(subtle, keys.receiver, value, proof.bytes));
    } catch {
      setError('Web Crypto could not finish verification.');
    } finally {
      setBusy('');
    }
  }

  function editReceived(value: string) {
    setReceived(value);
    setVerdict(undefined);
    setError('');
  }

  return (
    <section className="integrity-workbench" aria-labelledby="integrity-workbench-title">
      <div className="integrity-heading">
        <div>
          <h2 className="lab-section-title" id="integrity-workbench-title">From sender to verifier</h2>
          <p className="lab-equation">{parameterLine}</p>
        </div>
        <button className="lab-button" type="button" disabled={!subtle || locked} onClick={generate}>
          {shared ? 'Generate shared key' : 'Generate example key pair'}
        </button>
      </div>
      {!subtle && <p className="lab-error" role="alert">This experiment requires Web Crypto in a secure context.</p>}
      <p role="status" className="lab-note integrity-key-state">{busy || (keys
        ? (shared ? 'Shared key ready at both stations.' : 'Key pair ready. The verifier uses the public key.')
        : 'Generate keys to begin.')}</p>
      {keys?.fingerprint && <p className="integrity-fingerprint"><span>Public key fingerprint · SHA-256 of SPKI</span><code>{keys.fingerprint}</code></p>}
      <div className="integrity-exchange">
        <div className="integrity-station">
          <h3>Sender</h3>
          <p className="integrity-role">{shared ? 'Shared secret key' : 'Private signing key'}</p>
          <label className="lab-field">Message to {shared ? 'authenticate' : 'sign'}
            <textarea rows={3} value={message} disabled={locked} spellCheck={false} autoComplete="off" onChange={(event) => {
              const text = event.currentTarget.value;
              setMessage(text);
              setProof(undefined);
              editReceived(text);
            }} />
          </label>
          <button className="lab-button" type="button" disabled={locked || !keys} onClick={sign}>{shared ? 'Compute tag' : 'Sign message'}</button>
        </div>
        <div className="integrity-transit">
          <span className="integrity-role">Public transfer</span>
          <svg className="integrity-line" viewBox="0 0 120 24" aria-hidden="true">
            <path d="M2 12H116" strokeDasharray="3 5" />
            {transfer > 0 && <path key={transfer} className="integrity-signal" d="M2 12H116" pathLength={100} />}
            <path d="m109 6 7 6-7 6" />
          </svg>
          <p>Message + {evidence}</p>
          {proof && <span className="lab-equation">{proof.bytes.length} {evidence} bytes</span>}
          <button className="lab-button lab-button--quiet integrity-tamper" type="button" disabled={locked || !proof}
            onClick={() => {
              const changed = received + '!';
              editReceived(changed);
              void verify(changed);
            }}>Tamper in transit</button>
        </div>
        <div className="integrity-station">
          <h3>Verifier</h3>
          <p className="integrity-role">{shared ? 'Same shared secret key' : 'Public verification key'}</p>
          <label className="lab-field">Received message
            <textarea rows={3} value={received} disabled={locked || !proof} spellCheck={false} autoComplete="off"
              onChange={(event) => editReceived(event.currentTarget.value)} />
          </label>
          <div className="lab-actions">
            <button className="lab-button" type="button" disabled={locked || !proof} onClick={() => void verify()}>Verify {evidence}</button>
            <button className="lab-button lab-button--quiet" type="button" disabled={locked || !proof}
              onClick={() => editReceived(received + '!')}>Modify received message</button>
            {proof && received !== proof.message && <button className="lab-button lab-button--quiet" type="button" disabled={locked}
              onClick={() => editReceived(proof.message)}>Restore original message</button>}
          </div>
        </div>
      </div>
      <p className="integrity-verdict" data-valid={verdict} role="status" aria-label="Verification result">
        <span key={verdict === undefined ? 'waiting' : String(verdict)} className={verdict === undefined ? undefined : 'lab-step-entry'}>
          {verdict === undefined ? (proof ? 'Ready to verify the received message.' : 'Verification result appears here.')
            : verdict ? 'Verification passed. The received bytes match the proof.' : 'Verification failed. This proof does not authenticate the received bytes.'}
        </span>
      </p>
      {error && <p className="lab-error" role="alert">{error}</p>}
      {proof && <details className="integrity-proof">
        <summary>Inspect {evidence} bytes</summary>
        {method === 'ECDSA' ? <dl>
          <div><dt>r · 32 bytes</dt><dd><code>{bytesToHex(proof.bytes.subarray(0, 32))}</code></dd></div>
          <div><dt>s · 32 bytes</dt><dd><code>{bytesToHex(proof.bytes.subarray(32))}</code></dd></div>
        </dl> : <code>{bytesToHex(proof.bytes)}</code>}
      </details>}
    </section>
  );
}
