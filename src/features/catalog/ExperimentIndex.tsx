import { categories, categoryHref, categoryIds, experiments, statusLabels, type CategoryId } from '../../app/experiments';
import './catalog.css';

export default function ExperimentIndex({ activeCategory }: { activeCategory?: CategoryId }) {
  const sections = activeCategory ? [activeCategory] : categoryIds;

  return (
    <div className="site-width catalog">
      <header className="catalog-heading">
        <h1>Experiment index</h1>
        <p>Explore the mathematics, algorithms, and protocols behind cryptography and privacy-preserving computing.</p>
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
            <section className="catalog-section" key={category} aria-labelledby={`category-${category}`}>
              <h2 id={`category-${category}`}>{categories[category]}</h2>
              <ul>
                {experiments.filter((experiment) => experiment.category === category).map((experiment) => (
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
