import { useEffect, useId, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { modPow } from '../../crypto/numberTheory';
import { experiments } from '../../app/experiments';
import { residueExample } from './residueExample';

const { base, modulus, initialExponent } = residueExample;
const cycleLength = Number(modulus - 1n);
const center = { x: 192, y: 154 };
const orbitRadius = 109;

const residues = Array.from({ length: cycleLength }, (_, index) => index + 1);
const orbit = Array.from({ length: cycleLength + 1 }, (_, exponent) => (
  Number(modPow(base, BigInt(exponent), modulus))
));

function pointAt(angle: number, radius: number) {
  return {
    x: center.x + radius * Math.sin(angle),
    y: center.y - radius * Math.cos(angle),
  };
}

function atResidue(residue: number, radius = orbitRadius) {
  return pointAt(((residue - 1) * Math.PI * 2) / cycleLength, radius);
}

function pathPoints(values: number[]) {
  return values.map((value) => {
    const point = atResidue(value);
    return `${point.x},${point.y}`;
  }).join(' ');
}

const orbitPoints = pathPoints(orbit);
const graduations = Array.from({ length: 64 }, (_, index) => {
  const angle = (index * Math.PI * 2) / 64;
  return { inner: pointAt(angle, 117), outer: pointAt(angle, index % 4 === 0 ? 125 : 121) };
});

export function ResidueDial({ autoplay, paused }: { autoplay: boolean; paused: boolean }) {
  const headingId = useId();
  const inputId = useId();
  const reduceMotion = useReducedMotion();
  const [{ exponent, hasInteracted }, setStep] = useState({ exponent: initialExponent, hasInteracted: false });
  const [controlsFocused, setControlsFocused] = useState(false);
  useEffect(() => {
    if (!autoplay || reduceMotion || hasInteracted || controlsFocused) return;
    const timer = window.setTimeout(() => setStep((step) => step.hasInteracted ? step : {
      ...step, exponent: (step.exponent + 1) % (cycleLength + 1),
    }), 2200);
    return () => window.clearTimeout(timer);
  }, [autoplay, controlsFocused, exponent, hasInteracted, reduceMotion]);
  const residue = orbit[exponent];
  const previousResidue = exponent > 0 ? orbit[exponent - 1] : undefined;
  const current = atResidue(residue);
  const previous = previousResidue === undefined ? undefined : atResidue(previousResidue);
  const chord = previous && { x1: previous.x, y1: previous.y, x2: current.x, y2: current.y };
  const operation = previousResidue === undefined
    ? `An exponent of zero starts at residue ${residue}.`
    : `(${previousResidue} × ${base}) mod ${modulus} = ${residue}`;
  const exchange = experiments.find((experiment) => experiment.id === 'diffie-hellman');

  function moveTo(nextExponent: number) {
    setStep({ exponent: nextExponent, hasInteracted: true });
  }

  return (
    <figure className="residue-dial" data-still={paused} aria-labelledby={headingId}>
      <div className="residue-header">
        <h2 id={headingId}>The modular dial</h2>
        <span>Fig. 1 · Computed live</span>
      </div>

      <div className="residue-plot">
        <svg viewBox="0 0 384 308" className="residue-figure" aria-hidden="true">
          <path className="residue-axis" d="M24 154H360M192 10V298" />
          <g className="residue-rings">
            <circle cx={center.x} cy={center.y} r={orbitRadius} />
            <circle cx={center.x} cy={center.y} r="117" />
            {graduations.map(({ inner, outer }, index) => (
              <line key={index} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />
            ))}
          </g>
          <polyline className="residue-orbit" points={orbitPoints} />
          {exponent > 1 && <polyline className="residue-history" points={pathPoints(orbit.slice(0, exponent))} />}
          {chord && (
            <line
              key={exponent}
              className="residue-chord"
              {...chord}
              pathLength={1}
            />
          )}
          {residues.map((value) => {
            const node = atResidue(value);
            const label = atResidue(value, 138);
            return (
              <g key={value} className={value === residue ? 'residue-node residue-node-current' : 'residue-node'}>
                <circle cx={node.x} cy={node.y} r={value === residue ? 4.5 : 2.8} />
                <text x={label.x} y={label.y} dominantBaseline="central" textAnchor="middle">{value}</text>
              </g>
            );
          })}
          <circle className="residue-active-ring" cx={current.x} cy={current.y} r="9" />
        </svg>
        <div className="residue-legend" aria-hidden="true"><span /> Current residue</div>
      </div>

      <figcaption className="residue-caption">
        <div className="residue-readout" aria-live={hasInteracted || controlsFocused ? 'polite' : 'off'} aria-atomic="true">
          <p className="residue-equation">
            <span key={exponent} className="residue-value" aria-hidden="true">
              {base.toString()}<sup>{exponent}</sup> mod {modulus.toString()} = <strong>{residue}</strong>
            </span>
            <span className="visually-hidden">{`${base} to the power of ${exponent} modulo ${modulus} equals ${residue}.`}</span>
          </p>
          <p className="residue-reduction">{operation}</p>
        </div>

        <div className="residue-controls" onFocus={() => setControlsFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setControlsFocused(false);
          }}>
          <label htmlFor={inputId}>Exponent <span>{exponent} / {cycleLength}</span></label>
          <div className="residue-stepper">
            <button type="button" aria-label="Previous step" disabled={exponent === 0} onClick={() => moveTo(exponent - 1)}>
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="m12 5-5 5 5 5" /></svg>
            </button>
            <input id={inputId} type="range" min="0" max={cycleLength} step="1" value={exponent}
              aria-label="Exponent" aria-valuetext={`${exponent}, residue ${residue}`}
              onChange={(event) => moveTo(event.currentTarget.valueAsNumber)} />
            <button type="button" aria-label="Next step" disabled={exponent === cycleLength} onClick={() => moveTo(exponent + 1)}>
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="m8 5 5 5-5 5" /></svg>
            </button>
          </div>
        </div>
        {exchange && <p className="residue-context">See how <a href={exchange.href}>Diffie–Hellman</a> uses this operation.</p>}
      </figcaption>
    </figure>
  );
}
