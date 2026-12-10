import { useRef } from 'react';
import { experiments } from '../../app/experiments';
import { ResidueDial } from './ResidueDial';
import './landing.css';

export function LandingPage() {
  const experimentHeading = useRef<HTMLHeadingElement>(null);

  function revealExperiments() {
    const heading = experimentHeading.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="site-width landing">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-intro">
          <p className="landing-kicker">Interactive notes on cryptography</p>
          <h1 id="landing-title">Cryptography, <span>one step at a time.</span></h1>
          <p className="landing-deck">
            Trace the math behind encryption, shared secrets, and hashing.
          </p>
          <button className="landing-cta" type="button" onClick={revealExperiments}>
            Explore experiments
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
              <path d="M10 4v12m-5-5 5 5 5-5" />
            </svg>
          </button>
        </div>

        <ResidueDial />
      </section>

      <section className="landing-experiments" aria-labelledby="experiments-title">
        <div className="landing-index-heading">
          <h2 id="experiments-title" ref={experimentHeading} tabIndex={-1}>Experiments</h2>
        </div>
        <ul className="landing-index">
          {experiments.map((experiment) => (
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
