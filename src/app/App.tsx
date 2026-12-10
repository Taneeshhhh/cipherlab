import { lazy, Suspense, useEffect, useRef, useSyncExternalStore } from 'react';
import { SiteHeader } from '../components/ui/SiteHeader';
import { LandingPage } from '../features/landing/LandingPage';
import { LearningNotes } from '../features/learning/LearningNotes';
import { categories, categoryHref, categoryIds, experiments, modeLabels, statusLabels, type Experiment } from './experiments';
import '../features/labs.css';

const ExperimentIndex = lazy(() => import('../features/catalog/ExperimentIndex'));
const labPages = new Map(experiments.flatMap((experiment) =>
  experiment.status === 'available' ? [[experiment.id, lazy(experiment.load)] as const] : [],
));

function subscribeToRoute(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function currentRoute() {
  return window.location.hash || '#/';
}

function RelatedExperiments({ experiment, lab = false }: { experiment: Experiment; lab?: boolean }) {
  const related = experiments.filter(({ id }) => experiment.related.includes(id));

  if (related.length === 0) return null;

  return (
    <section className={lab ? 'site-width preview-related lab-related' : 'preview-related'} aria-labelledby="related-title">
      <h2 id="related-title">Related experiments</h2>
      <ul>
        {related.map((entry) => (
          <li key={entry.id}>
            <a className="text-link" href={entry.href}>{entry.title}</a>
            <span>{statusLabels[entry.status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ExperimentPreview({ experiment }: { experiment: Experiment }) {
  return (
    <section className="experiment-preview site-width" aria-labelledby="experiment-title">
      <a className="text-link" href="#/">Back to CipherLab</a>
      <a className="text-link preview-category" href={categoryHref(experiment.category)}>
        {categories[experiment.category]}
      </a>
      <h1 id="experiment-title">{experiment.title}</h1>
      <p>{experiment.summary}</p>
      <p className="experiment-preview__status">
        {experiment.status === 'planned' ? 'Planned experiment.' : 'This laboratory is in development.'}
      </p>
      <dl className="preview-details">
        <div><dt>Difficulty</dt><dd>{experiment.difficulty}</dd></div>
        <div><dt>Format</dt><dd>{modeLabels[experiment.mode]}</dd></div>
        <div><dt>Prerequisites</dt><dd>{experiment.prerequisites.join(', ')}</dd></div>
        <div><dt>Educational limits</dt><dd>{experiment.limitations}</dd></div>
      </dl>
      {experiment.learning && <LearningNotes content={experiment.learning} />}
      <RelatedExperiments experiment={experiment} />
    </section>
  );
}

export function App() {
  const route = useSyncExternalStore(subscribeToRoute, currentRoute);
  const experiment = experiments.find(({ href }) => href === route);
  const categoryRoute = route === '#/experiments/multimedia' ? categoryHref('symmetric') : route;
  const activeCategory = categoryIds.find((category) => categoryHref(category) === categoryRoute);
  const inCatalog = route === '#/experiments' || activeCategory !== undefined;
  const Lab = experiment && labPages.get(experiment.id);
  const main = useRef<HTMLElement>(null);
  const previousRoute = useRef(route);

  useEffect(() => {
    const title = experiment?.title ?? (inCatalog ? (activeCategory ? categories[activeCategory] : 'Experiment index') : undefined);
    document.title = title ? `${title} | CipherLab` : 'CipherLab';
    if (previousRoute.current !== route) {
      previousRoute.current = route;
      window.scrollTo({ top: 0, behavior: 'instant' });
      main.current?.focus({ preventScroll: true });
    }
  }, [activeCategory, experiment, inCatalog, route]);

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
      <SiteHeader route={route} inCatalog={inCatalog} />
      <main id="main-content" ref={main} tabIndex={-1}>
        <Suspense fallback={<p className="site-width route-loading" role="status">Loading…</p>}>
          {Lab && experiment ? <><Lab /><RelatedExperiments experiment={experiment} lab /></> :
            experiment ? <ExperimentPreview experiment={experiment} /> :
            inCatalog ? <ExperimentIndex activeCategory={activeCategory} /> : <LandingPage />}
        </Suspense>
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
