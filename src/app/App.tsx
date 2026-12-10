import { useEffect, useRef, useSyncExternalStore } from 'react';
import { SiteHeader } from '../components/ui/SiteHeader';
import { LandingPage } from '../features/landing/LandingPage';
import { experiments, type Experiment } from './experiments';

function subscribeToRoute(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function currentRoute() {
  return window.location.hash || '#/';
}

function ExperimentPreview({ experiment }: { experiment: Experiment }) {
  return (
    <section className="experiment-preview site-width" aria-labelledby="experiment-title">
      <a className="text-link" href="#/">Back to CipherLab</a>
      <h1 id="experiment-title">{experiment.title}</h1>
      <p>{experiment.summary}</p>
      <p className="experiment-preview__status">This laboratory is in development.</p>
    </section>
  );
}

export function App() {
  const route = useSyncExternalStore(subscribeToRoute, currentRoute);
  const experiment = experiments.find(({ href }) => href === route);
  const main = useRef<HTMLElement>(null);
  const previousRoute = useRef(route);

  useEffect(() => {
    document.title = experiment ? `${experiment.title} | CipherLab` : 'CipherLab';
    if (previousRoute.current !== route) {
      previousRoute.current = route;
      window.scrollTo({ top: 0, behavior: 'instant' });
      main.current?.focus({ preventScroll: true });
    }
  }, [experiment, route]);

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <SiteHeader activeExperiment={experiment?.id} />
      <main id="main-content" ref={main} tabIndex={-1}>
        {experiment ? <ExperimentPreview experiment={experiment} /> : <LandingPage />}
      </main>
      <footer className="site-footer">
        <div className="site-width site-footer__inner">
          <span>CipherLab</span>
          <span>Experiments run in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
