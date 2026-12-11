import { useId, useState } from 'react';
import { isPrime } from '../../crypto/numberTheory';
import type { FieldOperation } from '../../crypto/foundations';
import { CalculationSteps } from '../workbench/CalculationSteps';
import { LearningNotes } from '../learning/LearningNotes';
import { calculateLesson, lessons, type CircleDiagram, type Lesson } from './foundationLessons';
import '../workbench/workbench.css';

function startingValues(lesson: Lesson): Record<string, string> {
  return Object.fromEntries(lessons[lesson].fields.map(([key, , value]) => [key, value]));
}

function ResidueDiagram({ diagram, clock }: { diagram: CircleDiagram; clock: boolean }) {
  const arrow = useId();
  const point = (index: number, radius: number) => {
    const angle = index * 2 * Math.PI / diagram.size;
    return { x: 160 + radius * Math.sin(angle), y: 160 - radius * Math.cos(angle) };
  };
  return (
    <figure className="workbench-circle">
      <svg viewBox="0 0 320 320" role="img" aria-label={diagram.caption}>
        <defs>
          <marker id={arrow} markerWidth={5} markerHeight={5} refX={9} refY={2.5} orient="auto">
            <path d="M0 0 L5 2.5 L0 5 Z" fill="var(--color-accent)" />
          </marker>
        </defs>
        <circle cx={160} cy={160} r={112} fill="none" stroke="var(--color-rule)" />
        {diagram.links.map(({ from, to }, index) => {
          if (from === to) return null;
          const first = point(from, 112), second = point(to, 112);
          const selected = clock || from === diagram.start;
          const directed = selected && (!clock || index === diagram.links.length - 1);
          return <line key={index} x1={first.x} y1={first.y} x2={second.x} y2={second.y}
            stroke={selected ? 'var(--color-accent)' : 'var(--color-teal)'}
            strokeOpacity={selected ? 0.95 : 0.45} strokeWidth={selected ? 1.8 : 1}
            markerEnd={directed ? `url(#${arrow})` : undefined} />;
        })}
        {Array.from({ length: diagram.size }, (_, index) => {
          const dot = point(index, 112), label = point(index, 132);
          const selected = index === diagram.start || index === diagram.end;
          return (
            <g key={index} fill={selected ? 'var(--color-paper)' : 'var(--color-muted)'}>
              <circle cx={dot.x} cy={dot.y} r={selected ? 5 : 2.4}
                fill={index === diagram.start && index !== diagram.end ? 'var(--color-ink)' : undefined}
                stroke={selected ? 'var(--color-accent)' : undefined} />
              <text x={label.x} y={label.y} fontFamily="var(--font-mono)" fontSize={diagram.size > 24 ? 10 : 12}
                textAnchor="middle" dominantBaseline="central">{index}</text>
            </g>
          );
        })}
      </svg>
      <figcaption>{diagram.caption}</figcaption>
    </figure>
  );
}

