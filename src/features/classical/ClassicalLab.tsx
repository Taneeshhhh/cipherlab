import { useState } from 'react';
import { transformCipher, type Cipher, type Direction } from '../../crypto/classical';
import { CalculationSteps } from '../workbench/CalculationSteps';
import { LearningNotes } from '../learning/LearningNotes';
import '../workbench/workbench.css';

type CipherLesson = {
  title: string;
  context: string;
  convention: string;
  message: string;
  fields: readonly [label: string, value: string][];
};

const lessons: Record<Cipher, CipherLesson> = {
  caesar: {
    title: 'Caesar cipher',
    context: 'Roman accounts describe Julius Caesar replacing each letter with one a fixed distance away.',
    convention: 'A is 0 and Z is 25. Add the shift to encrypt and subtract it to decrypt.',
    message: 'HELLO', fields: [['Shift', '3']],
  },
  affine: {
    title: 'Affine cipher',
    context: 'An affine cipher is a monoalphabetic substitution. It generalizes the Caesar shift by multiplying each letter index before shifting it.',
    convention: 'Encrypt with ax + b modulo 26. Decrypt by subtracting b and multiplying by the inverse of a.',
    message: 'AFFINE CIPHER', fields: [['Multiplier a', '5'], ['Shift b', '8']],
  },
  vigenere: {
    title: 'Vigenère cipher',
    context: 'Polyalphabetic ciphers used several substitution alphabets to disguise letter frequencies. In this version a repeating keyword selects the shifts.',
    convention: 'Advance the keyword once per retained letter. Add the key index to encrypt and subtract it to decrypt.',
    message: 'ATTACK AT DAWN', fields: [['Keyword', 'LEMON']],
  },
  playfair: {
    title: 'Playfair cipher',
    context: 'Charles Wheatstone devised this pair-based cipher in the nineteenth century. Lyon Playfair promoted its use.',
    convention: 'The square combines I and J. Encryption inserts X between repeated letters or at the end of an incomplete pair, using Q if the letter is already X. Decryption retains fillers.',
    message: 'HIDE THE GOLD IN THE TREE STUMP', fields: [['Keyword', 'PLAYFAIR EXAMPLE']],
  },
  hill: {
    title: 'Hill cipher',
    context: 'Lester Hill introduced a matrix-based substitution in 1929. This exercise uses a two-letter block and a 2 × 2 key.',
    convention: 'Multiply a column vector of two letter indices by the key modulo 26. Decryption uses the inverse key matrix. A final X pads an odd-length message and is retained on decryption.',
    message: 'HELP', fields: [['Matrix row 1, column 1', '3'], ['Matrix row 1, column 2', '3'], ['Matrix row 2, column 1', '2'], ['Matrix row 2, column 2', '5']],
  },
  'rail-fence': {
    title: 'Rail-fence transposition',
    context: 'Transposition ciphers conceal a message by changing the order of its symbols. The rail fence uses a repeating zigzag route.',
    convention: 'Write letters along the zigzag, then read the rails from top to bottom. Decryption writes letters back into those positions.',
    message: 'WE ARE DISCOVERED FLEE AT ONCE', fields: [['Number of rails (2–8)', '3']],
  },
};

const cipherIds = Object.keys(lessons) as Cipher[];

