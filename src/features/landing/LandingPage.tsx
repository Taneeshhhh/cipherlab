import { useRef, useState } from 'react';
import { featuredExperiments } from '../../app/experiments';
import { modPow } from '../../crypto/numberTheory';
import { HeroAtmosphere } from './HeroAtmosphere';
import { ResidueDial } from './ResidueDial';
import { residueExample } from './residueExample';
import './landing.css';

const { base, modulus, initialExponent } = residueExample;
const previous = modPow(base, BigInt(initialExponent - 1), modulus);
const product = previous * base;
const remainder = product % modulus;

export function LandingPage() {
  const experimentHeading = useRef<HTMLHeadingElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const [motionPaused, setMotionPaused] = useState(false);

  function revealExperiments() {
    const heading = experimentHeading.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="landing">
      <section className="landing-hero" aria-labelledby="landing-title">
        <HeroAtmosphere target={dial} paused={motionPaused} />
        <div className="site-width landing-hero-layout">
          <div className="landing-intro">
            <p className="landing-kicker">An interactive cryptography publication</p>
            <h1 id="landing-title"><span>Cryptography</span>{' '}<em>in motion.</em></h1>
            <p className="landing-deck">
              Trace the math behind encryption, shared secrets, and hashing. Start with one number and follow where it goes.
            </p>
            <button className="landing-cta" type="button" onClick={revealExperiments}>
              Explore experiments
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                <path d="M10 4v12m-5-5 5 5 5-5" />
              </svg>
            </button>
          </div>

          <div className="landing-figure" ref={dial}>
            <ResidueDial />
          </div>

          <div className="landing-scene-note">
            <span>Ambient illustration</span>
            <button type="button" onClick={() => setMotionPaused((paused) => !paused)}>
              {motionPaused ? 'Resume motion' : 'Pause motion'}
            </button>
          </div>
        </div>
      </section>

      <section className="landing-proof" aria-labelledby="proof-title">
        <div className="site-width landing-proof-layout">
          <div className="landing-proof-intro">
            <h2 id="proof-title">One rule.<br />A whole orbit.</h2>
            <p>Every step multiplies the current residue by {base.toString()} and keeps the remainder after division by {modulus.toString()}. That remainder becomes the next point on the dial.</p>
          </div>
          <div className="proof-calculation">
            <div className="proof-row proof-row-multiply">
              <span>Multiply</span>
              <p>{previous.toString()} × {base.toString()} = <strong>{product.toString()}</strong></p>
            </div>
            <div className="proof-row proof-row-reduce">
              <span>Keep the remainder</span>
              <p>{product.toString()} mod {modulus.toString()} = <strong>{remainder.toString()}</strong></p>
            </div>
          </div>
        </div>
      </section>

      <section className="site-width landing-experiments" aria-labelledby="experiments-title">
        <div className="landing-index-heading">
          <h2 id="experiments-title" ref={experimentHeading} tabIndex={-1}>Experiments</h2>
          <a className="text-link experiment-index-link" href="#/experiments">Browse the full index</a>
        </div>
        <ul className="landing-index">
          {featuredExperiments.map((experiment) => (
            <li key={experiment.id}>
              <a href={experiment.href} aria-labelledby={`${experiment.id}-index-title`}>
                <span className="landing-index-notation" aria-hidden="true">{experiment.notation}</span>
                <span className="landing-index-title" id={`${experiment.id}-index-title`}>{experiment.title}</span>
                <span className="landing-index-summary">{experiment.summary}</span>
                <svg className="landing-index-arrow" aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