function RemainderLadder({ remainders, step }: { remainders: readonly bigint[]; step: number }) {
  const maximum = Math.max(1, ...remainders.map(Number));
  const active = Math.min(step + 1, remainders.length - 2);
  return (
    <figure className="workbench-ladder">
      <figcaption>Euclidean remainders</figcaption>
      <ol>
        {remainders.map((value, index) => (
          <li key={index} data-active={index === active}>
            <meter min={0} max={maximum} value={Number(value)} aria-label={`Remainder ${index}`} />
            <span>{value.toString()}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export default function FoundationsLab() {
  const [lesson, setLesson] = useState<Lesson>('primes');
  const [values, setValues] = useState(startingValues('primes'));
  const [operation, setOperation] = useState<FieldOperation>('divide');
  const [exampleRun, setExampleRun] = useState(0);
  const current = lessons[lesson];
  const stepKey = JSON.stringify([lesson, values, operation, exampleRun]);
  let report: ReturnType<typeof calculateLesson> | undefined;
  let error = '';
  try {
    report = calculateLesson(lesson, values, operation);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Check the input values.';
  }
  const remainders = report?.remainders;

  function selectLesson(next: Lesson) {
    setExampleRun((run) => run + 1);
    setLesson(next);
    setValues(startingValues(next));
    setOperation('divide');
  }

  return (
    <article className="site-width lab-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/foundations">Mathematical foundations index</a>
        <h1>Mathematical foundations</h1>
        <p className="lab-deck">Follow the arithmetic behind cryptographic keys. Change an input, inspect the exact result, then step through the work.</p>
      </header>
      <section className="workbench-layout" aria-labelledby="foundation-lesson-title">
        <div className="workbench-controls">
          <div className="lab-field">
            <label htmlFor="foundation-lesson">Exercise</label>
            <select id="foundation-lesson" value={lesson} onChange={(event) => selectLesson(event.target.value as Lesson)}>
              {(Object.keys(lessons) as Lesson[]).map((key) => <option key={key} value={key}>{lessons[key].title}</option>)}
            </select>
          </div>
          <div className="workbench-fields">
            {current.fields.map(([key, label]) => (
              <label className="lab-field" key={key}>
                <span>{label}</span>
                <input value={values[key] ?? ''} inputMode="text" autoComplete="off" spellCheck={false}
                  onChange={(event) => {
                    const next = event.currentTarget.value;
                    setValues((previous) => ({ ...previous, [key]: next }));
                  }} />
              </label>
            ))}
            {lesson === 'field' && (
              <label className="lab-field">
                <span>Field operation</span>
                <select value={operation} onChange={(event) => setOperation(event.target.value as FieldOperation)}>
                  <option value="add">Add</option><option value="subtract">Subtract</option>
                  <option value="multiply">Multiply</option><option value="divide">Divide</option>
                </select>
              </label>
            )}
          </div>
          <div className="lab-actions">
            <button type="button" className="lab-button lab-button--quiet" onClick={() => selectLesson(lesson)}>Load example</button>
          </div>
          {lesson === 'primes' && (
            <div>
              <p className="lab-note">Select an integer to check it. Prime choices have a teal background and are announced by name.</p>
              <div className="workbench-residues" role="group" aria-label="Integers from 2 to 25">
                {Array.from({ length: 24 }, (_, index) => index + 2).map((value) => {
                  const prime = isPrime(BigInt(value));
                  return <button type="button" key={value} data-prime={prime} aria-label={`${value}, ${prime ? 'prime' : 'composite'}`}
                    aria-pressed={values.n === String(value)} onClick={() => setValues({ n: String(value) })}>{value}</button>;
                })}
              </div>
            </div>
          )}
        </div>
        <div className="workbench-stage">
          <h2 id="foundation-lesson-title" className="lab-section-title">{current.title}</h2>
          <p className="lab-note">{current.description}</p>
          {error && <p className="lab-error" role="alert">{error}</p>}
          {report && (
            <>
              <output className="workbench-result" aria-label="Calculation result">{report.result}</output>
              {report.circle && <ResidueDiagram diagram={report.circle} clock={lesson === 'clock'} />}
              <CalculationSteps key={stepKey} steps={report.steps} diagram={remainders && ((step) => (
                <RemainderLadder remainders={remainders} step={step} />
              ))} />
            </>
          )}
        </div>
      </section>
      <LearningNotes content={{
        Intuition: { paragraphs: ['Modular arithmetic groups numbers by their remainders. A full turn on the clock brings you back to the same position.'] },
        Mathematics: { paragraphs: ['The least nonnegative representative of a residue modulo m lies between 0 and m − 1. A congruence represents a whole class of integers spaced m apart.'] },
        Research: {
          paragraphs: ['Trial division and small residue diagrams are useful for teaching. Large cryptographic integers require specialised algorithms and parameter validation.'],
          references: [{ title: 'University of Chicago · Discrete mathematics notes on modular arithmetic', href: 'https://people.cs.uchicago.edu/razborov/teaching/HonorsDiscreteMath/notes18.pdf' }],
        },
      }} />
      <section className="learning-notes" aria-labelledby="foundation-apply">
        <h2 id="foundation-apply">Apply the mathematics</h2>
        <p className="lab-note">In <a className="text-link" href="#/rsa">RSA</a>, primes, the totient, and a modular inverse build the keys. In <a className="text-link" href="#/diffie-hellman">Diffie–Hellman</a>, modular powers compute the public values and shared secret. Prime fields provide a starting point for the <a className="text-link" href="#/ecc">elliptic curve</a> lab.</p>
      </section>
    </article>
  );
}
