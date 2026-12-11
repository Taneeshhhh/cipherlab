import { useMemo, useState } from 'react';
import {
  addFieldPoints, addRealPoints, fieldOrbit, fieldPoints, multiplyFieldPoint, multiplyRealPoint,
  realPoint, validatePrimeCurve, validateRealCurve, type Addition, type Point,
} from '../../crypto/ellipticCurve';
import { residue } from '../../crypto/foundations';
import { LearningNotes } from '../learning/LearningNotes';
import { CalculationSteps } from '../workbench/CalculationSteps';
import { FieldPlot, formatPoint, RealPlot } from './CurvePlots';
import '../labs.css';
import '../workbench/workbench.css';
import './ecc.css';

type Operation = 'add' | 'double' | 'reflect' | 'multiply' | 'log';
const realExample = { a: '-1', b: '1', px: '-1', qx: '0', pSign: 1 as 1 | -1, qSign: 1 as 1 | -1, scalar: '3' };
const fieldExample = { a: '2', b: '2', p: '17', left: '(5, 1)', right: '(6, 3)', scalar: '5' };
const fieldExampleTarget = '(9, 16)';

function integer(value: string, name: string) {
  if (!/^-?\d{1,6}$/.test(value.trim())) throw new RangeError(`${name} needs a whole number of up to six digits.`);
  return BigInt(value);
}

function realX(value: string, label: string) {
  const x = Number(value);
  if (!/^-?(?:\d+(?:\.\d{0,5})?|\.\d{1,5})$/.test(value.trim()) || Math.abs(x) > 5) {
    throw new RangeError(`Choose ${label} between −5 and 5 with up to five decimal places.`);
  }
  return x;
}

function numberField(label: string, value: string, change: (value: string) => void, decimals = false) {
  return <label className="lab-field">{label}<input value={value} inputMode={decimals ? 'decimal' : 'text'}
    maxLength={18} onChange={(event) => change(event.currentTarget.value)} /></label>;
}

function operationField(value: Operation, change: (value: Operation) => void, field = false) {
  return <div className="lab-field">
    <label htmlFor="ecc-operation">Operation</label>
    <select id="ecc-operation" value={value} onChange={(event) => change(event.currentTarget.value as Operation)}>
      <option value="add">Point addition · P + Q</option>
      <option value="double">Point doubling · 2P</option>
      <option value="reflect">Reflection · −P</option>
      <option value="multiply">Scalar multiplication · kP</option>
      {field && <option value="log">Discrete logarithm · find k</option>}
    </select>
  </div>;
}

function additionSteps<T extends number | bigint>(trace: Addition<T>, left: Point<T>, right: Point<T>, modulus?: bigint) {
  if (trace.kind === 'identity') return [`Adding the identity ∞ gives ${formatPoint(trace.result)}.`];
  if (trace.kind === 'vertical') return ['The two points are inverses. This includes doubling a point with y = 0.', 'A vertical line gives the identity ∞.'];
  const arithmetic = trace.inverse === undefined
    ? `${Number(trace.numerator).toPrecision(5)} ÷ ${Number(trace.denominator).toPrecision(5)} ≈ ${Number(trace.slope).toPrecision(5)}`
    : `${trace.numerator} × ${trace.inverse} ≡ ${trace.slope} mod ${modulus}`;
  return [
    trace.kind === 'tangent' ? 'Tangent slope λ = (3x(P)² + a) / (2y(P)).' : 'Secant slope λ = (y(Q) − y(P)) / (x(Q) − x(P)).',
    ...(trace.inverse === undefined ? [] : [`The denominator ${trace.denominator} has inverse ${trace.inverse} mod ${modulus}.`]),
    `λ = ${arithmetic}.`,
    `x(R) = λ² − x(P) − x(Q). y(R) = λ(x(P) − x(R)) − y(P).${modulus ? ` Reduce both modulo ${modulus}.` : ''}`,
    `With x(P) = ${left?.x} and x(Q) = ${right?.x}, the result is R = ${formatPoint(trace.result)}.`,
  ];
}

function scalarSteps(trace: ReturnType<typeof multiplyFieldPoint>['steps'] | ReturnType<typeof multiplyRealPoint>['steps']) {
  return trace.length ? trace.map((step) =>
    `Bit ${step.bit} = ${Number(step.take)}. ${2 ** step.bit}P = ${formatPoint(step.addend)}. ${step.take
      ? `Add to ${formatPoint(step.before)} to get ${formatPoint(step.result)}.`
      : `Keep ${formatPoint(step.result)}.`}`) : ['0P = ∞. No point additions are needed.'];
}

