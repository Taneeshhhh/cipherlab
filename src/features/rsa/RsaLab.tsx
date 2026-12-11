import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { EDUCATIONAL_PRIME_MAX, isPrime, type ModularPowerTrace } from '../../crypto/numberTheory';
import { decryptRsa, encryptRsa, generateRsaKeys, type RsaKeyGeneration } from '../../crypto/rsa';
import { LearningNotes } from '../learning/LearningNotes';
import { rsaNotes } from '../learning/rsaNotes';
import { PowerTrace } from './PowerTrace';
import './rsa.css';

const examples = [
  { label: 'Two primes and one message', inputs: rsaNotes.Mathematics.examples[0].inputs },
  { label: 'Smaller numbers', inputs: { p: '11', q: '17', e: '7', m: '42' } },
];

const keyFields = [
  { name: 'p', label: 'Prime p' },
  { name: 'q', label: 'Prime q' },
  { name: 'e', label: 'Public exponent e' },
] as const;

type KeyField = (typeof keyFields)[number]['name'];
type KeyError = { message: string; fields: readonly KeyField[] };

const maxInputDigits = (EDUCATIONAL_PRIME_MAX ** 2n - 1n).toString().length;

function parseWholeNumber(text: string, label: string) {
  const trimmed = text.trim();
  const digits = trimmed.replace(/^0+(?=\d)/, '');
  if (!/^\d+$/.test(digits)) throw new RangeError(`${label} must be a whole decimal number.`);
  if (digits.length > maxInputDigits) throw new RangeError(`${label} is outside the teaching range.`);
  return BigInt(digits);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Enter values within the teaching range.';
}

function deriveKey(inputs: (typeof examples)[number]['inputs']) {
  return generateRsaKeys(
    parseWholeNumber(inputs.p, 'Prime p'),
    parseWholeNumber(inputs.q, 'Prime q'),
    parseWholeNumber(inputs.e, 'Public exponent e'),
  );
}

function invalidKeyFields(inputs: (typeof examples)[number]['inputs']): readonly KeyField[] {
  const numbers = {} as Record<KeyField, bigint>;
  for (const { name, label } of keyFields) {
    try {
      numbers[name] = parseWholeNumber(inputs[name], label);
    } catch {
      return [name];
    }
  }
  const badPrimes = (['p', 'q'] as const).filter((name) => {
    const value = numbers[name];
    return value < 3n || value > EDUCATIONAL_PRIME_MAX || !isPrime(value);
  });
  if (badPrimes.length) return badPrimes;
  return numbers.p === numbers.q ? ['p', 'q'] : ['e'];
}

function KeyDerivation({ keys }: { keys: RsaKeyGeneration }) {
  const { p, q, n, totient, publicKey: { e }, privateKey: { d }, inverse: { euclid } } = keys;

  return (
    <div className="rsa-key-result">
      <dl className="rsa-key-values">
        <div>
          <dt>Modulus n</dt>
          <dd>
            <span className="rsa-value" data-testid="rsa-modulus">{n.toString()}</span>
            <span className="lab-equation">{p.toString()} × {q.toString()}</span>
          </dd>
        </div>
        <div>
          <dt>Totient φ(n)</dt>
          <dd>
            <span className="rsa-value" data-testid="rsa-totient">{totient.toString()}</span>
            <span className="lab-equation">({p.toString()} − 1) × ({q.toString()} − 1)</span>
          </dd>
        </div>
        <div>
          <dt>Private exponent d</dt>
          <dd>
            <span className="rsa-value" data-testid="rsa-private-exponent">{d.toString()}</span>
            <span className="lab-equation">{e.toString()}<sup>−1</sup> mod {totient.toString()}</span>
          </dd>
        </div>
      </dl>
      <dl className="rsa-key-pairs">
        <div><dt>Public key (n, e)</dt><dd>({n.toString()}, {e.toString()})</dd></div>
        <div><dt>Private key (n, d)</dt><dd>({n.toString()}, {d.toString()})</dd></div>
      </dl>
      <details className="rsa-euclid" open>
        <summary>Extended Euclid derivation</summary>
        <ol aria-label="Euclidean algorithm steps">
          {euclid.steps.map((step, index) => (
            <li key={index} className="lab-equation">
              {step.dividend.remainder.toString()} = {step.quotient.toString()} × {step.divisor.remainder.toString()} + {step.remainder.remainder.toString()}
            </li>
          ))}
        </ol>
        <p className="lab-equation">{euclid.gcd.toString()} = ({euclid.x.toString()}) × {e.toString()} + ({euclid.y.toString()}) × {totient.toString()}</p>
        <p>Since the greatest common divisor is 1, the coefficient of e gives its inverse after reduction modulo φ(n).</p>
        <p className="lab-equation">d = ({euclid.x.toString()}) mod {totient.toString()} = {d.toString()}</p>
      </details>
    </div>
  );
}

