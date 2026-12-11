import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { ModularPowerTrace } from '../../crypto/numberTheory';

export function PowerTrace({ trace }: { trace: ModularPowerTrace }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(!reduceMotion);
  const lastIndex = trace.steps.length - 1;
  const step = trace.steps[index];
  const isPlaying = playing && !reduceMotion && index < lastIndex;
  const modulus = trace.modulus.toString();

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => setIndex(index + 1), 650);
    return () => window.clearTimeout(timer);
  }, [index, isPlaying]);

  function seek(next: number) {
    setPlaying(false);
    setIndex(next);
  }

  return (
    <>
      <p className="lab-equation rsa-power-equation">
        {trace.base.toString()}<sup>{trace.exponent.toString()}</sup> mod {modulus} = {trace.result.toString()}
      </p>
      <p>Read the exponent from its least significant bit. A 1 multiplies the running result by the current factor. Squaring the factor prepares the next bit.</p>
      <ol className="rsa-bit-strip" aria-label="Exponent bits, least significant first">
        {trace.steps.map((entry, position) => (
          <li key={position}>
            <button type="button" aria-label={`Step ${position + 1}, bit ${entry.bit}`} aria-current={position === index ? 'step' : undefined} onClick={() => seek(position)}>
              {entry.bit}
            </button>
          </li>
        ))}
      </ol>
      {step && (
        <div className="rsa-active-step lab-step-entry" key={index}>
          <h3>Step {index + 1} of {trace.steps.length} · bit {step.bit}</h3>
          <div>
            <p>Square the factor</p>
            <p className="lab-equation">{step.factorBefore.toString()}<sup>2</sup> = {step.squared.toString()}</p>
            <p className="lab-equation">{step.squared.toString()} mod {modulus} = {step.factorAfter.toString()}</p>
          </div>
          <div>
            <p>{step.product === undefined ? 'Keep the running result' : 'Multiply the running result'}</p>
            {step.product === undefined ? (
              <p className="lab-equation">{step.accumulatorAfter.toString()}</p>
            ) : (
              <>
                <p className="lab-equation">{step.accumulatorBefore.toString()} × {step.factorBefore.toString()} = {step.product.toString()}</p>
                <p className="lab-equation">{step.product.toString()} mod {modulus} = {step.accumulatorAfter.toString()}</p>
              </>
            )}
          </div>
          <p className="rsa-hint">Remaining exponent after shifting one bit: {step.exponentAfter.toString()}</p>
        </div>
      )}
      <div className="lab-actions">
        <button className="lab-button lab-button--quiet" type="button" onClick={() => seek(index - 1)} disabled={index === 0}>Previous bit</button>
        <button className="lab-button lab-button--quiet" type="button" onClick={() => seek(index + 1)} disabled={index >= lastIndex}>Next bit</button>
        {!reduceMotion && (
          <button className="lab-button lab-button--quiet" type="button" onClick={() => {
            if (isPlaying) {
              setPlaying(false);
            } else {
              if (index >= lastIndex) setIndex(0);
              setPlaying(true);
            }
          }}>{isPlaying ? 'Pause trace' : index >= lastIndex ? 'Replay trace' : 'Play trace'}</button>
        )}
      </div>
    </>
  );
}