function RealWorkbench() {
  const [values, setValues] = useState(realExample);
  const [operation, setOperation] = useState<Operation>('add');
  const [pick, setPick] = useState<'P' | 'Q'>('P');
  const set = <K extends keyof typeof values>(name: K, value: typeof values[K]) =>
    setValues((previous) => ({ ...previous, [name]: value }));
  let report;
  let error;
  try {
    const curve = validateRealCurve({ a: Number(integer(values.a, 'a')), b: Number(integer(values.b, 'b')) });
    const p = realPoint(curve, realX(values.px, 'x for P'), values.pSign);
    const q = operation === 'add' ? realPoint(curve, realX(values.qx, 'x for Q'), values.qSign) : null;
    if (!p || (operation === 'add' && !q)) {
      report = { curve, p, q, result: null, steps: [] };
      error = 'At the selected x, the right-hand side is negative. Choose another x for the missing point.';
    } else if (operation === 'reflect') {
      report = { curve, p, q, result: { x: p.x, y: -p.y }, steps: [`Keep x and reverse y. −P = ${formatPoint({ x: p.x, y: -p.y })}.`] };
    } else if (operation === 'multiply') {
      const scalar = integer(values.scalar, 'Scalar');
      if (scalar < 0n || scalar > 12n) throw new RangeError('Choose a real-curve scalar from 0 to 12.');
      const trace = multiplyRealPoint(curve, p, scalar);
      report = { curve, p, q, result: trace.result, steps: scalarSteps(trace.steps) };
    } else {
      const right = operation === 'double' ? p : q;
      const line = addRealPoints(curve, p, right);
      report = { curve, p, q, result: line.result, line, steps: additionSteps(line, p, right) };
    }
  } catch (problem) {
    error = (problem as Error).message;
  }
  return (
    <section className="workbench-layout" aria-labelledby="real-geometry-title">
      <div className="workbench-controls">
        {operationField(operation, setOperation)}
        <div className="workbench-fields">
          {numberField('Coefficient a', values.a, (value) => set('a', value))}
          {numberField('Coefficient b', values.b, (value) => set('b', value))}
          {numberField('x for P', values.px, (value) => set('px', value), true)}
          <label className="lab-field">Branch for P<select value={values.pSign} onChange={(event) => set('pSign', event.currentTarget.value === '1' ? 1 : -1)}>
            <option value={1}>Upper · +√</option><option value={-1}>Lower · −√</option>
          </select></label>
          {operation === 'add' && <>
            {numberField('x for Q', values.qx, (value) => set('qx', value), true)}
            <label className="lab-field">Branch for Q<select value={values.qSign} onChange={(event) => set('qSign', event.currentTarget.value === '1' ? 1 : -1)}>
              <option value={1}>Upper · +√</option><option value={-1}>Lower · −√</option>
            </select></label>
          </>}
        </div>
        {operation === 'multiply' && numberField('Scalar k', values.scalar, (value) => set('scalar', value))}
        {operation === 'add' && <label className="lab-field">Plot clicks set<select value={pick} onChange={(event) => setPick(event.currentTarget.value === 'P' ? 'P' : 'Q')}>
          <option value="P">Point P</option><option value="Q">Point Q</option>
        </select></label>}
        <div className="lab-actions"><button className="lab-button lab-button--quiet" type="button" onClick={() => {
          setValues(realExample);
          setOperation('add');
          setPick('P');
        }}>Reset example</button></div>
      </div>
      <div className="workbench-stage">
        <h2 className="lab-section-title" id="real-geometry-title">Chords and tangents</h2>
        <p className="lab-note">Draw a line through two points, or a tangent when they coincide. Reflect the third intersection across the x-axis to find the sum. Real curves illustrate the geometry behind the group law.</p>
        {error && <p className="lab-error" role="alert">{error}</p>}
        {report && <>
          <p className="lab-equation">y² = x³ + ({report.curve.a})x + ({report.curve.b})</p>
          <RealPlot curve={report.curve} p={report.p} q={report.q} r={report.result} line={report.line}
            reflect={operation === 'reflect'} pick={(x, branch) => {
              const chooseP = operation !== 'add' || pick === 'P';
              setValues((previous) => chooseP
                ? { ...previous, px: String(x), pSign: branch } : { ...previous, qx: String(x), qSign: branch });
            }} />
          <p className="ecc-coordinates">P = {report.p ? formatPoint(report.p) : 'no real point'}{operation === 'add' && <> · Q = {report.q ? formatPoint(report.q) : 'no real point'}</>}</p>
          {!error && <>
            <output className="workbench-result" aria-label="Curve result">R = {formatPoint(report.result)}</output>
            {report.result && (Math.abs(report.result.x) > 5.5 || Math.abs(report.result.y) > 4.5) && <p className="lab-note">R lies outside this plot.</p>}
            <CalculationSteps key={JSON.stringify([values, operation])} steps={report.steps} />
          </>}
        </>}
      </div>
    </section>
  );
}

