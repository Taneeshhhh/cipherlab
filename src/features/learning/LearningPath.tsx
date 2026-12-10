import { useState } from 'react';
import { experiments } from '../../app/experiments';
import { learningStages } from './learningPathData';
import './learning.css';

const storageKey = 'cipherlab-learning-progress-v1';

function loadProgress(): number[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(stored)) return [...new Set(stored.filter((value): value is number =>
      Number.isInteger(value) && value >= 0 && value < learningStages.length))];
  } catch { /* The path also works with storage disabled. */ }
  return [];
}

export default function LearningPath() {
  const [complete, setComplete] = useState(loadProgress);
  const [persisted, setPersisted] = useState(true);

  function toggle(stage: number) {
    const updated = complete.includes(stage) ? complete.filter((index) => index !== stage) : [...complete, stage];
    setComplete(updated);
    try { localStorage.setItem(storageKey, JSON.stringify(updated)); }
    catch { setPersisted(false); }
  }

  return (
    <article className="site-width lab-page learning-route">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments">Experiment index</a>
        <h1>Beginner learning path</h1>
        <p className="lab-deck">Start with a note you want to protect. Follow ten short exercises to see how today’s secure systems work.</p>
      </header>
      <section className="path-layout" aria-label="Ten learning stages">
        <aside className="path-margin">
          <p>Open <strong>Start here</strong> in any lab for a first exercise.</p>
          <a className="lab-link" href="#/glossary">Look up a term</a>
          <p className="path-progress" role="status">{complete.length} of {learningStages.length} steps complete</p>
          <p className="lab-note">{persisted ? 'Mark steps as you go. Progress is saved in this browser.' : 'Progress lasts for this visit because browser storage is unavailable.'}</p>
        </aside>
        <ol className="path-stages">
          {learningStages.map((stage, index) => {
            const lab = experiments.find(({ id }) => id === stage.lab);
            const done = complete.includes(index);
            return <li key={stage.title}>
              <span className="path-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h2>{stage.title}</h2>
                <p>{stage.description}</p>
                <p className="path-action">{stage.action}</p>
                <div className="lab-actions">
                  {lab && <a className="lab-link" href={lab.href}>Open {lab.title}</a>}
                  <button type="button" className="lab-button lab-button--quiet" aria-pressed={done}
                    aria-label={`Mark step ${index + 1} complete`} onClick={() => toggle(index)}>{done ? 'Completed' : 'Mark complete'}</button>
                </div>
              </div>
            </li>;
          })}
        </ol>
      </section>
    </article>
  );
}
