import { useState } from 'react';
import { FigureCaption } from '../../components/ui/FigureCaption';
import { decodeHex, mixCoefficients, multiplyAesBytes, traceAes128, type AesFrame, type RoundOperation } from '../../crypto/aes';
import { bytesToHex } from '../../crypto/hashing';
import { LearningNotes } from '../learning/LearningNotes';
import { HexOutput } from './HexOutput';
import '../workbench/workbench.css';
import './symmetric.css';

const example = {
  input: '00112233445566778899aabbccddeeff',
  key: '000102030405060708090a0b0c0d0e0f',
};

const operationNotes: Record<RoundOperation, string> = {
  Input: 'Read the input bytes down each column, then move to the next column.',
  SubBytes: 'Replace each byte independently through the AES substitution box.',
  ShiftRows: 'Rotate row r to the left by r positions, with rows counted from zero.',
  MixColumns: 'Mix the four bytes of each column using a fixed matrix over the AES finite field.',
  AddRoundKey: 'XOR each state byte with the byte in the same position of the round key.',
};

const byte = (value: number) => value.toString(16).padStart(2, '0');

function sourcePositions(operation: RoundOperation, index: number) {
  if (operation === 'ShiftRows') return [4 * ((Math.floor(index / 4) + index % 4) % 4) + index % 4];
  if (operation === 'MixColumns') return Array.from({ length: 4 }, (_, i) => index - index % 4 + i);
  return [index];
}

function cellCalculation(frame: AesFrame, previous: Uint8Array, key: Uint8Array, index: number) {
  const before = previous[index];
  const after = byte(frame.state[index]);
  switch (frame.operation) {
    case 'Input': return `Input byte ${index + 1} → ${after}`;
    case 'SubBytes': return `S-box[${byte(before)}] = ${after}`;
    case 'ShiftRows': return `Position ${sourcePositions(frame.operation, index)[0] + 1} → position ${index + 1}, byte ${after}`;
    case 'AddRoundKey': return `${byte(before)} ⊕ ${byte(key[index])} = ${after}`;
    case 'MixColumns': {
      const positions = sourcePositions(frame.operation, index);
      const coefficients = mixCoefficients[index % 4];
      const products = positions.map((position, row) => byte(multiplyAesBytes(previous[position], coefficients[row])));
      const inputs = positions.map((position, row) => `${byte(coefficients[row])}·${byte(previous[position])}`);
      return `${inputs.join(' ⊕ ')} = ${products.join(' ⊕ ')} = ${after}`;
    }
  }
}