function PrimeWorkbench() {
  const [values, setValues] = useState(fieldExample);
  const [operation, setOperation] = useState<Operation>('add');
  const [target, setTarget] = useState(fieldExampleTarget);
  const set = (name: keyof typeof values, value: string) => setValues((previous) => ({ ...previous, [name]: value }));
  const dataset = useMemo(() => {
    try {
      const curve = validatePrimeCurve({ a: integer(values.a, 'a'), b: integer(values.b, 'b'), p: integer(values.p, 'p') });
      return { curve, points: fieldPoints(curve), error: undefined };
    } catch (problem) {
      return { error: (problem as Error).message };
    }
  }, [values.a, values.b, values.p]);
  const points = dataset.points ?? [];
  const left = points.find((point) => formatPoint(point) === values.left) ?? (values.left === '∞' ? null : points[0] ?? null);
  const right = points.find((point) => formatPoint(point) === values.right) ?? (values.right === '∞' ? null : points[1] ?? points[0] ?? null);
  const orbit = operation === 'log' && dataset.curve ? fieldOrbit(dataset.curve, left) : [];
  const scalar = /^\d{1,6}$/.test(values.scalar.trim()) ? Number(values.scalar) : -1;
  const targets = [null, ...points];
  const targetPoint = targets.find((point) => formatPoint(point) === target) ?? null;
  const targetLabel = formatPoint(targetPoint);
  const searchResult = orbit.findIndex((point) => formatPoint(point) === targetLabel);
  let error = dataset.error;
  let result: Point<bigint> = null;
  let steps: string[] = [];
  if (dataset.curve) {
    const curve = dataset.curve;
    if (operation === 'log') {
      result = targetPoint;
      const attempts = searchResult < 0 ? orbit : orbit.slice(0, searchResult + 1);
      steps = attempts.map((point, index) => `Try ${index}P = ${formatPoint(point)}. ${index === searchResult ? 'Matches the target.' : 'Continue by adding P.'}`);
      if (searchResult < 0) steps.push(`${orbit.length}P returns to ∞. The cycle repeats without reaching ${targetLabel}.`);
    } else if (operation === 'reflect') {
      result = left && { x: left.x, y: residue(-left.y, curve.p) };
      steps = [left ? `Keep x and reduce −y modulo ${curve.p}. −P = ${formatPoint(result)}.` : 'The identity is its own inverse.'];
    } else if (operation === 'multiply') {
      if (scalar < 0 || scalar > 1000) error = 'Choose a scalar from 0 to 1,000.';
      else {
        const trace = multiplyFieldPoint(curve, left, BigInt(scalar));
        result = trace.result;
        steps = scalarSteps(trace.steps);
      }
    } else {
      const addend = operation === 'double' ? left : right;
      const trace = addFieldPoints(curve, left, addend);
      result = trace.result;
      steps = additionSteps(trace, left, addend, curve.p);
    }
  }
  function pointControl(label: string, point: Point<bigint>, name: 'left' | 'right') {
    const id = `ecc-point-${name}`;
    return <div className="lab-field"><label htmlFor={id}>{label}</label><select id={id} value={formatPoint(point)} onChange={(event) => set(name, event.currentTarget.value)}>
      <option value="∞">∞ · identity</option>
      {points.map((candidate) => {
        const label = formatPoint(candidate);
        return <option key={label}>{label}</option>;
      })}
    </select></div>;
  }
  return (
    <section className="workbench-layout" aria-labelledby="prime-curve-title">
      <div className="workbench-controls">
        {operationField(operation, setOperation, true)}
        <div className="workbench-fields">
          {numberField('Prime p', values.p, (value) => set('p', value))}
          {numberField('Coefficient a', values.a, (value) => set('a', value))}
          {numberField('Coefficient b', values.b, (value) => set('b', value))}
        </div>
        {dataset.curve && <>
          {pointControl('Point P', left, 'left')}
          {operation === 'add' && pointControl('Point Q', right, 'right')}
          {operation === 'multiply' && numberField('Scalar k', values.scalar, (value) => set('scalar', value))}
          {operation === 'log' && <label className="lab-field">Target for the search<select value={targetLabel} onChange={(event) => setTarget(event.currentTarget.value)}>
            {targets.map((point) => <option key={formatPoint(point)}>{formatPoint(point)}</option>)}
          </select></label>}
        </>}
        <div className="lab-actions"><button className="lab-button lab-button--quiet" type="button" onClick={() => {
          setValues(fieldExample);
          setOperation('add');
          setTarget(fieldExampleTarget);
        }}>Reset example</button></div>
      </div>
      <div className="workbench-stage">
        <h2 id="prime-curve-title" className="lab-section-title">A curve in residues</h2>
        <p className="lab-note">Every dot satisfies the equation modulo p. Division uses a modular inverse, and reflection sends y to −y mod p. The same group law works on a discrete set of points.</p>
        {error && <p className="lab-error" role="alert">{error}</p>}
        {dataset.curve && <>
          <p className="lab-equation">y² ≡ x³ + {String(dataset.curve.a)}x + {String(dataset.curve.b)} mod {String(dataset.curve.p)}</p>
          <FieldPlot prime={dataset.curve.p} points={points} p={left} q={operation === 'add' ? right : null} r={result} />
          {operation === 'log' && <p className="lab-note">Given P and R, find k with kP = R. This small cycle has {orbit.length} elements. The walkthrough tests successive multiples to show how reversing the calculation differs from computing it. Cryptographic groups are far too large for this search.</p>}
          {!error && <>
            <output className="workbench-result" aria-label="Curve result">
              {operation === 'log' ? (searchResult < 0 ? `No k reaches R = ${targetLabel}` : `Find k for R = ${targetLabel}`) : `R = ${formatPoint(result)}`}
            </output>
            <CalculationSteps key={JSON.stringify([values, operation, targetLabel])} steps={steps} />
          </>}
        </>}
      </div>
    </section>
  );
}