export default function ClassicalLab() {
  const [cipher, setCipher] = useState<Cipher>('caesar');
  const [direction, setDirection] = useState<Direction>('encrypt');
  const [message, setMessage] = useState(lessons.caesar.message);
  const [keys, setKeys] = useState(lessons.caesar.fields.map(([, value]) => value));
  const [exampleRun, setExampleRun] = useState(0);
  const lesson = lessons[cipher];
  const stepKey = JSON.stringify([cipher, direction, message, keys, exampleRun]);
  let report: ReturnType<typeof transformCipher> | undefined;
  let error = '';
  try {
    report = transformCipher(cipher, message, keys, direction);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Check the cipher inputs.';
  }

  function loadExample(next: Cipher) {
    setExampleRun((run) => run + 1);
    setCipher(next);
    setDirection('encrypt');
    setMessage(lessons[next].message);
    setKeys(lessons[next].fields.map(([, value]) => value));
  }

  function reverse() {
    if (!report?.output) return;
    setMessage(report.output);
    setDirection(direction === 'encrypt' ? 'decrypt' : 'encrypt');
  }

  return (
    <article className="site-width lab-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/classical">Classical cryptography index</a>
        <h1>Classical cryptography</h1>
        <p className="lab-deck">Follow a single letter, a pair, or a position through a historical cipher. Edit the message or key to see the transformation live.</p>
        <p className="lab-note">Historical teaching ciphers. Unsuitable for modern security.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="classical-lesson-title">
        <div className="workbench-controls">
          <div className="lab-field">
            <label htmlFor="classical-cipher">Cipher</label>
            <select id="classical-cipher" value={cipher} onChange={(event) => loadExample(event.target.value as Cipher)}>
              {cipherIds.map((id) => <option key={id} value={id}>{lessons[id].title}</option>)}
            </select>
          </div>
          <div className="workbench-direction" role="group" aria-label="Cipher direction">
            {(['encrypt', 'decrypt'] as const).map((mode) => (
              <button className={mode === direction ? 'lab-button' : 'lab-button lab-button--quiet'} type="button" key={mode}
                aria-pressed={mode === direction} onClick={() => setDirection(mode)}>{mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}</button>
            ))}
          </div>
          <div className="lab-field">
            <label htmlFor="classical-message">{direction === 'encrypt' ? 'Plaintext' : 'Ciphertext'}</label>
            <textarea id="classical-message" rows={3} spellCheck={false} autoComplete="off" value={message}
              aria-describedby="classical-message-hint" onChange={(event) => setMessage(event.target.value)} />
            <p id="classical-message-hint" className="lab-note">Up to 256 A–Z letters. Spaces, accents, and punctuation are omitted.</p>
          </div>
          <div className="workbench-fields">
            {lesson.fields.map(([label], index) => (
              <label className="lab-field" key={label}>
                <span>{label}</span>
                <input value={keys[index] ?? ''} autoComplete="off" spellCheck={false}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setKeys((previous) => previous.map((key, position) => position === index ? value : key));
                  }} />
              </label>
            ))}
          </div>
          <div className="lab-actions">
            <button type="button" className="lab-button lab-button--quiet" onClick={() => loadExample(cipher)}>Load example</button>
            <button type="button" className="lab-button lab-button--quiet" disabled={!report?.output} onClick={reverse}>Use output as input</button>
          </div>
        </div>
        <div className="workbench-stage">
          <h2 id="classical-lesson-title" className="lab-section-title">{lesson.title}</h2>
          <p className="lab-note">{lesson.convention}</p>
          {error && <p className="lab-error" role="alert">{error}</p>}
          {report && (
            <>
              <p className="lab-note">Prepared input <code>{report.prepared || 'empty'}</code></p>
              <output className="workbench-result" aria-label={direction === 'encrypt' ? 'Ciphertext result' : 'Plaintext result'}>
                {report.output || '—'}
              </output>
              {report.diagram && (
                <figure className="workbench-matrix">
                  <div className="workbench-matrix-scroll" tabIndex={0} role="region" aria-label={report.diagram.label}>
                    <table aria-label={report.diagram.label}>
                      <tbody>
                        {report.diagram.rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)}
                      </tbody>
                    </table>
                  </div>
                  <figcaption>{report.diagram.label}</figcaption>
                </figure>
              )}
              <CalculationSteps key={stepKey} steps={report.steps.map(({ input, output, calculation }) =>
                `${input} → ${output} · ${calculation}`)} />
            </>
          )}
        </div>
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['Substitution ciphers replace symbols. Transposition ciphers rearrange their positions. Both operations can be followed one step at a time.'] },
        Mathematics: { paragraphs: ['A reversible key transformation assigns a unique destination to every possible input block. A Hill matrix or affine multiplier that merges two inputs loses information needed for decryption.'] },
        Research: {
          paragraphs: [lesson.context],
          references: [{ title: 'MIT Press Reader · A history of cryptography', href: 'https://thereader.mitpress.mit.edu/a-history-of-cryptography-from-the-spartans-to-the-fbi/' }],
        },
      }} />
    </article>
  );
}
