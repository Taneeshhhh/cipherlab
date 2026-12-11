import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { categories, categoryHref, categoryIds, experiments, statusLabels, type CategoryId } from '../../app/experiments';
import { lessonGuides } from '../learning/lessonGuide';
import { matchesSearch } from '../learning/learningPathData';
import './catalog.css';

export default function ExperimentIndex({ activeCategory }: { activeCategory?: CategoryId }) {
  const [query, setQuery] = useState('');
  const results = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const transition = { duration: reduceMotion ? 0 : 0.2 };
  const sections = activeCategory ? [activeCategory] : categoryIds;
  const matches = experiments.filter((experiment) =>
    sections.includes(experiment.category) && matchesSearch(query, [
      experiment.title, experiment.summary, categories[experiment.category], experiment.notation,
      ...experiment.prerequisites, ...(lessonGuides[experiment.id]?.terms ?? []),
    ].join(' ')));

  return (
    <div className="site-width catalog">
      <header className="catalog-heading">
        <h1>Experiment index</h1>
        <div className="catalog-deck">
          <p>Explore the mathematics, algorithms, and protocols behind cryptography and privacy-preserving computing.</p>
          <div className="lab-field catalog-search">
            <label htmlFor="experiment-search">Search experiments</label>
            <input type="search" id="experiment-search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          </div>
        </div>
        <div className="catalog-search-feedback">
          <p className="lab-note catalog-result-count" role="status">{query.trim() && (
            `${matches.length} ${matches.length === 1 ? 'experiment' : 'experiments'} found.`
          )}</p>
          {query.trim() && matches.length > 0 && <button type="button" className="catalog-jump text-link"
            onClick={() => {
              const firstResult = results.current?.querySelector('a');
              firstResult?.focus({ preventScroll: true });
              firstResult?.scrollIntoView({ block: 'center' });
            }}>Jump to results</button>}
        </div>
      </header>
      <div className="catalog-layout">
        <nav aria-label="Experiment categories" className="catalog-nav">
          <a href="#/experiments" aria-current={activeCategory === undefined ? 'page' : undefined}>All categories</a>
          {categoryIds.map((category) => (
            <a key={category} href={categoryHref(category)} aria-current={category === activeCategory ? 'page' : undefined}>
              {categories[category]}
            </a>
          ))}
        </nav>
        <div ref={results} className="catalog-sections">
          {matches.length === 0 && <p className="lab-note">No experiments match this search.</p>}
          {sections.map((category) => (
            (!query.trim() || matches.some((experiment) => experiment.category === category)) && <motion.section
              initial={reduceMotion ? false : { opacity: 0.75, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={transition}
              className="catalog-section" key={category} aria-labelledby={`category-${category}`}>
              <h2 id={`category-${category}`}>{categories[category]}</h2>
              <ul>
                {matches.filter((experiment) => experiment.category === category).map((experiment) => (
                  <motion.li key={experiment.id} layout={reduceMotion || !activeCategory ? false : 'position'} transition={transition}
                    initial={reduceMotion ? false : { opacity: 0.75 }} animate={{ opacity: 1 }}>
                    <div className="catalog-entry-heading">
                      <h3><a href={experiment.href} aria-describedby={`status-${experiment.id}`}>{experiment.title}</a></h3>
                      <span id={`status-${experiment.id}`} className="catalog-entry-status">{statusLabels[experiment.status]}
                        <span className="catalog-entry-arrow" aria-hidden="true"> →</span>
                      </span>
                    </div>
                    <p>{experiment.summary}</p>
                    <p className="catalog-entry-meta">
                      {experiment.difficulty} · {experiment.release === 'future' ? 'Future roadmap' : `Release ${experiment.release}`}
                    </p>
                  </motion.li>
                ))}
              </ul>
            </motion.section>
          ))}
        </div>
      </div>
    </div>
  );
}