type Operation = { kind: 'Encryption' | 'Decryption'; trace: ModularPowerTrace };

export default function RsaLab() {
  const [inputs, setInputs] = useState(examples[0].inputs);
  const [selectedExample, setSelectedExample] = useState('0');
  const [keys, setKeys] = useState<RsaKeyGeneration>();
  const [encryption, setEncryption] = useState<ModularPowerTrace>();
  const [decryption, setDecryption] = useState<ModularPowerTrace>();
  const [operation, setOperation] = useState<Operation>();
  const [operationId, setOperationId] = useState(0);
  const [keyError, setKeyError] = useState<KeyError>();
  const [messageError, setMessageError] = useState('');
  const keyForm = useRef<HTMLFormElement>(null);
  const keyErrorId = useId();

  useEffect(() => {
    const firstInvalid = keyError?.fields[0];
    if (!firstInvalid) return;
    const field = keyForm.current?.elements.namedItem(firstInvalid);
    if (field instanceof HTMLInputElement) field.focus();
  }, [keyError]);

  function clearMessageResults() {
    setEncryption(undefined);
    setDecryption(undefined);
    setOperation(undefined);
    setMessageError('');
  }

  function clearKeys() {
    setKeys(undefined);
    setKeyError(undefined);
    clearMessageResults();
  }

  function changeKey(field: KeyField, value: string) {
    setInputs((current) => ({ ...current, [field]: value }));
    clearKeys();
  }

  function resetToExample(index: number) {
    const example = examples[index].inputs;
    setSelectedExample(String(index));
    setInputs(example);
    clearKeys();
    return example;
  }

  function loadExample(index: number) {
    const example = resetToExample(index);
    try {
      const pair = deriveKey(example);
      const encrypted = encryptRsa(parseWholeNumber(example.m, 'Plaintext m'), pair.publicKey);
      setKeys(pair);
      setEncryption(encrypted);
      setDecryption(decryptRsa(encrypted.result, pair.privateKey));
      selectOperation('Encryption', encrypted);
    } catch (error) {
      setKeyError({ message: errorMessage(error), fields: [] });
    }
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearKeys();
    try {
      setKeys(deriveKey(inputs));
    } catch (error) {
      setKeyError({ message: errorMessage(error), fields: invalidKeyFields(inputs) });
    }
  }

  function encrypt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!keys) return;
    clearMessageResults();
    try {
      const trace = encryptRsa(parseWholeNumber(inputs.m, 'Plaintext m'), keys.publicKey);
      setEncryption(trace);
      selectOperation('Encryption', trace);
    } catch (error) {
      setMessageError(errorMessage(error));
    }
  }

  function decrypt() {
    if (!keys || !encryption) return;
    try {
      const trace = decryptRsa(encryption.result, keys.privateKey);
      setDecryption(trace);
      setMessageError('');
      selectOperation('Decryption', trace);
    } catch (error) {
      setMessageError(errorMessage(error));
    }
  }

  function selectOperation(kind: Operation['kind'], trace: ModularPowerTrace) {
    setOperation({ kind, trace });
    setOperationId((id) => id + 1);
  }

  return (
    <article className="site-width lab-page rsa-lab">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/asymmetric">Asymmetric cryptography</a>
        <h1>RSA</h1>
        <p className="lab-deck">Build a public key from two primes. Then use the private exponent to recover the number you encrypted.</p>
        <p className="lab-note">Teaching simulation. The numbers are small and the RSA operations are raw. Production RSA encryption uses a standardized scheme such as RSA-OAEP.</p>
      </header>

      <section className="rsa-station" aria-labelledby="rsa-key-title">
        <div>
          <h2 id="rsa-key-title" className="lab-section-title">1. Generate the keys</h2>
          <form ref={keyForm} onSubmit={generate} autoComplete="off" noValidate>
            <div className="rsa-fields">
              {keyFields.map(({ name, label }) => {
                const invalid = keyError?.fields.includes(name);
                return (
                  <label className="lab-field" key={name}>
                    <span>{label}</span>
                    <input name={name} inputMode="numeric" spellCheck={false} value={inputs[name]}
                      aria-invalid={invalid || undefined} aria-describedby={invalid ? keyErrorId : undefined}
                      onChange={(event) => changeKey(name, event.target.value)} />
                  </label>
                );
              })}
            </div>
            <p className="rsa-hint">Choose distinct odd primes from 3 to {EDUCATIONAL_PRIME_MAX.toLocaleString('en-US')}. Choose e between 1 and φ(n), exclusive, with gcd(e, φ(n)) = 1.</p>
            {keyError && <p id={keyErrorId} className="lab-error" role="alert">{keyError.message}</p>}
            <div className="lab-actions">
              <button className="lab-button" type="submit">Generate keys</button>
              <button className="lab-button lab-button--quiet" type="button" onClick={() => resetToExample(0)}>Reset</button>
            </div>
          </form>
          <div className="rsa-presets">
            <label className="lab-field">
              <span>Example preset</span>
              <select value={selectedExample} onChange={(event) => setSelectedExample(event.target.value)}>
                {examples.map(({ label }, index) => <option key={label} value={String(index)}>{label}</option>)}
              </select>
            </label>
            <button className="lab-button lab-button--quiet" type="button" onClick={() => loadExample(Number(selectedExample))}>Load example</button>
          </div>
        </div>
        <div className="rsa-derivation">
          <h3>Key derivation</h3>
          <p className="sr-only" role="status">
            {keys && `Keys generated. Modulus ${keys.n}, totient ${keys.totient}, private exponent ${keys.privateKey.d}.`}
          </p>
          {keys ? <KeyDerivation keys={keys} /> : (
            <div className="rsa-key-placeholder">
              <p className="lab-equation">n = p × q</p>
              <p className="lab-equation">φ(n) = (p − 1)(q − 1)</p>
              <p className="lab-equation">d ≡ e<sup>−1</sup> mod φ(n)</p>
              <p>Generate keys to see these formulas evaluated and trace the inverse.</p>
            </div>
          )}
        </div>
      </section>

      <section className="rsa-station rsa-message" aria-labelledby="rsa-message-title">
        <div>
          <h2 id="rsa-message-title" className="lab-section-title">2. Send a number</h2>
          <form onSubmit={encrypt} autoComplete="off" noValidate>
            <label className="lab-field">
              <span>Plaintext m</span>
              <input inputMode="numeric" spellCheck={false} value={inputs.m} onChange={(event) => {
                const value = event.target.value;
                setInputs((current) => ({ ...current, m: value }));
                clearMessageResults();
              }} />
            </label>
            <p className="rsa-hint">Use an integer from 0 to {keys ? (keys.n - 1n).toString() : 'n − 1'}.</p>
            {messageError && <p className="lab-error" role="alert">{messageError}</p>}
            <div className="lab-actions">
              <button className="lab-button" type="submit" disabled={!keys}>Encrypt</button>
              <button className="lab-button lab-button--quiet" type="button" onClick={decrypt} disabled={!encryption}>Decrypt</button>
            </div>
          </form>
        </div>
        <dl className="rsa-flow" aria-label="Message transformation" aria-live="polite">
          <div>
            <dt>Plaintext</dt>
            <dd>
              <span className="rsa-value">{encryption?.base.toString() ?? '—'}</span>
              <span className="lab-equation">m</span>
            </dd>
          </div>
          <div data-active={operation?.kind === 'Encryption'}>
            <dt>Ciphertext</dt>
            <dd>
              <span className="rsa-value" data-testid="rsa-ciphertext">{encryption?.result.toString() ?? '—'}</span>
              <span className="lab-equation">m<sup>e</sup> mod n</span>
            </dd>
          </div>
          <div data-active={operation?.kind === 'Decryption'}>
            <dt>Recovered message</dt>
            <dd>
              <span className="rsa-value" data-testid="rsa-recovered">{decryption?.result.toString() ?? '—'}</span>
              <span className="lab-equation">c<sup>d</sup> mod n</span>
            </dd>
          </div>
        </dl>
      </section>

      {operation && (
        <section className="rsa-power-section" aria-labelledby="rsa-power-title">
          <div className="rsa-power-heading">
            <h2 className="lab-section-title" id="rsa-power-title">{operation.kind} trace</h2>
            <div className="lab-actions" role="group" aria-label="Operation traces">
              <button className="lab-button lab-button--quiet" type="button" aria-pressed={operation.kind === 'Encryption'} disabled={!encryption} onClick={() => {
                if (encryption) selectOperation('Encryption', encryption);
              }}>Show encryption trace</button>
              <button className="lab-button lab-button--quiet" type="button" aria-pressed={operation.kind === 'Decryption'} disabled={!decryption} onClick={() => {
                if (decryption) selectOperation('Decryption', decryption);
              }}>Show decryption trace</button>
            </div>
          </div>
          <PowerTrace key={operationId} trace={operation.trace} />
        </section>
      )}

      <LearningNotes content={rsaNotes} />
    </article>
  );
}
