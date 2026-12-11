import { useId, useRef, useState } from 'react';
import { availableExperimentGroups } from '../../app/experiments';
import { modPow } from '../../crypto/numberTheory';
import { HeroAtmosphere } from './HeroAtmosphere';
import { ResidueDial } from './ResidueDial';
import { residueExample } from './residueExample';
import { useSceneVisibility } from '../../components/ui/useSceneVisibility';
import './landing.css';

const { base, modulus, initialExponent } = residueExample;
const previous = modPow(base, BigInt(initialExponent - 1), modulus);
const product = previous * base;
const remainder = product % modulus;
const runningLabels = ['Public-key encryption', 'Modular arithmetic', 'Digital signatures', 'Elliptic curves', 'Encrypted computation'];

function OrbitSeal() {
  const orbit = useId();
  return (
    <svg className="orbit-seal" viewBox="0 0 112 112" aria-hidden="true">
      <defs><path id={orbit} d="M56 56m0-43a43 43 0 1 1 0 86a43 43 0 1 1 0-86" /></defs>
      <g className="orbit-seal-lettering">
        <text><textPath href={`#${orbit}`} textLength="264" lengthAdjust="spacing">Explore · Experiment · Understand · </textPath></text>
      </g>
      <path className="orbit-seal-arrow" d="M42 70l28-28M45 42h25v25" />
    </svg>
  );
}

export function LandingPage() {
  const experimentHeading = useRef<HTMLHeadingElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const marquee = useRef<HTMLDivElement>(null);
  const heroVisible = useSceneVisibility(hero);
  const marqueeVisible = useSceneVisibility(marquee);
  const [motionPaused, setMotionPaused] = useState(false);

  function revealExperiments() {
    const heading = experimentHeading.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="landing" data-paused={motionPaused}>
      <section className="landing-hero" aria-labelledby="landing-title" ref={hero} data-in-view={heroVisible}>
        <HeroAtmosphere target={dial} paused={motionPaused} />
        <div className="site-width landing-hero-layout">
          <div className="landing-intro">
            <p className="landing-kicker">An interactive atlas of cryptography</p>
            <h1 id="landing-title"><span>Math.</span>{' '}<span>Trust.</span>{' '}<em>Secrets.</em></h1>
            <p className="landing-deck">
              Follow one number through encryption, shared secrets, and hashing.
            </p>
            <div className="landing-entry">
              <button className="landing-cta" type="button" onClick={revealExperiments}>
                <OrbitSeal /><span>Explore experiments</span>
              </button>
              <a className="text-link landing-learn" href="#/learn">Start learning</a>
            </div>
          </div>

          <div className="landing-figure" ref={dial}>
            <ResidueDial autoplay={heroVisible && !motionPaused} paused={motionPaused} />
          </div>

          <div className="landing-scene-note">
            <span>Ambient illustration</span>
            <button type="button" onClick={() => setMotionPaused((paused) => !paused)}>
              {motionPaused ? 'Resume motion' : 'Pause motion'}
            </button>
          </div>
        </div>
      </section>

      <div className="landing-marquee" data-in-view={marqueeVisible} ref={marquee} aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => <div key={copy} className="marquee-strip">
            {runningLabels.map((label) => <span key={label}>{label}</span>)}
          </div>)}
        </div>
      </div>

      <section className="landing-proof" aria-labelledby="proof-title">
        <div className="site-width landing-proof-layout">
          <div className="landing-proof-intro">
            <p className="landing-folio"><span aria-hidden="true">01</span> Worked example</p>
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
          <p className="landing-folio"><span aria-hidden="true">02</span> Collection</p>
          <h2 id="experiments-title" ref={experimentHeading} tabIndex={-1}>Experiments</h2>
          <a className="text-link experiment-index-link" href="#/experiments">Browse the full index</a>
        </div>
        <div className="landing-index-groups">
          {availableExperimentGroups.map(({ id, title, labs }) => <section key={id} aria-labelledby={`landing-${id}-title`}>
            <h3 id={`landing-${id}-title`}>{title}</h3>
            <ul className="landing-index">
              {labs.map((experiment) => (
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
          </section>)}
        </div>
      </section>
    </div>
  );
}