export default function EccLab() {
  const [mode, setMode] = useState<'real' | 'field'>('real');
  return (
    <article className="site-width lab-page ecc-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/asymmetric">Asymmetric cryptography index</a>
        <h1>Elliptic curve cryptography</h1>
        <p className="lab-deck">Draw a chord over the reals, then carry the same group law onto a grid of prime-field points.</p>
      </header>
      <div className="lab-actions ecc-switch" role="group" aria-label="Curve domain">
        <button className={`lab-button ${mode === 'real' ? '' : 'lab-button--quiet'}`} type="button" aria-pressed={mode === 'real'} onClick={() => setMode('real')}>Real geometry</button>
        <button className={`lab-button ${mode === 'field' ? '' : 'lab-button--quiet'}`} type="button" aria-pressed={mode === 'field'} onClick={() => setMode('field')}>Prime field</button>
      </div>
      {mode === 'real' ? <RealWorkbench /> : <PrimeWorkbench />}
      <LearningNotes content={{
        Intuition: { paragraphs: ['Adding two points produces another point on the curve. The point at infinity acts like zero. Multiplying by a scalar means repeatedly adding the same point.'] },
        Mathematics: { paragraphs: ['The discriminant condition 4a³ + 27b² ≠ 0 rules out singular short Weierstrass curves. For the prime-field exercise, evaluate that condition modulo p. The scalar trace uses double-and-add, reading bits from least to most significant.'] },
        Research: {
          paragraphs: ['The real diagram uses approximate floating-point coordinates for geometric intuition. Cryptographic operations use finite groups. The toy field is intentionally small, and its arithmetic exposes intermediate values. Use established cryptographic APIs and standard parameters for real operations.'],
          references: [{ title: 'RFC 6090 · Fundamental elliptic curve cryptography algorithms', href: 'https://www.rfc-editor.org/rfc/rfc6090.html' }],
        },
      }} />
      <section className="learning-notes" aria-labelledby="ecc-applications">
        <h2 id="ecc-applications">Where curves are used</h2>
        <p className="lab-note"><a className="text-link" href="#/ecdh">ECDH</a> agrees on a shared secret. <a className="text-link" href="#/digital-signatures">ECDSA</a> signs messages. In <a className="text-link" href="#/tls">TLS 1.3</a>, ephemeral ECDH can establish shared key material, while signatures and <a className="text-link" href="#/pki">PKI</a> help authenticate the peer.</p>
      </section>
    </article>
  );
}
