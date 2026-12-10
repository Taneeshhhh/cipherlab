import { createContext, useContext, useId } from 'react';
import { learningLevels, type LearningContent } from './content';
import { glossary, lessonGuides, researchContext } from './lessonGuide';
import './learning.css';

type LearningRoute = { id: string; format: string; prerequisites: readonly { href: string; title: string }[] };
export const LearningContext = createContext<LearningRoute | undefined>(undefined);

function Vocabulary({ terms }: { terms: readonly string[] }) {
  return <dl className="learning-terms">{terms.map((term) => <div key={term}>
    <dt>{term}</dt><dd>{glossary[term as keyof typeof glossary]}</dd>
  </div>)}</dl>;
}

export function LearningStart() {
  const route = useContext(LearningContext);
  const guide = route && lessonGuides[route.id];
  if (!guide) return null;
  return (
    <aside className="site-width learning-start" aria-label="Beginner guide">
      <details>
        <summary>
          <span>Start here</span>
          <span className="lab-edition">Exp. {route.id} <span>· {route.format}</span></span>
        </summary>
        <div className="learning-start-body">
          <div><p>{guide.analogy}</p><p className="learning-action"><strong>Try it</strong>{guide.action}</p></div>
          <Vocabulary terms={guide.terms} />
        </div>
        <div className="lab-actions">
          <button type="button" className="lab-button lab-button--quiet" onClick={() =>
            document.getElementById('current-study-notes')?.focus()}>Go to study notes</button>
          <a className="lab-link" href="#/learn">Beginner learning path</a>
          <a className="lab-link" href="#/glossary">Glossary</a>
        </div>
      </details>
    </aside>
  );
}

export function LearningNotes({ content }: { content: LearningContent }) {
  const notesId = useId();
  const route = useContext(LearningContext);
  const guide = route && lessonGuides[route.id];

  return (
    <section className="learning-notes" aria-labelledby={notesId} id={guide ? 'current-study-notes' : undefined}
      tabIndex={guide ? -1 : undefined}>
      <h2 id={notesId}>Study notes</h2>
      {learningLevels.map((level) => {
        const { paragraphs, terminology, examples, references } = content[level];
        const additionalTerms = terminology?.filter(({ term }) => level !== 'Intuition' || !guide?.terms.includes(term));

        return (
          <details className="learning-level" key={level} open={level === 'Intuition'}>
            <summary><h3>{level}</h3></summary>
            <div className="learning-reading">
              {guide && level === 'Intuition' && <>
                <p>{guide.analogy}</p>
                <Vocabulary terms={guide.terms} />
                <p className="learning-action"><strong>Try it</strong>{guide.action}</p>
              </>}
              {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {additionalTerms && additionalTerms.length > 0 && (
                <dl className="learning-terms">
                  {additionalTerms.map(({ term, definition }) => (
                    <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>
                  ))}
                </dl>
              )}
              {examples?.map(({ title, prompt, inputs }) => (
                <div className="learning-example" key={title}>
                  <h4>{title}</h4>
                  <p>{prompt}</p>
                  <dl aria-label="Example inputs">
                    {Object.entries(inputs).map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                </div>
              ))}
              {guide && level === 'Mathematics' && <>
                <h4>Formula summary</h4><p className="lab-equation">{guide.formula}</p>
                <h4>Worked example</h4><p>{guide.worked}</p>
                <h4>Pseudocode</h4><pre className="learning-code"><code>{guide.pseudocode}</code></pre>
                {route.prerequisites.length > 0 && <div>
                  <h4>Prerequisites to explore</h4>
                  <ul className="learning-link-list">{route.prerequisites.map(({ title, href }) => <li key={href}><a className="text-link" href={href}>{title}</a></li>)}</ul>
                </div>}
              </>}
              {guide && level === 'Research' && <>
                <h4>History and applications</h4><p>{researchContext[route.id]}</p>
                <div className="learning-caution"><h4>Limits and common misconceptions</h4><p>{guide.caution}</p></div>
                <h4>Further reading</h4>
              </>}
              {(references || (level === 'Research' && guide?.reference)) && (
                <ol className="learning-references">
                  {level === 'Research' && guide?.reference && <li><a className="text-link" href={guide.reference.href}>{guide.reference.title}</a></li>}
                  {references?.map(({ title, href }) => (
                    <li key={href}><a className="text-link" href={href} rel="noreferrer">{title}</a></li>
                  ))}
                </ol>
              )}
            </div>
          </details>
        );
      })}
      {guide && <section className="learning-check" aria-label="Knowledge check">
        <h3>Knowledge check</h3><p>{guide.question}</p>
        <details><summary>Reveal answer</summary><p>{guide.answer}</p></details>
      </section>}
    </section>
  );
}
