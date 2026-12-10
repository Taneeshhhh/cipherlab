import { useState } from 'react';
import { categories, categoryHref, categoryIds, experiments, statusLabels, type CategoryId } from '../../app/experiments';
import { lessonGuides } from '../learning/lessonGuide';
import { matchesSearch } from '../learning/learningPathData';
import './catalog.css';

export default function ExperimentIndex({ activeCategory }: { activeCategory?: CategoryId }) {
  const [query, setQuery] = useState('');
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
        {query.trim() && <p className="lab-note catalog-result-count" role="status">{matches.length} {matches.length === 1 ? 'experiment' : 'experiments'} found.</p>}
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
        <div className="catalog-sections">
          {sections.map((category) => (
            (!query.trim() || matches.some((experiment) => experiment.category === category)) && <section className="catalog-section" key={category} aria-labelledby={`category-${category}`}>
              <h2 id={`category-${category}`}>{categories[category]}</h2>
              <ul>
                {matches.filter((experiment) => experiment.category === category).map((experiment) => (
                  <li key={experiment.id}>
                    <div className="catalog-entry-heading">
                      <h3><a href={experiment.href} aria-describedby={`status-${experiment.id}`}>{experiment.title}</a></h3>
                      <span id={`status-${experiment.id}`} className="catalog-entry-status">{statusLabels[experiment.status]}</span>
                    </div>
                    <p>{experiment.summary}</p>
                    <p className="catalog-entry-meta">
                      {experiment.difficulty} · {experiment.release === 'future' ? 'Future roadmap' : `Release ${experiment.release}`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
