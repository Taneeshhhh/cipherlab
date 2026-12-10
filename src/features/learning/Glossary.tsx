import { useState } from 'react';
import { experiments } from '../../app/experiments';
import { glossary, lessonGuides } from './lessonGuide';
import { matchesSearch } from './learningPathData';
import './learning.css';

const entries = Object.entries(glossary).sort(([left], [right]) => left.localeCompare(right));

export default function Glossary() {
  const [query, setQuery] = useState('');
  const filtered = entries.filter(([term, definition]) => matchesSearch(query, `${term} ${definition}`));
  return (
    <article className="site-width lab-page learning-route">
      <header className="lab-hero">
        <a className="lab-link" href="#/learn">Beginner learning path</a>
        <h1>Glossary</h1>
        <p className="lab-deck">Look up a term, then explore it in a lab.</p>
      </header>
      <div className="glossary-search lab-field">
        <label htmlFor="term-search">Find a term</label>
        <input id="term-search" type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
      </div>
      <p className="lab-note" role="status">{filtered.length} {filtered.length === 1 ? 'term' : 'terms'}</p>
      <dl className="glossary-entries">
        {filtered.map(([term, definition]) => <div key={term}><dt>{term}</dt>
          <dd>{definition}
            <ul className="learning-link-list">
              {experiments.filter(({ id, status }) => status === 'available' && lessonGuides[id]?.terms.includes(term))
                .map(({ href, title }) => <li key={href}><a className="text-link" href={href}>{title}</a></li>)}
            </ul>
          </dd>
        </div>)}
      </dl>
    </article>
  );
}