function StateMatrix({ number, title, state, marks, onSelect }: {
  number: number;
  title: string;
  state: Uint8Array;
  marks: readonly number[];
  onSelect?: (index: number) => void;
}) {
  return (
    <figure className="aes-state">
      <FigureCaption number={number}>{title}</FigureCaption>
      <table aria-label={title}>
        <tbody>
          {[0, 1, 2, 3].map((row) => (
            <tr key={row}>
              {[0, 1, 2, 3].map((column) => {
                const index = column * 4 + row;
                const value = byte(state[index]);
                return (
                  <td key={column} data-marked={marks.includes(index)}>
                    {onSelect ? <button type="button" aria-label={`State row ${row + 1}, column ${column + 1}, ${value}`}
                      aria-pressed={marks.includes(index)} onClick={() => onSelect(index)}>{value}</button> : value}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function RoundExplorer({ trace }: { trace: ReturnType<typeof traceAes128> }) {
  const [position, setPosition] = useState(0);
  const [selected, setSelected] = useState(0);
  const [keyRound, setKeyRound] = useState(1);
  const frame = trace.frames[position];
  const previous = trace.frames[Math.max(0, position - 1)].state;
  const previousMarks = sourcePositions(frame.operation, selected);
  const expansion = trace.expansion.steps[keyRound - 1];
  const activeOperations = trace.frames.map(({ round, operation }, index) => ({ round, operation, index }))
    .filter(({ round }) => round === frame.round);
  const workingKey = trace.expansion.roundKeys[frame.round];
  const inputBytes = trace.frames[0].state;

  return (
    <>
      <h2 id="aes-explorer-title" className="lab-section-title">Round explorer</h2>
      <p className="aes-input-bytes lab-equation">Input bytes <span>{[...inputBytes].map(byte).join(' ')}</span></p>
      <div className="aes-round-tools">
        <div className="lab-field">
          <label htmlFor="aes-round">Round</label>
          <select id="aes-round" value={frame.round} onChange={(event) => {
            const round = Number(event.currentTarget.value);
            setPosition(trace.frames.findIndex((entry) => entry.round === round));
          }}>
            {Array.from({ length: 11 }, (_, round) => <option key={round} value={round}>{round === 0 ? '0 · Initial state' : round === 10 ? '10 · Final round' : round}</option>)}
          </select>
        </div>
        <div className="lab-actions" aria-label="Operations in this round">
          {activeOperations.map(({ operation, index }) => (
            <button key={index} type="button" className={index === position ? 'lab-button' : 'lab-button lab-button--quiet'}
              aria-pressed={index === position} onClick={() => setPosition(index)}>{operation}</button>
          ))}
        </div>
      </div>
      <p className="lab-note">{operationNotes[frame.operation]}</p>
      <div className="aes-state-pair">
        {position > 0 && <StateMatrix number={1} title="Before operation" state={previous} marks={previousMarks} />}
        <StateMatrix number={position === 0 ? 1 : 2} title={position === 0 ? 'Input state' : 'After operation'} state={frame.state} marks={[selected]} onSelect={setSelected} />
        {frame.operation === 'AddRoundKey' && <StateMatrix number={3} title="Round key" state={workingKey} marks={[selected]} />}
      </div>
      <div className="workbench-step" role="status">
        <p className="workbench-step-index">Round {frame.round} · {frame.operation} · step {position + 1} of {trace.frames.length}</p>
        <p className="lab-equation">{cellCalculation(frame, previous, workingKey, selected)}</p>
      </div>
      <div className="lab-actions">
        <button type="button" className="lab-button lab-button--quiet" disabled={position === 0} onClick={() => setPosition(position - 1)}>Previous operation</button>
        <button type="button" className="lab-button lab-button--quiet" disabled={position === trace.frames.length - 1} onClick={() => setPosition(position + 1)}>Next operation</button>
      </div>
      <details className="aes-key-expansion" open>
        <summary>Key expansion</summary>
        <p className="lab-note">Rotate the final word of the previous key, substitute its bytes, then XOR the round constant into its first byte. XOR that adjusted word into the first old word and carry each new word forward through XOR.</p>
        <div className="lab-field aes-key-select">
          <label htmlFor="aes-key-round">Expanded round key</label>
          <select id="aes-key-round" value={keyRound} onChange={(event) => setKeyRound(Number(event.currentTarget.value))}>
            {Array.from({ length: 11 }, (_, round) => <option key={round} value={round}>{round}</option>)}
          </select>
        </div>
        {expansion && (
          <dl className="aes-key-words">
            <div><dt>Last word</dt><dd>{bytesToHex(expansion.inputWord)}</dd></div>
            <div><dt>RotWord</dt><dd>{bytesToHex(expansion.rotated)}</dd></div>
            <div><dt>SubWord</dt><dd>{bytesToHex(expansion.substituted)}</dd></div>
            <div><dt>After Rcon {byte(expansion.constant)}</dt><dd>{bytesToHex(expansion.adjusted)}</dd></div>
          </dl>
        )}
        <output className="lab-equation aes-expanded-key" aria-label="Expanded round key bytes">{bytesToHex(trace.expansion.roundKeys[keyRound])}</output>
      </details>
    </>
  );
}

export default function AesLab() {
  const [inputs, setInputs] = useState(example);
  const [exampleRun, setExampleRun] = useState(0);
  let trace: ReturnType<typeof traceAes128> | undefined;
  let error = '';
  try {
    trace = traceAes128(decodeHex(inputs.input, 'Input block', 16), decodeHex(inputs.key, 'AES-128 key', 16));
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Check the hexadecimal inputs.';
  }

  return (
    <article className="site-width lab-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/symmetric">Symmetric cryptography index</a>
        <h1>AES-128</h1>
        <p className="lab-deck">Follow a sixteen-byte block as AES substitutes, shifts, mixes, and adds round-key material. Select a cell to see the byte calculation behind it.</p>
        <p className="lab-note">Educational encryption trace. It displays key material and is intended for classroom inputs.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="aes-explorer-title">
        <div className="workbench-controls">
          <div className="lab-field">
            <label htmlFor="aes-input">Input block (hex)</label>
            <textarea id="aes-input" rows={2} value={inputs.input} onChange={(event) => setInputs({ ...inputs, input: event.currentTarget.value })}
              autoComplete="off" spellCheck={false} />
          </div>
          <div className="lab-field">
            <label htmlFor="aes-key">AES-128 key (hex)</label>
            <textarea id="aes-key" rows={2} value={inputs.key} onChange={(event) => setInputs({ ...inputs, key: event.currentTarget.value })}
              autoComplete="off" spellCheck={false} />
          </div>
          <div className="lab-actions">
            <button type="button" className="lab-button lab-button--quiet" onClick={() => {
              setInputs(example);
              setExampleRun((run) => run + 1);
            }}>Load NIST example</button>
          </div>
          <div>
            <p className="lab-note">AES-128 ciphertext</p>
            <HexOutput label="AES-128 ciphertext" bytes={trace?.ciphertext} />
          </div>
        </div>
        <div className="workbench-stage">
          {trace ? <RoundExplorer key={JSON.stringify([inputs, exampleRun])} trace={trace} /> : (
            <><h2 id="aes-explorer-title" className="lab-section-title">Round explorer</h2><p className="lab-error" role="alert">{error}</p></>
          )}
        </div>
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['Think of the state as sixteen marked tiles. AES swaps symbols, shifts rows, combines the tiles within columns, and uses a round key to change each position.'] },
        Mathematics: { paragraphs: ['AES-128 uses ten rounds. AddRoundKey starts the transformation, and the final round omits MixColumns. MixColumns multiplies over the byte field defined by x⁸ + x⁴ + x³ + x + 1.', 'Key expansion turns a four-word key into eleven round keys. RotWord, SubWord, and the round constant change the first word at each expansion step.'] },
        Research: {
          paragraphs: ['This educational implementation reveals intermediate values. For browser encryption with a standard mode, use the separate Block cipher modes exercise, which calls Web Crypto for CBC, CTR, and GCM.'],
          references: [{ title: 'NIST FIPS 197 · Advanced Encryption Standard', href: 'https://csrc.nist.gov/pubs/fips/197/final' }],
        },
      }} />
    </article>
  );
}
